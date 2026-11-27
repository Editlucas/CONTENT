-- =============================================================================
-- CONTENT OS · 0006 · Analytics, IA, planos, assinaturas, notificações,
-- auditoria e RPCs de workspace/convites
-- =============================================================================

-- Analytics ------------------------------------------------------------------
-- Snapshots coletados das APIs oficiais pelo worker. Nunca preenchidos com
-- dados estimados: `source` identifica a origem de cada métrica.
create table public.analytics_snapshots (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  social_account_id uuid not null,
  publication_id uuid,
  captured_at timestamptz not null default now(),
  period_start timestamptz,
  period_end timestamptz,
  metrics jsonb not null check (jsonb_typeof(metrics) = 'object'),
  source text not null check (char_length(source) <= 64),
  created_at timestamptz not null default now(),
  check (period_start is null or period_end is null or period_start <= period_end),
  foreign key (social_account_id, workspace_id) references public.social_accounts (id, workspace_id) on delete cascade,
  foreign key (publication_id, workspace_id) references public.publications (id, workspace_id) on delete cascade
);
create index analytics_snapshots_account_idx on public.analytics_snapshots (social_account_id, captured_at desc);
create index analytics_snapshots_publication_idx on public.analytics_snapshots (publication_id, captured_at desc)
  where publication_id is not null;
create index analytics_snapshots_workspace_idx on public.analytics_snapshots (workspace_id, captured_at desc);

-- Planos e assinaturas -------------------------------------------------------
create table public.plans (
  id text primary key check (id ~ '^[a-z0-9_]+$'),
  name text not null,
  description text,
  -- Preço é definido pelo provedor de cobrança; NULL = ainda não configurado.
  price_cents int check (price_cents >= 0),
  currency text not null default 'BRL' check (char_length(currency) = 3),
  billing_interval text check (billing_interval in ('month', 'year')),
  limits jsonb not null check (jsonb_typeof(limits) = 'object'),
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger plans_updated_at before update on public.plans
  for each row execute function private.set_updated_at();

-- Catálogo inicial (dados de referência, não dados de cliente). Limites
-- ajustáveis; preços a definir junto ao provedor de cobrança.
insert into public.plans (id, name, description, limits, sort_order) values
  ('free', 'Free', 'Para começar a organizar seu conteúdo.',
   '{"members": 2, "brands": 1, "social_accounts": 3, "ai_generations_per_month": 30, "storage_mb": 1024}', 0),
  ('pro', 'Pro', 'Para criadores e social medias profissionais.',
   '{"members": 5, "brands": 5, "social_accounts": 15, "ai_generations_per_month": 500, "storage_mb": 20480}', 1),
  ('agency', 'Agency', 'Para agências com múltiplos clientes e equipes.',
   '{"members": 25, "brands": 50, "social_accounts": 150, "ai_generations_per_month": 5000, "storage_mb": 204800}', 2);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null unique references public.workspaces (id) on delete cascade,
  plan_id text not null references public.plans (id),
  status public.subscription_status not null default 'active',
  provider text check (provider in ('stripe')),
  provider_customer_id text,
  provider_subscription_id text unique,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger subscriptions_updated_at before update on public.subscriptions
  for each row execute function private.set_updated_at();

-- IA ---------------------------------------------------------------------
create table public.ai_generations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  brand_id uuid,
  content_id uuid,
  task public.ai_task not null,
  provider text not null check (char_length(provider) <= 64),
  model text not null check (char_length(model) <= 128),
  input jsonb not null,
  output jsonb,
  status text not null check (status in ('succeeded', 'failed')),
  error_code text,
  input_tokens int not null default 0 check (input_tokens >= 0),
  output_tokens int not null default 0 check (output_tokens >= 0),
  latency_ms int check (latency_ms >= 0),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check ((status = 'succeeded') = (output is not null)),
  foreign key (brand_id, workspace_id) references public.brands (id, workspace_id) on delete set null (brand_id),
  foreign key (content_id, workspace_id) references public.contents (id, workspace_id) on delete set null (content_id)
);
create index ai_generations_workspace_idx on public.ai_generations (workspace_id, created_at desc);

