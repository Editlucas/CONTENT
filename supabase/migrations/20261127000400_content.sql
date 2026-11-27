-- =============================================================================
-- CONTENT OS · 0004 · Conteúdo, versões, campanhas e aprovações
-- =============================================================================

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  brand_id uuid not null,
  name text not null check (char_length(name) between 2 and 120),
  objective text check (char_length(objective) <= 1000),
  status public.campaign_status not null default 'planning',
  starts_on date,
  ends_on date,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, workspace_id),
  check (starts_on is null or ends_on is null or starts_on <= ends_on),
  foreign key (brand_id, workspace_id) references public.brands (id, workspace_id) on delete cascade
);
create index campaigns_workspace_idx on public.campaigns (workspace_id, status);
create trigger campaigns_updated_at before update on public.campaigns
  for each row execute function private.set_updated_at();

create table public.contents (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  brand_id uuid not null,
  title text not null check (char_length(title) between 1 and 160),
  body text check (char_length(body) <= 10000),
  format public.content_format not null default 'post',
  status public.content_status not null default 'draft',
  platforms public.social_platform[] not null default '{}',
  planned_for timestamptz,
  author_id uuid references auth.users (id) on delete set null default auth.uid(),
  current_version int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, workspace_id),
  foreign key (brand_id, workspace_id) references public.brands (id, workspace_id) on delete cascade
);
create index contents_workspace_status_idx on public.contents (workspace_id, status);
create index contents_planned_idx on public.contents (workspace_id, planned_for) where planned_for is not null;
create index contents_brand_idx on public.contents (brand_id);
create trigger contents_updated_at before update on public.contents
  for each row execute function private.set_updated_at();

-- Histórico imutável de versões ---------------------------------------------
create table public.content_versions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  content_id uuid not null,
  version int not null check (version > 0),
  title text not null,
  body text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (content_id, version),
  foreign key (content_id, workspace_id) references public.contents (id, workspace_id) on delete cascade
);
create index content_versions_workspace_idx on public.content_versions (workspace_id);

-- Versão 1 é gravada após o INSERT (a linha precisa existir para a FK).
create or replace function private.snapshot_content_first_version()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.content_versions (workspace_id, content_id, version, title, body, created_by)
  values (new.workspace_id, new.id, 1, new.title, new.body, auth.uid());
  return null;
end;
$$;

create or replace function private.bump_content_version()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.current_version := 1;
  elsif new.title is distinct from old.title or new.body is distinct from old.body then
    new.current_version := old.current_version + 1;
  else
    new.current_version := old.current_version;
  end if;
  return new;
end;
$$;

create or replace function private.record_content_version()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.current_version is distinct from old.current_version then
    insert into public.content_versions (workspace_id, content_id, version, title, body, created_by)
    values (new.workspace_id, new.id, new.current_version, new.title, new.body, auth.uid());
  end if;
  return null;
end;
$$;

create trigger contents_bump_version before insert or update on public.contents
  for each row execute function private.bump_content_version();
create trigger contents_first_version after insert on public.contents
  for each row execute function private.snapshot_content_first_version();
create trigger contents_record_version after update on public.contents
  for each row execute function private.record_content_version();

-- Somente owner/admin/editor podem levar conteúdo a estados de aprovação final
-- por escrita direta. Clientes aprovam via public.decide_approval(), que valida o
-- papel e roda como dono da função (current_user <> 'authenticated').
create or replace function private.guard_content_status()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status is distinct from old.status
     and new.status in ('approved', 'scheduled', 'published')
     and current_user in ('authenticated', 'anon')
     and not private.has_role(new.workspace_id, '{owner,admin,editor}') then
    raise exception 'Seu papel não permite mover o conteúdo para "%".', new.status using errcode = '42501';
  end if;
  if new.workspace_id is distinct from old.workspace_id then
    raise exception 'Não é permitido mover conteúdo entre workspaces.' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger contents_guard_status before update on public.contents
  for each row execute function private.guard_content_status();

