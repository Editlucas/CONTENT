-- =============================================================================
-- CONTENT OS · 0005 · Social Connect e Publishing Engine
--
-- Princípios:
--   * Uma `publication` por (conteúdo × conta social): falha em uma rede nunca
--     afeta (nem duplica) a publicação em outra.
--   * `publish_jobs` é a fila (FOR UPDATE SKIP LOCKED). No máximo UM job ativo
--     por publicação (índice único parcial).
--   * Resultado externo incerto => `needs_reconciliation` (nunca retry cego).
--   * Tokens OAuth ficam em private.social_tokens, cifrados pela aplicação
--     (AES-256-GCM). Sem grants para anon/authenticated.
-- =============================================================================

create table public.social_accounts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  brand_id uuid,
  platform public.social_platform not null,
  external_account_id text not null check (char_length(external_account_id) <= 255),
  display_name text check (char_length(display_name) <= 255),
  username text check (char_length(username) <= 255),
  avatar_url text check (char_length(avatar_url) <= 2048),
  scopes text[] not null default '{}',
  status public.social_account_status not null default 'active',
  status_detail text check (char_length(status_detail) <= 1000),
  token_expires_at timestamptz,
  connected_by uuid references auth.users (id) on delete set null,
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, platform, external_account_id),
  unique (id, workspace_id),
  foreign key (brand_id, workspace_id) references public.brands (id, workspace_id) on delete set null (brand_id)
);
create index social_accounts_workspace_idx on public.social_accounts (workspace_id, platform);
create trigger social_accounts_updated_at before update on public.social_accounts
  for each row execute function private.set_updated_at();

-- Tokens: NUNCA expostos. Cifrados com chave fora do banco (TOKEN_ENCRYPTION_KEY).
create table private.social_tokens (
  social_account_id uuid primary key references public.social_accounts (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  key_version smallint not null default 1,
  access_token_ciphertext text not null,
  refresh_token_ciphertext text,
  token_type text,
  access_expires_at timestamptz,
  refresh_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger social_tokens_updated_at before update on private.social_tokens
  for each row execute function private.set_updated_at();
revoke all on private.social_tokens from public, anon, authenticated;
grant select, insert, update, delete on private.social_tokens to service_role;

-- Publicações (uma por rede) -------------------------------------------------
create table public.publications (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  content_id uuid not null,
  social_account_id uuid not null,
  platform public.social_platform not null,
  status public.publication_status not null default 'draft',
  caption text check (char_length(caption) <= 5000),
  scheduled_at timestamptz,
  published_at timestamptz,
  cancelled_at timestamptz,
  external_post_id text,
  external_url text check (char_length(external_url) <= 2048),
  last_error jsonb,
  -- Chave estável enviada às APIs que suportam idempotência, e usada na reconciliação.
  idempotency_key uuid not null default gen_random_uuid() unique,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, workspace_id),
  check (status <> 'scheduled' or scheduled_at is not null),
  check (status <> 'published' or (published_at is not null and external_post_id is not null)),
  check (status <> 'cancelled' or cancelled_at is not null),
  foreign key (content_id, workspace_id) references public.contents (id, workspace_id) on delete cascade,
  foreign key (social_account_id, workspace_id) references public.social_accounts (id, workspace_id) on delete cascade
);
-- Impede duas publicações vivas do mesmo conteúdo na mesma conta.
create unique index publications_one_live_per_account
  on public.publications (content_id, social_account_id)
  where status in ('draft', 'scheduled', 'processing', 'published');
create index publications_workspace_status_idx on public.publications (workspace_id, status);
create index publications_scheduled_idx on public.publications (scheduled_at) where status = 'scheduled';
create trigger publications_updated_at before update on public.publications
  for each row execute function private.set_updated_at();

-- Máquina de estados: transições permitidas.
create or replace function private.guard_publication_transition()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = old.status then
    return new;
  end if;
  if old.status in ('published', 'cancelled') then
    raise exception 'Publicação em estado final (%) não pode mudar.', old.status using errcode = 'P0001';
  end if;
  if not (
    (old.status = 'draft' and new.status in ('scheduled', 'cancelled')) or
    (old.status = 'scheduled' and new.status in ('draft', 'processing', 'cancelled')) or
    (old.status = 'processing' and new.status in ('published', 'failed')) or
    (old.status = 'failed' and new.status in ('scheduled', 'cancelled'))
  ) then
    raise exception 'Transição inválida: % → %.', old.status, new.status using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger publications_guard_transition before update on public.publications
  for each row execute function private.guard_publication_transition();

-- Fila de jobs ---------------------------------------------------------------
create table public.publish_jobs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  publication_id uuid not null,
  status public.publish_job_status not null default 'queued',
  run_at timestamptz not null default now(),
  attempt int not null default 0 check (attempt >= 0),
  max_attempts int not null default 5 check (max_attempts between 1 and 20),
  locked_at timestamptz,
  locked_by text,
  lease_expires_at timestamptz,
  last_error jsonb,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (publication_id, workspace_id) references public.publications (id, workspace_id) on delete cascade
);
create unique index publish_jobs_one_active_per_publication
  on public.publish_jobs (publication_id)
  where status in ('queued', 'running', 'retry_scheduled', 'needs_reconciliation');