-- Consumo agregado por mês (base para limites do plano).
create table public.ai_usage (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  period_month date not null check (extract(day from period_month) = 1),
  provider text not null,
  task public.ai_task not null,
  generations int not null default 0,
  input_tokens bigint not null default 0,
  output_tokens bigint not null default 0,
  updated_at timestamptz not null default now(),
  primary key (workspace_id, period_month, provider, task)
);

create or replace function private.accumulate_ai_usage()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'succeeded' then
    insert into public.ai_usage as u (workspace_id, period_month, provider, task, generations, input_tokens, output_tokens)
    values (new.workspace_id, date_trunc('month', new.created_at)::date, new.provider, new.task, 1, new.input_tokens, new.output_tokens)
    on conflict (workspace_id, period_month, provider, task) do update
      set generations = u.generations + 1,
          input_tokens = u.input_tokens + excluded.input_tokens,
          output_tokens = u.output_tokens + excluded.output_tokens,
          updated_at = now();
  end if;
  return null;
end;
$$;
create trigger ai_generations_usage after insert on public.ai_generations
  for each row execute function private.accumulate_ai_usage();

-- Gerações restantes no mês para o workspace (NULL = ilimitado).
create or replace function public.ai_quota_remaining(p_workspace_id uuid)
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when not private.is_member(p_workspace_id) and (select auth.role()) <> 'service_role' then 0
    when (p.limits ->> 'ai_generations_per_month') is null then null
    else greatest(0, (p.limits ->> 'ai_generations_per_month')::int - coalesce((
      select sum(u.generations)::int from public.ai_usage u
       where u.workspace_id = p_workspace_id and u.period_month = date_trunc('month', now())::date
    ), 0))
  end
  from public.subscriptions s
  join public.plans p on p.id = s.plan_id
  where s.workspace_id = p_workspace_id;
$$;

-- Notificações ---------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  workspace_id uuid references public.workspaces (id) on delete cascade,
  type text not null check (char_length(type) <= 64),
  title text not null check (char_length(title) <= 200),
  body text check (char_length(body) <= 2000),
  link text check (char_length(link) <= 1024),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_unread_idx on public.notifications (user_id, created_at desc) where read_at is null;

