/**
 * Testes do Publishing Engine no banco: máquina de estados, fila com lease,
 * isolamento entre redes e reconciliação de resultados incertos.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Db, type TestUser } from './harness';

let db: Db;
let owner: TestUser;
let creator: TestUser;
let ws: string;
let brand: string;
let instagram: string;
let linkedin: string;

const future = () => new Date(Date.now() + 3_600_000).toISOString();

async function approvedContent(title = 'Lançamento') {
  const [c] = await db.as<{ id: string }>(
    owner,
    `insert into public.contents (workspace_id, brand_id, title, body) values ($1, $2, $3, 'texto') returning id`,
    [ws, brand, title],
  );
  await db.as(owner, `update public.contents set status = 'approved' where id = $1`, [c!.id]);
  return c!.id;
}

async function schedule(contentId: string, accountId: string) {
  const [p] = await db.as<{ id: string }>(
    owner,
    `select id from public.schedule_publication($1, $2, $3)`,
    [contentId, accountId, future()],
  );
  return p!.id;
}

/** Torna o job imediatamente elegível (simula a chegada do horário). */
async function makeDue(publicationId: string) {
  await db.admin(`update public.publish_jobs set run_at = now() - interval '1 second' where publication_id = $1`, [publicationId]);
}

async function claim(worker = 'w1') {
  return db.as<{ id: string; publication_id: string; attempt: number }>(
    'service_role',
    `select id, publication_id, attempt from private.claim_publish_jobs($1, 50)`,
    [worker],
  );
}

async function status(publicationId: string) {
  const [p] = await db.admin<{ status: string }>(`select status from public.publications where id = $1`, [publicationId]);
  const [j] = await db.admin<{ status: string }>(
    `select status from public.publish_jobs where publication_id = $1 order by created_at desc limit 1`, [publicationId]);
  return { publication: p?.status, job: j?.status };
}

beforeAll(async () => {
  db = await Db.connect();
  owner = await db.createUser('pub-owner');
  creator = await db.createUser('pub-creator');
  const [w] = await db.as<{ id: string }>(owner, `select id from public.create_workspace('Publicações', $1)`, [
    `pub-${crypto.randomUUID().slice(0, 6)}`,
  ]);
  ws = w!.id;
  const [inv] = await db.as<{ token: string }>(owner, `select token from public.create_invitation($1, $2, 'creator')`, [ws, creator.email]);
  await db.as(creator, `select public.accept_invitation($1)`, [inv!.token]);
  const [b] = await db.as<{ id: string }>(owner, `insert into public.brands (workspace_id, name, slug) values ($1, 'Marca', 'marca') returning id`, [ws]);
  brand = b!.id;
  // Contas sociais são criadas pelo servidor após OAuth real (service_role).
  const accounts = await db.as<{ id: string; platform: string }>(
    'service_role',
    `insert into public.social_accounts (workspace_id, platform, external_account_id, display_name)
     values ($1, 'instagram', 'ig-1', 'IG'), ($1, 'linkedin', 'li-1', 'LI') returning id, platform`,
    [ws],
  );
  instagram = accounts.find((a) => a.platform === 'instagram')!.id;
  linkedin = accounts.find((a) => a.platform === 'linkedin')!.id;
});

afterAll(async () => {
  await db?.close();
});

describe('agendamento', () => {
  it('exige conteúdo aprovado', async () => {
    const [c] = await db.as<{ id: string }>(
      owner, `insert into public.contents (workspace_id, brand_id, title) values ($1, $2, 'Rascunho') returning id`, [ws, brand]);
    await expect(schedule(c!.id, instagram)).rejects.toThrow(/aprovado/);
  });

  it('creator não agenda', async () => {
    const content = await approvedContent();
    await expect(
      db.as(creator, `select public.schedule_publication($1, $2, $3)`, [content, instagram, future()]),
    ).rejects.toThrow(/Sem permissão/);
  });

  it('impede publicação duplicada do mesmo conteúdo na mesma conta', async () => {
    const content = await approvedContent();
    await schedule(content, instagram);
    await expect(schedule(content, instagram)).rejects.toThrow(/duplicate key|publications_one_live/);
  });

  it('cria uma publicação e um job por rede', async () => {
    const content = await approvedContent();
    await schedule(content, instagram);
    await schedule(content, linkedin);
    const pubs = await db.admin(`select platform from public.publications where content_id = $1 order by platform`, [content]);
    expect(pubs).toEqual([{ platform: 'instagram' }, { platform: 'linkedin' }]);
  });
});