create index publish_jobs_ready_idx on public.publish_jobs (run_at) where status in ('queued', 'retry_scheduled');
create index publish_jobs_workspace_idx on public.publish_jobs (workspace_id);
create trigger publish_jobs_updated_at before update on public.publish_jobs
  for each row execute function private.set_updated_at();

-- Log append-only de cada tentativa/evento do job.
create table public.publish_job_events (
  id bigint generated always as identity primary key,
  workspace_id uuid not null,
  job_id uuid not null references public.publish_jobs (id) on delete cascade,
  attempt int not null,
  event text not null check (event in (
    'claimed', 'request_sent', 'succeeded', 'retry_scheduled', 'failed',
    'needs_reconciliation', 'reconciled', 'cancelled', 'lease_expired'
  )),
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index publish_job_events_job_idx on public.publish_job_events (job_id, id);

-- =============================================================================
-- RLS
-- =============================================================================
alter table public.social_accounts enable row level security;
alter table public.publications enable row level security;
alter table public.publish_jobs enable row level security;
alter table public.publish_job_events enable row level security;
alter table private.social_tokens enable row level security; -- sem políticas: só service_role (bypass)

create policy social_accounts_select on public.social_accounts for select to authenticated
  using (private.has_role(workspace_id, '{owner,admin,editor,analyst}'));
-- Conexão (INSERT) só pelo servidor após OAuth real. Desconexão por owner/admin.
create policy social_accounts_delete on public.social_accounts for delete to authenticated
  using (private.has_role(workspace_id, '{owner,admin}'));

create policy publications_select on public.publications for select to authenticated
  using (private.has_role(workspace_id, '{owner,admin,editor,creator,analyst}')
         or (private.has_role(workspace_id, '{client}') and status in ('scheduled', 'published')));

create policy publish_jobs_select on public.publish_jobs for select to authenticated
  using (private.has_role(workspace_id, '{owner,admin,editor}'));
create policy publish_job_events_select on public.publish_job_events for select to authenticated
  using (private.has_role(workspace_id, '{owner,admin,editor}'));

revoke all on public.social_accounts, public.publications, public.publish_jobs, public.publish_job_events from anon;
revoke insert, update, delete on public.social_accounts, public.publications, public.publish_jobs, public.publish_job_events from authenticated;
grant select on public.social_accounts, public.publications, public.publish_jobs, public.publish_job_events to authenticated;
grant delete on public.social_accounts to authenticated;

-- =============================================================================
-- RPCs do usuário (validam papel, mantêm publicação + job consistentes)
-- =============================================================================

create or replace function public.schedule_publication(
  p_content_id uuid,
  p_social_account_id uuid,
  p_scheduled_at timestamptz,
  p_caption text default null
)
returns public.publications
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.contents;
  sa public.social_accounts;
  pub public.publications;
begin
  select * into c from public.contents where id = p_content_id;
  if not found then
    raise exception 'Conteúdo não encontrado.' using errcode = 'P0002';
  end if;
  if not private.has_role(c.workspace_id, '{owner,admin,editor}') then
    raise exception 'Sem permissão para agendar publicações.' using errcode = '42501';
  end if;
  if c.status not in ('approved', 'scheduled') then
    raise exception 'Somente conteúdo aprovado pode ser agendado.' using errcode = 'P0001';
  end if;
  if p_scheduled_at < now() - interval '1 minute' then
    raise exception 'A data de agendamento precisa estar no futuro.' using errcode = '22023';
  end if;

  select * into sa from public.social_accounts
   where id = p_social_account_id and workspace_id = c.workspace_id;
  if not found then
    raise exception 'Conta social não encontrada neste workspace.' using errcode = 'P0002';
  end if;
  if sa.status <> 'active' then
    raise exception 'A conta % precisa ser reconectada antes de agendar.', sa.platform using errcode = 'P0001';
  end if;

  insert into public.publications (workspace_id, content_id, social_account_id, platform, status, caption, scheduled_at, created_by)
  values (c.workspace_id, c.id, sa.id, sa.platform, 'scheduled', coalesce(p_caption, c.body), p_scheduled_at, auth.uid())
  returning * into pub;

  insert into public.publish_jobs (workspace_id, publication_id, run_at)
  values (pub.workspace_id, pub.id, p_scheduled_at);

  update public.contents set status = 'scheduled' where id = c.id and status = 'approved';
  return pub;
end;
$$;

create or replace function public.cancel_publication(p_publication_id uuid)
returns public.publications
language plpgsql
security definer
set search_path = ''
as $$
declare
  pub public.publications;
begin
  select * into pub from public.publications where id = p_publication_id for update;
  if not found then
    raise exception 'Publicação não encontrada.' using errcode = 'P0002';
  end if;
  if not private.has_role(pub.workspace_id, '{owner,admin,editor}') then
    raise exception 'Sem permissão para cancelar publicações.' using errcode = '42501';
  end if;
  if pub.status not in ('draft', 'scheduled', 'failed') then
    -- 'processing' não é cancelável: o envio pode já ter ocorrido na rede.
    raise exception 'Não é possível cancelar uma publicação em "%".', pub.status using errcode = 'P0001';
  end if;

  -- Bloqueia o job ativo; se o worker já o reivindicou, aborta.
  perform 1 from public.publish_jobs
   where publication_id = pub.id and status = 'running';
  if found then
    raise exception 'A publicação está sendo processada e não pode ser cancelada agora.' using errcode = 'P0001';
  end if;

  update public.publish_jobs set status = 'cancelled', finished_at = now()
   where publication_id = pub.id and status in ('queued', 'retry_scheduled');

  update public.publications set status = 'cancelled', cancelled_at = now()
   where id = pub.id returning * into pub;
  return pub;
end;
$$;

revoke execute on function public.schedule_publication(uuid, uuid, timestamptz, text) from public, anon;
revoke execute on function public.cancel_publication(uuid) from public, anon;
grant execute on function public.schedule_publication(uuid, uuid, timestamptz, text) to authenticated;
grant execute on function public.cancel_publication(uuid) to authenticated;

-- =============================================================================
-- Funções do worker (somente service_role)
-- =============================================================================

-- Reivindica jobs prontos com lease. Jobs cujo lease expirou em `running`
-- NÃO são re-executados: vão para `needs_reconciliation`, pois o envio pode
-- ter acontecido.
create or replace function private.claim_publish_jobs(p_worker text, p_limit int default 10, p_lease interval default '5 minutes')
returns setof public.publish_jobs
language plpgsql
security definer
set search_path = ''
as $$
begin
  with expired as (
    update public.publish_jobs j
       set status = 'needs_reconciliation', locked_by = null, locked_at = null, lease_expires_at = null,
           last_error = jsonb_build_object('code', 'lease_expired', 'message', 'Worker parou durante o envio; resultado incerto.')
     where j.status = 'running' and j.lease_expires_at < now()
    returning j.id, j.workspace_id, j.attempt
  )
  insert into public.publish_job_events (workspace_id, job_id, attempt, event)
  select workspace_id, id, attempt, 'lease_expired' from expired;

  return query
  with ready as (
    select j.id
      from public.publish_jobs j
     where j.status in ('queued', 'retry_scheduled') and j.run_at <= now()
     order by j.run_at
     limit greatest(1, least(p_limit, 100))
     for update skip locked
  ), claimed as (
    update public.publish_jobs j
       set status = 'running', attempt = j.attempt + 1, locked_by = p_worker,
           locked_at = now(), lease_expires_at = now() + p_lease
      from ready
     where j.id = ready.id
    returning j.*
  ), logged as (
    insert into public.publish_job_events (workspace_id, job_id, attempt, event, detail)
    select c.workspace_id, c.id, c.attempt, 'claimed', jsonb_build_object('worker', p_worker) from claimed c
  ), processing as (
    update public.publications p
       set status = 'processing'
      from claimed c
     where p.id = c.publication_id and p.status = 'scheduled'
  )
  select * from claimed;
end;
$$;

revoke all on function private.claim_publish_jobs(text, int, interval) from public, authenticated;
grant execute on function private.claim_publish_jobs(text, int, interval) to service_role;

-- Registra que a requisição externa foi enviada (a partir daqui o resultado
-- pode ser incerto). Chamado imediatamente antes do POST à rede social.
create or replace function private.mark_publish_request_sent(p_job_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.publish_job_events (workspace_id, job_id, attempt, event)
  select workspace_id, id, attempt, 'request_sent' from public.publish_jobs
   where id = p_job_id and status = 'running';
$$;

-- Sucesso confirmado pela rede.
create or replace function private.complete_publish_job(p_job_id uuid, p_external_post_id text, p_external_url text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  j public.publish_jobs;
begin
  select * into j from public.publish_jobs where id = p_job_id for update;
  if not found or j.status not in ('running', 'needs_reconciliation') then
    raise exception 'Job % não está em execução/reconciliação.', p_job_id using errcode = 'P0001';
  end if;
  update public.publish_jobs
     set status = 'succeeded', finished_at = now(), locked_by = null, locked_at = null, lease_expires_at = null, last_error = null
   where id = j.id;
  update public.publications
     set status = 'published', published_at = now(), external_post_id = p_external_post_id,
         external_url = p_external_url, last_error = null
   where id = j.publication_id;
  insert into public.publish_job_events (workspace_id, job_id, attempt, event, detail)
  values (j.workspace_id, j.id, j.attempt, case when j.status = 'running' then 'succeeded' else 'reconciled' end,
          jsonb_build_object('external_post_id', p_external_post_id));
end;
$$;

-- Falha. `p_outcome`:
--   'retryable'  -> erro comprovadamente ANTES do efeito externo (429, 5xx sem
--                   aceite, falha de rede antes do envio). Reagenda com backoff.
--   'permanent'  -> erro definitivo (validação, permissão, mídia inválida).
--   'uncertain'  -> não se sabe se a rede publicou (timeout após envio).
--                   Vai para reconciliação; NUNCA é reenviado automaticamente.
create or replace function private.fail_publish_job(
  p_job_id uuid,
  p_outcome text,
  p_error jsonb,
  p_retry_delay interval default null
)
returns public.publish_job_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  j public.publish_jobs;
  next_status public.publish_job_status;
begin
  if p_outcome not in ('retryable', 'permanent', 'uncertain') then
    raise exception 'Resultado inválido: %', p_outcome using errcode = '22023';
  end if;
  select * into j from public.publish_jobs where id = p_job_id for update;
  if not found or j.status <> 'running' then
    raise exception 'Job % não está em execução.', p_job_id using errcode = 'P0001';
  end if;

  next_status := case
    when p_outcome = 'uncertain' then 'needs_reconciliation'
    when p_outcome = 'retryable' and j.attempt < j.max_attempts then 'retry_scheduled'
    else 'failed'
  end;

  update public.publish_jobs
     set status = next_status,
         run_at = case when next_status = 'retry_scheduled'
                       then now() + coalesce(p_retry_delay, least(interval '1 hour', interval '30 seconds' * power(2, j.attempt)))
                       else run_at end,
         finished_at = case when next_status = 'failed' then now() else null end,
         locked_by = null, locked_at = null, lease_expires_at = null,
         last_error = p_error
   where id = j.id;

  if next_status = 'failed' then
    update public.publications set status = 'failed', last_error = p_error where id = j.publication_id;
  else
    update public.publications set last_error = p_error where id = j.publication_id;
  end if;

  insert into public.publish_job_events (workspace_id, job_id, attempt, event, detail)
  values (j.workspace_id, j.id, j.attempt, next_status::text, coalesce(p_error, '{}'));
  return next_status;
end;
$$;

-- Reconciliação: após consultar a rede, o worker informa que a publicação
-- NÃO existe lá — só então é seguro reenfileirar.
create or replace function private.requeue_after_reconciliation(p_job_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  j public.publish_jobs;
begin
  select * into j from public.publish_jobs where id = p_job_id for update;
  if not found or j.status <> 'needs_reconciliation' then
    raise exception 'Job % não está aguardando reconciliação.', p_job_id using errcode = 'P0001';
  end if;
  update public.publish_jobs set status = 'retry_scheduled', run_at = now(), last_error = null where id = j.id;
  insert into public.publish_job_events (workspace_id, job_id, attempt, event, detail)
  values (j.workspace_id, j.id, j.attempt, 'reconciled', jsonb_build_object('found_on_platform', false));
end;
$$;

revoke all on function private.mark_publish_request_sent(uuid), private.complete_publish_job(uuid, text, text),
  private.fail_publish_job(uuid, text, jsonb, interval), private.requeue_after_reconciliation(uuid)
  from public, authenticated;
grant execute on function private.mark_publish_request_sent(uuid), private.complete_publish_job(uuid, text, text),
  private.fail_publish_job(uuid, text, jsonb, interval), private.requeue_after_reconciliation(uuid)
  to service_role;