-- Auditoria (append-only) ----------------------------------------------------
create table public.audit_logs (
  id bigint generated always as identity primary key,
  workspace_id uuid references public.workspaces (id) on delete cascade,
  actor_id uuid references auth.users (id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_logs_workspace_idx on public.audit_logs (workspace_id, created_at desc);

-- Trigger genérico. Registra quem, o quê e quais colunas mudaram — sem copiar
-- conteúdo sensível (corpo de texto, tokens).
create or replace function private.audit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  rec jsonb := to_jsonb(coalesce(new, old));
  changed text[];
  ws uuid;
begin
  ws := case when tg_table_name = 'workspaces' then (rec ->> 'id')::uuid else (rec ->> 'workspace_id')::uuid end;
  -- Em exclusões (inclusive em cascata a partir do workspace), a linha de
  -- auditoria não pode referenciar um workspace que deixou de existir.
  if ws is not null and not exists (select 1 from public.workspaces w where w.id = ws) then
    ws := null;
  end if;
  if tg_op = 'UPDATE' then
    select array_agg(n.key order by n.key) into changed
      from jsonb_each(to_jsonb(new)) n
      join jsonb_each(to_jsonb(old)) o using (key)
     where n.value is distinct from o.value and n.key not in ('updated_at');
    if changed is null then
      return null;
    end if;
  end if;
  insert into public.audit_logs (workspace_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    ws, auth.uid(), lower(tg_op), tg_table_name, rec ->> 'id',
    jsonb_strip_nulls(jsonb_build_object(
      'changed', changed,
      'status', rec ->> 'status',
      'role', rec ->> 'role',
      'workspace_id', case when ws is null then coalesce(rec ->> 'workspace_id', rec ->> 'id') end
    ))
  );
  return null;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array[
    'workspaces', 'workspace_members', 'invitations', 'brands', 'contents', 'campaigns',
    'approvals', 'social_accounts', 'publications', 'subscriptions', 'media_assets'
  ] loop
    execute format(
      'create trigger %I after insert or update or delete on public.%I for each row execute function private.audit()',
      t || '_audit', t
    );
  end loop;
end;
$$;

-- RLS ------------------------------------------------------------------------
alter table public.analytics_snapshots enable row level security;
alter table public.plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.ai_generations enable row level security;
alter table public.ai_usage enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;

create policy analytics_select on public.analytics_snapshots for select to authenticated
  using (private.has_role(workspace_id, '{owner,admin,editor,analyst,client}'));
create policy plans_select on public.plans for select to authenticated using (is_active);
create policy subscriptions_select on public.subscriptions for select to authenticated
  using (private.has_role(workspace_id, '{owner,admin}'));
create policy ai_generations_select on public.ai_generations for select to authenticated
  using (private.has_role(workspace_id, '{owner,admin,editor,creator}'));
create policy ai_usage_select on public.ai_usage for select to authenticated
  using (private.has_role(workspace_id, '{owner,admin}'));
create policy notifications_select on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy notifications_update on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy audit_logs_select on public.audit_logs for select to authenticated
  using (private.has_role(workspace_id, '{owner,admin}'));

revoke all on public.analytics_snapshots, public.plans, public.subscriptions, public.ai_generations,
  public.ai_usage, public.notifications, public.audit_logs from anon, authenticated;
grant select on public.analytics_snapshots, public.plans, public.subscriptions, public.ai_generations,
  public.ai_usage, public.notifications, public.audit_logs to authenticated;
grant update (read_at) on public.notifications to authenticated;
revoke execute on function public.ai_quota_remaining(uuid) from public, anon;
grant execute on function public.ai_quota_remaining(uuid) to authenticated, service_role;

-- =============================================================================
-- RPCs: workspace e convites
-- =============================================================================

-- Cria workspace + owner + assinatura free atomicamente.
create or replace function public.create_workspace(p_name text, p_slug text)
returns public.workspaces
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  ws public.workspaces;
begin
  if uid is null then
    raise exception 'Autenticação necessária.' using errcode = '42501';
  end if;
  -- Limite anti-abuso: até 10 workspaces criados por usuário.
  if (select count(*) from public.workspaces w where w.created_by = uid) >= 10 then
    raise exception 'Limite de workspaces atingido.' using errcode = 'P0001';
  end if;

  insert into public.workspaces (name, slug, created_by)
  values (trim(p_name), lower(trim(p_slug)), uid)
  returning * into ws;

  insert into public.workspace_members (workspace_id, user_id, role) values (ws.id, uid, 'owner');
  insert into public.subscriptions (workspace_id, plan_id, status) values (ws.id, 'free', 'active');
  return ws;
exception
  when unique_violation then
    raise exception 'Este endereço (slug) já está em uso.' using errcode = '23505';
end;
$$;

-- Cria convite e devolve o token em texto puro UMA única vez.
create or replace function public.create_invitation(p_workspace_id uuid, p_email text, p_role public.workspace_role)
returns table (invitation_id uuid, token text, expires_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  raw_token text := encode(extensions.gen_random_bytes(32), 'hex');
  actor_role public.workspace_role := private.role_in(p_workspace_id);
  member_limit int;
  inv public.invitations;
begin
  if actor_role is null or actor_role not in ('owner', 'admin') then
    raise exception 'Sem permissão para convidar membros.' using errcode = '42501';
  end if;
  if p_role = 'owner' or (actor_role <> 'owner' and private.role_rank(p_role) >= private.role_rank(actor_role)) then
    raise exception 'Você não pode convidar alguém com o papel %.', p_role using errcode = '42501';
  end if;

  select (p.limits ->> 'members')::int into member_limit
    from public.subscriptions s join public.plans p on p.id = s.plan_id
   where s.workspace_id = p_workspace_id;
  if member_limit is not null and (
       (select count(*) from public.workspace_members m where m.workspace_id = p_workspace_id)
     + (select count(*) from public.invitations i where i.workspace_id = p_workspace_id and i.status = 'pending' and i.expires_at > now())
     ) >= member_limit then
    raise exception 'O plano atual permite até % membros.', member_limit using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.workspace_members m join auth.users u on u.id = m.user_id
     where m.workspace_id = p_workspace_id and lower(u.email) = lower(trim(p_email))
  ) then
    raise exception 'Este e-mail já é membro do workspace.' using errcode = '23505';
  end if;

  -- Substitui convite pendente anterior para o mesmo e-mail.
  update public.invitations set status = 'revoked'
   where workspace_id = p_workspace_id and email = lower(trim(p_email)) and status = 'pending';

  insert into public.invitations (workspace_id, email, role, token_hash, invited_by)
  values (p_workspace_id, lower(trim(p_email)), p_role,
          encode(extensions.digest(raw_token, 'sha256'), 'hex'), auth.uid())
  returning * into inv;

  return query select inv.id, raw_token, inv.expires_at;
end;
$$;

-- Aceita convite: o e-mail da sessão precisa coincidir com o convidado.
create or replace function public.accept_invitation(p_token text)
returns public.workspace_members
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  user_email text;
  inv public.invitations;
  mem public.workspace_members;
begin
  if uid is null then
    raise exception 'Autenticação necessária.' using errcode = '42501';
  end if;
  select lower(email) into user_email from auth.users where id = uid;

  select * into inv from public.invitations
   where token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
   for update;
  if not found or inv.status <> 'pending' then
    raise exception 'Convite inválido ou já utilizado.' using errcode = 'P0002';
  end if;
  if inv.expires_at < now() then
    update public.invitations set status = 'expired' where id = inv.id;
    raise exception 'Este convite expirou. Peça um novo convite.' using errcode = 'P0001';
  end if;
  if inv.email <> user_email then
    raise exception 'Este convite foi enviado para outro e-mail.' using errcode = '42501';
  end if;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (inv.workspace_id, uid, inv.role)
  on conflict (workspace_id, user_id) do nothing
  returning * into mem;

  update public.invitations set status = 'accepted', accepted_at = now(), accepted_by = uid where id = inv.id;

  if mem.id is null then
    select * into mem from public.workspace_members where workspace_id = inv.workspace_id and user_id = uid;
  end if;
  return mem;
end;
$$;

-- Altera papel respeitando a hierarquia. Transferir ownership exige ser owner.
create or replace function public.update_member_role(p_member_id uuid, p_role public.workspace_role)
returns public.workspace_members
language plpgsql
security definer
set search_path = ''
as $$
declare
  target public.workspace_members;
  actor_role public.workspace_role;
begin
  select * into target from public.workspace_members where id = p_member_id for update;
  if not found then
    raise exception 'Membro não encontrado.' using errcode = 'P0002';
  end if;
  actor_role := private.role_in(target.workspace_id);
  if actor_role is null or actor_role not in ('owner', 'admin') then
    raise exception 'Sem permissão para alterar papéis.' using errcode = '42501';
  end if;
  if actor_role <> 'owner' and (
       private.role_rank(target.role) >= private.role_rank(actor_role)
    or private.role_rank(p_role) >= private.role_rank(actor_role)
  ) then
    raise exception 'Você só pode gerenciar papéis abaixo do seu.' using errcode = '42501';
  end if;

  update public.workspace_members set role = p_role where id = target.id returning * into target;
  return target;
end;
$$;

revoke execute on function
  public.create_workspace(text, text),
  public.create_invitation(uuid, text, public.workspace_role),
  public.accept_invitation(text),
  public.update_member_role(uuid, public.workspace_role)
from public, anon;
grant execute on function
  public.create_workspace(text, text),
  public.create_invitation(uuid, text, public.workspace_role),
  public.accept_invitation(text),
  public.update_member_role(uuid, public.workspace_role)
to authenticated;