describe('fila e execução', () => {
  it('job agendado para o futuro não é reivindicado', async () => {
    const content = await approvedContent();
    const pub = await schedule(content, instagram);
    const claimed = await claim();
    expect(claimed.map((j) => j.publication_id)).not.toContain(pub);
  });

  it('sucesso: job succeeded e publicação published', async () => {
    const content = await approvedContent();
    const pub = await schedule(content, instagram);
    await makeDue(pub);
    const job = (await claim()).find((j) => j.publication_id === pub)!;
    expect(await status(pub)).toEqual({ publication: 'processing', job: 'running' });
    await db.as('service_role', `select private.complete_publish_job($1, 'ig-post-1', 'https://instagram.com/p/1')`, [job.id]);
    expect(await status(pub)).toEqual({ publication: 'published', job: 'succeeded' });
  });

  it('falha em uma rede não afeta a outra', async () => {
    const content = await approvedContent();
    const pubIg = await schedule(content, instagram);
    const pubLi = await schedule(content, linkedin);
    await makeDue(pubIg);
    await makeDue(pubLi);
    const jobs = await claim();
    const jobIg = jobs.find((j) => j.publication_id === pubIg)!;
    const jobLi = jobs.find((j) => j.publication_id === pubLi)!;

    await db.as('service_role', `select private.complete_publish_job($1, 'ig-ok')`, [jobIg.id]);
    await db.as('service_role', `select private.fail_publish_job($1, 'permanent', '{"code":"invalid_media"}')`, [jobLi.id]);

    expect(await status(pubIg)).toEqual({ publication: 'published', job: 'succeeded' });
    expect(await status(pubLi)).toEqual({ publication: 'failed', job: 'failed' });
    // A publicação já realizada não volta para a fila.
    expect((await claim()).map((j) => j.publication_id)).not.toContain(pubIg);
  });

  it('erro retentável reagenda com backoff (não imediato)', async () => {
    const content = await approvedContent();
    const pub = await schedule(content, instagram);
    await makeDue(pub);
    const job = (await claim()).find((j) => j.publication_id === pub)!;
    const [r] = await db.as<{ s: string }>(
      'service_role', `select private.fail_publish_job($1, 'retryable', '{"code":"rate_limited"}') as s`, [job.id]);
    expect(r!.s).toBe('retry_scheduled');
    expect((await claim()).map((j) => j.publication_id)).not.toContain(pub);
  });

  it('resultado incerto vai para reconciliação e NUNCA é reenviado automaticamente', async () => {
    const content = await approvedContent();
    const pub = await schedule(content, instagram);
    await makeDue(pub);
    const job = (await claim()).find((j) => j.publication_id === pub)!;
    await db.as('service_role', `select private.mark_publish_request_sent($1)`, [job.id]);
    await db.as('service_role', `select private.fail_publish_job($1, 'uncertain', '{"code":"timeout_after_send"}')`, [job.id]);

    expect(await status(pub)).toEqual({ publication: 'processing', job: 'needs_reconciliation' });
    expect((await claim()).map((j) => j.publication_id)).not.toContain(pub);

    // Reconciliação: a rede confirmou que o post existe -> publicado, sem reenvio.
    await db.as('service_role', `select private.complete_publish_job($1, 'ig-found')`, [job.id]);
    expect(await status(pub)).toEqual({ publication: 'published', job: 'succeeded' });
  });

  it('reconciliação negativa permite novo envio com a mesma chave de idempotência', async () => {
    const content = await approvedContent();
    const pub = await schedule(content, linkedin);
    const [before] = await db.admin<{ idempotency_key: string }>(
      `select idempotency_key from public.publications where id = $1`, [pub]);
    await makeDue(pub);
    const job = (await claim()).find((j) => j.publication_id === pub)!;
    await db.as('service_role', `select private.fail_publish_job($1, 'uncertain', '{}')`, [job.id]);
    await db.as('service_role', `select private.requeue_after_reconciliation($1)`, [job.id]);
    const again = (await claim()).find((j) => j.publication_id === pub)!;
    expect(again.attempt).toBe(2);
    const [after] = await db.admin<{ idempotency_key: string }>(
      `select idempotency_key from public.publications where id = $1`, [pub]);
    expect(after?.idempotency_key).toBe(before?.idempotency_key);
  });

  it('lease expirado durante envio vira reconciliação, não reexecução', async () => {
    const content = await approvedContent();
    const pub = await schedule(content, instagram);
    await makeDue(pub);
    const job = (await claim()).find((j) => j.publication_id === pub)!;
    await db.admin(`update public.publish_jobs set lease_expires_at = now() - interval '1 second' where id = $1`, [job.id]);
    const reclaimed = await claim('w2');
    expect(reclaimed.map((j) => j.id)).not.toContain(job.id);
    expect((await status(pub)).job).toBe('needs_reconciliation');
  });

  it('cancelamento é bloqueado enquanto o job está em execução', async () => {
    const content = await approvedContent();
    const pub = await schedule(content, linkedin);
    await makeDue(pub);
    await claim();
    await expect(db.as(owner, `select public.cancel_publication($1)`, [pub])).rejects.toThrow(/não pode ser cancelad|Não é possível/);
  });

  it('cancelamento de agendada cancela também o job', async () => {
    const content = await approvedContent();
    const pub = await schedule(content, instagram);
    await db.as(owner, `select public.cancel_publication($1)`, [pub]);
    expect(await status(pub)).toEqual({ publication: 'cancelled', job: 'cancelled' });
  });

  it('publicação publicada é imutável (estado final)', async () => {
    const content = await approvedContent();
    const pub = await schedule(content, linkedin);
    await makeDue(pub);
    const job = (await claim()).find((j) => j.publication_id === pub)!;
    await db.as('service_role', `select private.complete_publish_job($1, 'li-1')`, [job.id]);
    await expect(db.admin(`update public.publications set status = 'scheduled' where id = $1`, [pub])).rejects.toThrow(/estado final/);
  });
});