-- Relações ---------------------------------------------------------------
create table public.content_media (
  workspace_id uuid not null,
  content_id uuid not null,
  media_asset_id uuid not null,
  position int not null default 0 check (position >= 0),
  created_at timestamptz not null default now(),
  primary key (content_id, media_asset_id),
  foreign key (content_id, workspace_id) references public.contents (id, workspace_id) on delete cascade,
  foreign key (media_asset_id, workspace_id) references public.media_assets (id, workspace_id) on delete restrict
);
create index content_media_workspace_idx on public.content_media (workspace_id);
create index content_media_asset_idx on public.content_media (media_asset_id);

create table public.campaign_contents (
  workspace_id uuid not null,
  campaign_id uuid not null,
  content_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (campaign_id, content_id),
  foreign key (campaign_id, workspace_id) references public.campaigns (id, workspace_id) on delete cascade,
  foreign key (content_id, workspace_id) references public.contents (id, workspace_id) on delete cascade
);
create index campaign_contents_content_idx on public.campaign_contents (content_id);

-- Aprovações -----------------------------------------------------------------
create table public.approvals (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  content_id uuid not null,
  content_version int not null check (content_version > 0),
  requested_by uuid references auth.users (id) on delete set null default auth.uid(),
  reviewer_id uuid references auth.users (id) on delete set null,
  status public.approval_status not null default 'pending',
  request_note text check (char_length(request_note) <= 2000),
  decision_comment text check (char_length(decision_comment) <= 2000),
  decided_by uuid references auth.users (id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((status = 'pending') = (decided_at is null)),
  foreign key (content_id, workspace_id) references public.contents (id, workspace_id) on delete cascade
);
create unique index approvals_one_pending_per_content on public.approvals (content_id) where status = 'pending';
create index approvals_workspace_idx on public.approvals (workspace_id, status);
create trigger approvals_updated_at before update on public.approvals
  for each row execute function private.set_updated_at();

-- =============================================================================
-- RLS
-- =============================================================================
alter table public.campaigns enable row level security;
alter table public.contents enable row level security;
alter table public.content_versions enable row level security;
alter table public.content_media enable row level security;
alter table public.campaign_contents enable row level security;
alter table public.approvals enable row level security;

-- Cliente só enxerga conteúdo que chegou à etapa de revisão.
create or replace function private.can_view_content(ws uuid, s public.content_status)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.has_role(ws, '{owner,admin,editor,creator,analyst}')
      or (private.has_role(ws, '{client}')
          and s in ('in_review', 'changes_requested', 'approved', 'scheduled', 'published'));
$$;
grant execute on function private.can_view_content(uuid, public.content_status) to authenticated, service_role;

create policy campaigns_select on public.campaigns for select to authenticated
  using (private.has_role(workspace_id, '{owner,admin,editor,creator,analyst}'));
create policy campaigns_write on public.campaigns for all to authenticated
  using (private.has_role(workspace_id, '{owner,admin,editor}'))
  with check (private.has_role(workspace_id, '{owner,admin,editor}'));

create policy contents_select on public.contents for select to authenticated
  using (private.can_view_content(workspace_id, status));
create policy contents_insert on public.contents for insert to authenticated
  with check (
    private.has_role(workspace_id, '{owner,admin,editor,creator}')
    and author_id = (select auth.uid())
    and status in ('idea', 'draft')
  );
create policy contents_update on public.contents for update to authenticated
  using (
    private.has_role(workspace_id, '{owner,admin,editor}')
    or (private.has_role(workspace_id, '{creator}') and author_id = (select auth.uid()))
  )
  with check (
    private.has_role(workspace_id, '{owner,admin,editor}')
    or (private.has_role(workspace_id, '{creator}') and author_id = (select auth.uid()))
  );
create policy contents_delete on public.contents for delete to authenticated
  using (private.has_role(workspace_id, '{owner,admin,editor}'));

create policy content_versions_select on public.content_versions for select to authenticated
  using (private.has_role(workspace_id, '{owner,admin,editor,creator,analyst,client}')
         and exists (select 1 from public.contents c where c.id = content_id));

create policy content_media_select on public.content_media for select to authenticated
  using (exists (select 1 from public.contents c where c.id = content_id));
create policy content_media_write on public.content_media for all to authenticated
  using (private.has_role(workspace_id, '{owner,admin,editor,creator}')
         and exists (select 1 from public.contents c where c.id = content_id))
  with check (private.has_role(workspace_id, '{owner,admin,editor,creator}'));

create policy campaign_contents_select on public.campaign_contents for select to authenticated
  using (private.has_role(workspace_id, '{owner,admin,editor,creator,analyst}'));
create policy campaign_contents_write on public.campaign_contents for all to authenticated
  using (private.has_role(workspace_id, '{owner,admin,editor}'))
  with check (private.has_role(workspace_id, '{owner,admin,editor}'));

create policy approvals_select on public.approvals for select to authenticated
  using (private.is_member(workspace_id) and exists (select 1 from public.contents c where c.id = content_id));

revoke all on public.campaigns, public.contents, public.content_versions, public.content_media,
  public.campaign_contents, public.approvals from anon;
grant select, insert, update, delete on public.campaigns, public.contents, public.content_media,
  public.campaign_contents to authenticated;
grant select on public.content_versions, public.approvals to authenticated;
revoke update on public.contents from authenticated;
grant update (title, body, format, status, platforms, planned_for, brand_id) on public.contents to authenticated;

-- =============================================================================
-- RPCs de aprovação
-- =============================================================================

-- Envia o conteúdo para revisão (autor ou editor+).
create or replace function public.request_approval(p_content_id uuid, p_note text default null)
returns public.approvals
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.contents;
  a public.approvals;
begin
  select * into c from public.contents where id = p_content_id for update;
  if not found then
    raise exception 'Conteúdo não encontrado.' using errcode = 'P0002';
  end if;
  if not (private.has_role(c.workspace_id, '{owner,admin,editor}')
          or (private.has_role(c.workspace_id, '{creator}') and c.author_id = auth.uid())) then
    raise exception 'Sem permissão para solicitar aprovação.' using errcode = '42501';
  end if;
  if c.status not in ('idea', 'draft', 'changes_requested') then
    raise exception 'O conteúdo não pode ser enviado para revisão no status atual (%).', c.status using errcode = 'P0001';
  end if;

  insert into public.approvals (workspace_id, content_id, content_version, requested_by, request_note)
  values (c.workspace_id, c.id, c.current_version, auth.uid(), p_note)
  returning * into a;

  update public.contents set status = 'in_review' where id = c.id;
  return a;
end;
$$;

-- Decide uma aprovação (owner, admin, editor ou client).
create or replace function public.decide_approval(
  p_approval_id uuid,
  p_decision public.approval_status,
  p_comment text default null
)
returns public.approvals
language plpgsql
security definer
set search_path = ''
as $$
declare
  a public.approvals;
begin
  if p_decision = 'pending' then
    raise exception 'Decisão inválida.' using errcode = '22023';
  end if;

  select * into a from public.approvals where id = p_approval_id for update;
  if not found then
    raise exception 'Aprovação não encontrada.' using errcode = 'P0002';
  end if;
  if not private.has_role(a.workspace_id, '{owner,admin,editor,client}') then
    raise exception 'Sem permissão para decidir esta aprovação.' using errcode = '42501';
  end if;
  if a.status <> 'pending' then
    raise exception 'Esta aprovação já foi decidida.' using errcode = 'P0001';
  end if;
  if p_decision in ('changes_requested', 'rejected') and coalesce(trim(p_comment), '') = '' then
    raise exception 'Explique o motivo ao pedir ajustes ou rejeitar.' using errcode = '22023';
  end if;

  update public.approvals
     set status = p_decision, decision_comment = p_comment, decided_by = auth.uid(), decided_at = now()
   where id = a.id
  returning * into a;

  update public.contents
     set status = case p_decision when 'approved' then 'approved'::public.content_status
                                  else 'changes_requested'::public.content_status end
   where id = a.content_id;

  return a;
end;
$$;

revoke execute on function public.request_approval(uuid, text) from public, anon;
revoke execute on function public.decide_approval(uuid, public.approval_status, text) from public, anon;
grant execute on function public.request_approval(uuid, text) to authenticated;
grant execute on function public.decide_approval(uuid, public.approval_status, text) to authenticated;
