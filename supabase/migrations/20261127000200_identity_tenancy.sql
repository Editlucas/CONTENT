-- =============================================================================
-- CONTENT OS · 0002 · Identidade e multi-tenancy
-- profiles, workspaces, workspace_members, invitations + funções de autorização
-- =============================================================================

-- profiles -------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (char_length(full_name) <= 80),
  avatar_url text check (char_length(avatar_url) <= 1024),
  locale text not null default 'pt-BR' check (char_length(locale) <= 10),
  timezone text not null default 'America/Sao_Paulo' check (char_length(timezone) <= 64),
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();

-- Cria o perfil automaticamente quando um usuário se cadastra.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, nullif(left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 80), ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- workspaces -----------------------------------------------------------------
create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 60),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 48),
  logo_url text check (char_length(logo_url) <= 1024),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger workspaces_updated_at before update on public.workspaces
  for each row execute function private.set_updated_at();

-- workspace_members ----------------------------------------------------------
create table public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.workspace_role not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

create index workspace_members_user_idx on public.workspace_members (user_id);

create trigger workspace_members_updated_at before update on public.workspace_members
  for each row execute function private.set_updated_at();

-- invitations ----------------------------------------------------------------
-- O token em texto puro é exibido UMA vez a quem convidou; aqui guardamos só o hash.
create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  email text not null check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  role public.workspace_role not null check (role <> 'owner'),
  token_hash text not null unique,
  status public.invitation_status not null default 'pending',
  invited_by uuid references auth.users (id) on delete set null,
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_at timestamptz,
  accepted_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index invitations_one_pending_per_email
  on public.invitations (workspace_id, email) where status = 'pending';
create index invitations_workspace_idx on public.invitations (workspace_id);

create trigger invitations_updated_at before update on public.invitations
  for each row execute function private.set_updated_at();

-- =============================================================================
-- Funções de autorização (fonte de verdade de segurança)
-- SECURITY DEFINER evita recursão de RLS ao consultar workspace_members.
-- =============================================================================

create or replace function private.role_in(ws uuid)
returns public.workspace_role
language sql
stable
security definer
set search_path = ''
as $$
  select m.role
  from public.workspace_members m
  where m.workspace_id = ws and m.user_id = (select auth.uid());
$$;

create or replace function private.is_member(ws uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = ws and m.user_id = (select auth.uid())
  );
$$;

create or replace function private.has_role(ws uuid, roles public.workspace_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = ws and m.user_id = (select auth.uid()) and m.role = any (roles)
  );
$$;

create or replace function private.role_rank(r public.workspace_role)
returns int
language sql
immutable
set search_path = ''
as $$
  select case r
    when 'owner' then 100 when 'admin' then 80 when 'editor' then 60
    when 'creator' then 40 when 'analyst' then 30 when 'client' then 10
  end;
$$;

-- Dois usuários compartilham algum workspace? (visibilidade de perfis)
create or replace function private.shares_workspace(other uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members a
    join public.workspace_members b on b.workspace_id = a.workspace_id
    where a.user_id = (select auth.uid()) and b.user_id = other
  );
$$;

grant execute on function
  private.role_in(uuid), private.is_member(uuid),
  private.has_role(uuid, public.workspace_role[]),
  private.role_rank(public.workspace_role), private.shares_workspace(uuid)
to authenticated, service_role;

-- Impede que um workspace fique sem owner -----------------------------------
create or replace function private.ensure_owner_remains()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  ws uuid := coalesce(old.workspace_id, new.workspace_id);
begin
  -- Exclusão em cascata do próprio workspace: nada a validar.
  if not exists (select 1 from public.workspaces w where w.id = ws) then
    return null;
  end if;
  if not exists (
    select 1 from public.workspace_members m where m.workspace_id = ws and m.role = 'owner'
  ) then
    raise exception 'O workspace precisa ter ao menos um proprietário.' using errcode = 'P0001';
  end if;
  return null;
end;
$$;

create constraint trigger workspace_members_owner_guard
  after update or delete on public.workspace_members
  deferrable initially deferred
  for each row execute function private.ensure_owner_remains();

-- =============================================================================
-- RLS
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.invitations enable row level security;

-- profiles: o próprio usuário e colegas de workspace podem ver; só o dono edita.
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.shares_workspace(id));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- workspaces: membros leem; owner/admin atualizam; só owner exclui.
-- INSERT apenas via public.create_workspace() (cria workspace + owner atomicamente).
create policy workspaces_select on public.workspaces for select to authenticated
  using (private.is_member(id));
create policy workspaces_update on public.workspaces for update to authenticated
  using (private.has_role(id, '{owner,admin}')) with check (private.has_role(id, '{owner,admin}'));
create policy workspaces_delete on public.workspaces for delete to authenticated
  using (private.has_role(id, '{owner}'));

-- workspace_members: membros veem a equipe. Alterações de papel via RPC.
-- DELETE: gestor com papel superior ao do alvo, ou o próprio membro saindo.
create policy members_select on public.workspace_members for select to authenticated
  using (private.is_member(workspace_id));
create policy members_delete on public.workspace_members for delete to authenticated
  using (
    (user_id = (select auth.uid()) and role <> 'owner')
    or (
      private.has_role(workspace_id, '{owner,admin}')
      and (
        private.role_in(workspace_id) = 'owner'
        or private.role_rank(private.role_in(workspace_id)) > private.role_rank(role)
      )
    )
  );

-- invitations: apenas owner/admin veem e revogam. Criação/aceite via RPC.
create policy invitations_select on public.invitations for select to authenticated
  using (private.has_role(workspace_id, '{owner,admin}'));
create policy invitations_update on public.invitations for update to authenticated
  using (private.has_role(workspace_id, '{owner,admin}'))
  with check (private.has_role(workspace_id, '{owner,admin}') and status in ('pending', 'revoked'));

-- Privilégios de tabela (defesa em profundidade além do RLS) -----------------
revoke all on public.profiles, public.workspaces, public.workspace_members, public.invitations from anon;
revoke insert, update, delete on public.workspaces, public.workspace_members, public.invitations from authenticated;
grant select on public.profiles, public.workspaces, public.workspace_members, public.invitations to authenticated;
grant update (full_name, avatar_url, locale, timezone, onboarded_at) on public.profiles to authenticated;
grant update (name, slug, logo_url) on public.workspaces to authenticated;
grant delete on public.workspaces, public.workspace_members to authenticated;
grant update (status) on public.invitations to authenticated;
