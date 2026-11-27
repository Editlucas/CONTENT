/**
 * Regras de banco usadas pelos módulos Brand Center e Campaign Manager.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Db, type TestUser } from './harness';

let db: Db;
let owner: TestUser;
let editor: TestUser;
let creator: TestUser;
let ws: string;
let brand: string;

beforeAll(async () => {
  db = await Db.connect();
  owner = await db.createUser('m-owner');
  editor = await db.createUser('m-editor');
  creator = await db.createUser('m-creator');
  const [w] = await db.as<{ id: string }>(owner, `select id from public.create_workspace('Módulos', $1)`, [`mod-${crypto.randomUUID().slice(0, 6)}`]);
  ws = w!.id;
  await db.as('service_role', `update public.subscriptions set plan_id = 'agency' where workspace_id = $1`, [ws]);
  for (const [u, role] of [[editor, 'editor'], [creator, 'creator']] as const) {
    const [inv] = await db.as<{ token: string }>(owner, `select token from public.create_invitation($1, $2, $3)`, [ws, u.email, role]);
    await db.as(u, `select public.accept_invitation($1)`, [inv!.token]);
  }
  const [b] = await db.as<{ id: string }>(owner, `insert into public.brands (workspace_id, name, slug) values ($1, 'Marca', 'marca') returning id`, [ws]);
  brand = b!.id;
});

afterAll(async () => {
  await db?.close();
});

const upsertGuidelines = (u: TestUser, tone: string) =>
  db.as(u, `insert into public.brand_guidelines (workspace_id, brand_id, voice_tone) values ($1, $2, $3)
            on conflict (brand_id) do update set voice_tone = excluded.voice_tone returning id`, [ws, brand, tone]);

describe('Brand Center', () => {
  it('editor cria e atualiza diretrizes (upsert)', async () => {
    await upsertGuidelines(editor, 'Próximo');
    await upsertGuidelines(editor, 'Divertido');
    const [g] = await db.admin<{ voice_tone: string }>(`select voice_tone from public.brand_guidelines where brand_id = $1`, [brand]);
    expect(g?.voice_tone).toBe('Divertido');
  });
  it('creator lê, mas não altera diretrizes', async () => {
    expect(await db.as(creator, `select voice_tone from public.brand_guidelines where brand_id = $1`, [brand])).toHaveLength(1);
    await expect(upsertGuidelines(creator, 'Hackeado')).rejects.toThrow(/row-level security/);
  });
  it('creator não arquiva marca', async () => {
    await db.as(creator, `update public.brands set archived_at = now() where id = $1`, [brand]);
    const [b] = await db.admin<{ archived_at: string | null }>(`select archived_at from public.brands where id = $1`, [brand]);
    expect(b?.archived_at).toBeNull();
  });
});

describe('Campaign Manager', () => {
  it('editor vincula conteúdo; creator não', async () => {
    const [c] = await db.as<{ id: string }>(creator, `insert into public.contents (workspace_id, brand_id, title) values ($1, $2, 'Post') returning id`, [ws, brand]);
    const [camp] = await db.as<{ id: string }>(editor, `insert into public.campaigns (workspace_id, brand_id, name) values ($1, $2, 'Verão') returning id`, [ws, brand]);
    await expect(
      db.as(creator, `insert into public.campaign_contents (workspace_id, campaign_id, content_id) values ($1, $2, $3)`, [ws, camp!.id, c!.id]),
    ).rejects.toThrow(/row-level security/);
    await db.as(editor, `insert into public.campaign_contents (workspace_id, campaign_id, content_id) values ($1, $2, $3)`, [ws, camp!.id, c!.id]);
    expect(await db.as(creator, `select 1 from public.campaign_contents where campaign_id = $1`, [camp!.id])).toHaveLength(1);
  });
  it('datas invertidas são rejeitadas pelo banco', async () => {
    await expect(
      db.as(editor, `insert into public.campaigns (workspace_id, brand_id, name, starts_on, ends_on) values ($1, $2, 'X1', '2026-05-10', '2026-05-01')`, [ws, brand]),
    ).rejects.toThrow(/check constraint/);
  });
});
