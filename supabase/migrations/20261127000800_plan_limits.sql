-- =============================================================================
-- CONTENT OS · 0008 · Limites do plano aplicados no banco
-- Marcas ativas, contas sociais e armazenamento de mídia. (Membros já são
-- limitados em create_invitation; IA em ai_quota_remaining.)
-- =============================================================================

-- Limite numérico do plano do workspace (NULL = ilimitado).
create or replace function private.plan_limit(ws uuid, key text)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select (p.limits ->> key)::bigint
  from public.subscriptions s
  join public.plans p on p.id = s.plan_id
  where s.workspace_id = ws;
$$;

create or replace function private.enforce_brand_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  lim bigint := private.plan_limit(new.workspace_id, 'brands');
begin
  if lim is not null and new.archived_at is null and (
    select count(*) from public.brands b
     where b.workspace_id = new.workspace_id and b.archived_at is null and b.id <> new.id
  ) >= lim then
    raise exception 'O plano atual permite até % marcas ativas. Arquive uma marca ou faça upgrade.', lim
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger brands_plan_limit
  before insert or update of archived_at on public.brands
  for each row execute function private.enforce_brand_limit();

create or replace function private.enforce_social_account_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  lim bigint := private.plan_limit(new.workspace_id, 'social_accounts');
begin
  if lim is not null and (
    select count(*) from public.social_accounts a where a.workspace_id = new.workspace_id
  ) >= lim then
    raise exception 'O plano atual permite até % contas sociais.', lim using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger social_accounts_plan_limit
  before insert on public.social_accounts
  for each row execute function private.enforce_social_account_limit();

create or replace function private.enforce_storage_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  lim_mb bigint := private.plan_limit(new.workspace_id, 'storage_mb');
  used bigint;
begin
  if lim_mb is null then
    return new;
  end if;
  select coalesce(sum(m.size_bytes), 0) into used from public.media_assets m where m.workspace_id = new.workspace_id;
  if used + new.size_bytes > lim_mb * 1024 * 1024 then
    raise exception 'Armazenamento do plano esgotado (% MB).', lim_mb using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger media_assets_storage_limit
  before insert on public.media_assets
  for each row execute function private.enforce_storage_limit();

-- Consumo do workspace para a tela de plano (somente owner/admin).
create or replace function public.workspace_usage(p_workspace_id uuid)
returns table (
  members bigint,
  pending_invitations bigint,
  brands bigint,
  social_accounts bigint,
  storage_bytes bigint,
  ai_generations_month bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.has_role(p_workspace_id, '{owner,admin}') then
    raise exception 'Sem permissão para ver o consumo.' using errcode = '42501';
  end if;
  return query select
    (select count(*) from public.workspace_members m where m.workspace_id = p_workspace_id),
    (select count(*) from public.invitations i where i.workspace_id = p_workspace_id and i.status = 'pending' and i.expires_at > now()),
    (select count(*) from public.brands b where b.workspace_id = p_workspace_id and b.archived_at is null),
    (select count(*) from public.social_accounts a where a.workspace_id = p_workspace_id),
    (select coalesce(sum(m.size_bytes), 0)::bigint from public.media_assets m where m.workspace_id = p_workspace_id),
    (select coalesce(sum(u.generations), 0)::bigint from public.ai_usage u
      where u.workspace_id = p_workspace_id and u.period_month = date_trunc('month', now())::date);
end;
$$;

revoke execute on function public.workspace_usage(uuid) from public, anon;
grant execute on function public.workspace_usage(uuid) to authenticated;
