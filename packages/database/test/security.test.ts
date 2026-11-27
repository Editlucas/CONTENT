/**
 * Testes de segurança do banco: isolamento multi-tenant, papéis, convites,
 * aprovações e proteção de tokens. Rodam contra um PostgreSQL com as migrations
 * aplicadas (Supabase local ou scripts/db/apply-local.sh).
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Db, type TestUser } from './harness';

let db: Db;
let owner: TestUser;
let outsider: TestUser;
let wsA: string;
let wsB: string;
let brandA: string;
let brandB: string;

async function createWorkspace(user: TestUser, name: string) {
  const slug = `${name}-${crypto.randomUUID().slice(0, 6)}`;
  const [ws] = await db.as<{ id: string }>(user, `select id from public.create_workspace($1, $2)`, [name, slug]);
  return ws!.id;
}

async function invite(by: TestUser, ws: string, user: TestUser, role: string) {
  const [inv] = await db.as<{ token: string }>(
    by,
    `select token from public.create_invitation($1, $2, $3::public.workspace_role)`,
    [ws, user.email, role],
  );
  await db.as(user, `select public.accept_invitation($1)`, [inv!.token]);
}

async function createBrand(user: TestUser, ws: string) {
  const [b] = await db.as<{ id: string }>(
    user,
    `insert into public.brands (workspace_id, name, slug) values ($1, 'Marca', $2) returning id`,
    [ws, `marca-${crypto.randomUUID().slice(0, 6)}`],
  );
  return b!.id;
}

beforeAll(async () => {
  db = await Db.connect();
  owner = await db.createUser('owner');
  outsider = await db.createUser('outsider');
  wsA = await createWorkspace(owner, 'agencia');
  wsB = await createWorkspace(outsider, 'concorrente');
  brandA = await createBrand(owner, wsA);
  // Cenários com vários membros: workspace A no plano Agency (alteração de
  // cobrança só ocorre via service_role/webhook do provedor).
  await db.as('service_role', `update public.subscriptions set plan_id = 'agency' where workspace_id = $1`, [wsA]);
  brandB = await createBrand(outsider, wsB);
});

afterAll(async () => {
  await db?.close();
});

describe('estrutura', () => {
  it('toda tabela de public/private tem RLS habilitado', async () => {
    const rows = await db.admin<{ relname: string }>(`
      select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname in ('public', 'private') and c.relkind = 'r' and not c.relrowsecurity`);
    expect(rows).toEqual([]);
  });

  it('anon não lê nenhuma tabela', async () => {
    const rows = await db.admin<{ relname: string }>(`
      select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname in ('public', 'private') and c.relkind = 'r'
        and has_table_privilege('anon', c.oid, 'select')`);
    expect(rows).toEqual([]);
  });

  it('perfil é criado automaticamente no cadastro', async () => {
    const rows = await db.as<{ full_name: string }>(owner, `select full_name from public.profiles where id = $1`, [owner.id]);
    expect(rows[0]?.full_name).toBe('owner');
  });
});

describe('isolamento entre workspaces', () => {
  it('usuário só enxerga os próprios workspaces', async () => {
    const rows = await db.as<{ id: string }>(outsider, `select id from public.workspaces`);
    expect(rows.map((r) => r.id)).toEqual([wsB]);
  });

  it('não lê marcas, membros nem assinatura de outro workspace', async () => {
    expect(await db.as(outsider, `select 1 from public.brands where workspace_id = $1`, [wsA])).toHaveLength(0);
    expect(await db.as(outsider, `select 1 from public.workspace_members where workspace_id = $1`, [wsA])).toHaveLength(0);
    expect(await db.as(outsider, `select 1 from public.subscriptions where workspace_id = $1`, [wsA])).toHaveLength(0);
  });

  it('não cria marca em workspace alheio', async () => {
    await expect(
      db.as(outsider, `insert into public.brands (workspace_id, name, slug) values ($1, 'X', 'invasao')`, [wsA]),
    ).rejects.toThrow(/row-level security/);
  });

  it('não atualiza nem exclui workspace alheio (afeta 0 linhas)', async () => {
    await db.as(outsider, `update public.workspaces set name = 'hackeado' where id = $1`, [wsA]);
    await db.as(outsider, `delete from public.workspaces where id = $1`, [wsA]);
    const [ws] = await db.admin<{ name: string }>(`select name from public.workspaces where id = $1`, [wsA]);
    expect(ws?.name).toBe('agencia');
  });

  it('FK composta impede misturar dados de workspaces, mesmo como superusuário', async () => {
    await expect(
      db.admin(`insert into public.contents (workspace_id, brand_id, title) values ($1, $2, 'cruzado')`, [wsA, brandB]),
    ).rejects.toThrow(/foreign key/);
  });

  it('não se insere como membro de outro workspace', async () => {
    await expect(
      db.as(outsider, `insert into public.workspace_members (workspace_id, user_id, role) values ($1, $2, 'owner')`, [
        wsA,
        outsider.id,
      ]),
    ).rejects.toThrow(/permission denied/);
  });
});

describe('convites e papéis', () => {
  it('convite só é aceito pelo e-mail convidado', async () => {
    const guest = await db.createUser('guest');
    const intruder = await db.createUser('intruder');
    const [inv] = await db.as<{ token: string }>(owner, `select token from public.create_invitation($1, $2, 'editor')`, [
      wsA,
      guest.email,
    ]);
    await expect(db.as(intruder, `select public.accept_invitation($1)`, [inv!.token])).rejects.toThrow(/outro e-mail/);
    await db.as(guest, `select public.accept_invitation($1)`, [inv!.token]);
    await expect(db.as(guest, `select public.accept_invitation($1)`, [inv!.token])).rejects.toThrow(/inválido/);
  });

  it('token não é armazenado em texto puro', async () => {
    const someone = await db.createUser('someone');
    const [inv] = await db.as<{ token: string }>(owner, `select token from public.create_invitation($1, $2, 'analyst')`, [
      wsA,
      someone.email,
    ]);
    const stored = await db.admin(`select 1 from public.invitations where token_hash = $1`, [inv!.token]);
    expect(stored).toHaveLength(0);
  });

  it('admin não convida admin/owner nem promove alguém a admin', async () => {
    const admin = await db.createUser('admin');
    await invite(owner, wsA, admin, 'admin');
    const other = await db.createUser('other');
    await expect(
      db.as(admin, `select public.create_invitation($1, $2, 'admin')`, [wsA, other.email]),
    ).rejects.toThrow(/não pode convidar/);
    await expect(
      db.as(admin, `select public.create_invitation($1, $2, 'owner')`, [wsA, other.email]),
    ).rejects.toThrow();
    await invite(admin, wsA, other, 'creator');
    const [m] = await db.admin<{ id: string }>(
      `select id from public.workspace_members where user_id = $1 and workspace_id = $2`,
      [other.id, wsA],
    );
    await expect(db.as(admin, `select public.update_member_role($1, 'admin')`, [m!.id])).rejects.toThrow(/abaixo do seu/);
    await db.as(admin, `select public.update_member_role($1, 'analyst')`, [m!.id]);
  });

  it('admin não remove o owner; o último owner não sai', async () => {
    const admin = await db.createUser('admin2');
    await invite(owner, wsA, admin, 'admin');
    await db.as(admin, `delete from public.workspace_members where workspace_id = $1 and user_id = $2`, [wsA, owner.id]);
    expect(await db.admin(`select 1 from public.workspace_members where workspace_id = $1 and role = 'owner'`, [wsA])).toHaveLength(1);
    const [m] = await db.admin<{ id: string }>(
      `select id from public.workspace_members where workspace_id = $1 and user_id = $2`, [wsA, owner.id]);
    await expect(db.as(owner, `select public.update_member_role($1, 'admin')`, [m!.id])).rejects.toThrow(/proprietário/);
  });

  it('respeita o limite de membros do plano (Free = 2)', async () => {
    const a = await db.createUser('limite-a');
    const b = await db.createUser('limite-b');
    await db.as(outsider, `select public.create_invitation($1, $2, 'editor')`, [wsB, a.email]);
    await expect(
      db.as(outsider, `select public.create_invitation($1, $2, 'editor')`, [wsB, b.email]),
    ).rejects.toThrow(/permite até 2 membros/);
  });

  it('usuário não altera o próprio plano', async () => {
    await expect(
      db.as(owner, `update public.subscriptions set plan_id = 'agency' where workspace_id = $1`, [wsA]),
    ).rejects.toThrow(/permission denied/);
  });

  it('membro comum não lê convites', async () => {
    const editor = await db.createUser('editor-conv');
    await invite(owner, wsA, editor, 'editor');
    expect(await db.as(editor, `select 1 from public.invitations where workspace_id = $1`, [wsA])).toHaveLength(0);
  });
});

describe('conteúdo e aprovações', () => {
  let creator: TestUser;
  let client: TestUser;
  let contentId: string;

  beforeAll(async () => {
    creator = await db.createUser('creator');
    client = await db.createUser('client');
    await invite(owner, wsA, creator, 'creator');
    await invite(owner, wsA, client, 'client');
    const [c] = await db.as<{ id: string }>(
      creator,
      `insert into public.contents (workspace_id, brand_id, title, body) values ($1, $2, 'Post', 'v1') returning id`,
      [wsA, brandA],
    );
    contentId = c!.id;
  });

  it('versiona automaticamente ao editar título/corpo', async () => {
    await db.as(creator, `update public.contents set body = 'v2' where id = $1`, [contentId]);
    const versions = await db.as<{ version: number }>(
      creator, `select version from public.content_versions where content_id = $1 order by version`, [contentId]);
    expect(versions.map((v) => v.version)).toEqual([1, 2]);
  });

  it('creator não se autoaprova', async () => {
    await expect(
      db.as(creator, `update public.contents set status = 'approved' where id = $1`, [contentId]),
    ).rejects.toThrow(/não permite/);
  });

  it('cliente não vê rascunhos', async () => {
    expect(await db.as(client, `select 1 from public.contents where id = $1`, [contentId])).toHaveLength(0);
  });

  it('fluxo: creator solicita, cliente pede ajuste com justificativa, depois aprova', async () => {
    const [a1] = await db.as<{ id: string }>(creator, `select id from public.request_approval($1, 'Pode revisar?')`, [contentId]);
    expect(await db.as(client, `select 1 from public.contents where id = $1`, [contentId])).toHaveLength(1);
    await expect(db.as(client, `select public.decide_approval($1, 'changes_requested')`, [a1!.id])).rejects.toThrow(/motivo/);
    await db.as(client, `select public.decide_approval($1, 'changes_requested', 'Trocar a imagem')`, [a1!.id]);

    const [a2] = await db.as<{ id: string }>(creator, `select id from public.request_approval($1)`, [contentId]);
    await db.as(client, `select public.decide_approval($1, 'approved')`, [a2!.id]);
    const [c] = await db.admin<{ status: string }>(`select status from public.contents where id = $1`, [contentId]);
    expect(c?.status).toBe('approved');
  });

  it('cliente não edita conteúdo diretamente', async () => {
    await db.as(client, `update public.contents set title = 'alterado' where id = $1`, [contentId]);
    const [c] = await db.admin<{ title: string }>(`select title from public.contents where id = $1`, [contentId]);
    expect(c?.title).toBe('Post');
  });

  it('outsider não decide aprovação de outro workspace', async () => {
    const [c] = await db.as<{ id: string }>(
      owner, `insert into public.contents (workspace_id, brand_id, title) values ($1, $2, 'Outro') returning id`, [wsA, brandA]);
    const [a] = await db.as<{ id: string }>(owner, `select id from public.request_approval($1)`, [c!.id]);
    await expect(db.as(outsider, `select public.decide_approval($1, 'approved')`, [a!.id])).rejects.toThrow(/Sem permissão/);
  });
});

describe('tokens e dados privados', () => {
  it('authenticated não acessa private.social_tokens', async () => {
    await expect(db.as(owner, `select * from private.social_tokens`)).rejects.toThrow(/permission denied/);
  });

  it('authenticated não executa funções do worker', async () => {
    await expect(db.as(owner, `select * from private.claim_publish_jobs('x')`)).rejects.toThrow(/permission denied/);
  });

  it('authenticated não conecta contas sociais diretamente', async () => {
    await expect(
      db.as(owner, `insert into public.social_accounts (workspace_id, platform, external_account_id) values ($1, 'instagram', 'fake')`, [wsA]),
    ).rejects.toThrow(/permission denied/);
  });

  it('logs de auditoria são registrados e imutáveis para usuários', async () => {
    const logs = await db.as(owner, `select action, entity_type from public.audit_logs where workspace_id = $1`, [wsA]);
    expect(logs.length).toBeGreaterThan(0);
    await expect(db.as(owner, `delete from public.audit_logs`)).rejects.toThrow(/permission denied/);
  });

  it('owner exclui o workspace por completo (cascata + auditoria)', async () => {
    const temp = await createWorkspace(owner, 'temporario');
    await createBrand(owner, temp);
    await db.as(owner, `delete from public.workspaces where id = $1`, [temp]);
    expect(await db.admin(`select 1 from public.workspaces where id = $1`, [temp])).toHaveLength(0);
  });
});
