-- =============================================================================
-- CONTENT OS · 0003 · Brand Center e Media Library
-- brands, brand_guidelines, media_assets, brand_assets + bucket de Storage
--
-- Integridade multi-tenant: tabelas filhas referenciam o pai por
-- (id, workspace_id). Assim é impossível, mesmo via service_role, associar
-- registros de workspaces diferentes.
-- =============================================================================

create table public.brands (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 48),
  description text check (char_length(description) <= 500),
  primary_color text check (primary_color ~ '^#[0-9a-fA-F]{6}$'),
  website text check (char_length(website) <= 512),
  created_by uuid references auth.users (id) on delete set null,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, slug),
  unique (id, workspace_id)
);
create index brands_workspace_idx on public.brands (workspace_id) where archived_at is null;
create trigger brands_updated_at before update on public.brands
  for each row execute function private.set_updated_at();

create table public.brand_guidelines (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  brand_id uuid not null unique,
  voice_tone text check (char_length(voice_tone) <= 2000),
  audience text check (char_length(audience) <= 2000),
  pillars text[] not null default '{}' check (cardinality(pillars) <= 12),
  do_list text[] not null default '{}' check (cardinality(do_list) <= 30),
  dont_list text[] not null default '{}' check (cardinality(dont_list) <= 30),
  hashtags text[] not null default '{}' check (cardinality(hashtags) <= 50),
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (brand_id, workspace_id) references public.brands (id, workspace_id) on delete cascade
);
create index brand_guidelines_workspace_idx on public.brand_guidelines (workspace_id);
create trigger brand_guidelines_updated_at before update on public.brand_guidelines
  for each row execute function private.set_updated_at();

-- media_assets: metadados; o binário fica no Storage em media/{workspace_id}/...
create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  brand_id uuid,
  bucket text not null default 'media' check (bucket = 'media'),
  storage_path text not null unique,
  kind public.media_kind not null,
  mime_type text not null check (char_length(mime_type) <= 127),
  size_bytes bigint not null check (size_bytes > 0),
  width int check (width > 0),
  height int check (height > 0),
  duration_ms int check (duration_ms >= 0),
  checksum_sha256 text check (checksum_sha256 ~ '^[0-9a-f]{64}$'),
  alt_text text check (char_length(alt_text) <= 500),
  tags text[] not null default '{}',
  uploaded_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, workspace_id),
  -- O caminho precisa começar pelo workspace dono do arquivo.
  check (split_part(storage_path, '/', 1) = workspace_id::text),
  foreign key (brand_id, workspace_id) references public.brands (id, workspace_id) on delete set null (brand_id)
);
create index media_assets_workspace_idx on public.media_assets (workspace_id, created_at desc);
create index media_assets_brand_idx on public.media_assets (brand_id) where brand_id is not null;
create trigger media_assets_updated_at before update on public.media_assets
  for each row execute function private.set_updated_at();

create table public.brand_assets (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  brand_id uuid not null,
  media_asset_id uuid not null,
  kind text not null check (kind in ('logo', 'icon', 'font', 'palette', 'template', 'reference')),
  label text check (char_length(label) <= 120),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (brand_id, media_asset_id),
  foreign key (brand_id, workspace_id) references public.brands (id, workspace_id) on delete cascade,
  foreign key (media_asset_id, workspace_id) references public.media_assets (id, workspace_id) on delete cascade
);
create index brand_assets_workspace_idx on public.brand_assets (workspace_id);

-- RLS ------------------------------------------------------------------------
alter table public.brands enable row level security;
alter table public.brand_guidelines enable row level security;
alter table public.media_assets enable row level security;
alter table public.brand_assets enable row level security;

-- brands.view: todos os membros · brands.manage: owner, admin, editor
create policy brands_select on public.brands for select to authenticated
  using (private.is_member(workspace_id));
create policy brands_insert on public.brands for insert to authenticated
  with check (private.has_role(workspace_id, '{owner,admin,editor}'));
create policy brands_update on public.brands for update to authenticated
  using (private.has_role(workspace_id, '{owner,admin,editor}'))
  with check (private.has_role(workspace_id, '{owner,admin,editor}'));
create policy brands_delete on public.brands for delete to authenticated
  using (private.has_role(workspace_id, '{owner,admin}'));

create policy brand_guidelines_select on public.brand_guidelines for select to authenticated
  using (private.is_member(workspace_id));
create policy brand_guidelines_write on public.brand_guidelines for all to authenticated
  using (private.has_role(workspace_id, '{owner,admin,editor}'))
  with check (private.has_role(workspace_id, '{owner,admin,editor}'));

-- media.view: sem client · media.upload: + creator · media.delete: owner, admin, editor
create policy media_select on public.media_assets for select to authenticated
  using (private.has_role(workspace_id, '{owner,admin,editor,creator,analyst}'));
create policy media_insert on public.media_assets for insert to authenticated
  with check (
    private.has_role(workspace_id, '{owner,admin,editor,creator}')
    and uploaded_by = (select auth.uid())
  );
create policy media_update on public.media_assets for update to authenticated
  using (
    private.has_role(workspace_id, '{owner,admin,editor}')
    or (private.has_role(workspace_id, '{creator}') and uploaded_by = (select auth.uid()))
  )
  with check (private.has_role(workspace_id, '{owner,admin,editor,creator}'));
create policy media_delete on public.media_assets for delete to authenticated
  using (private.has_role(workspace_id, '{owner,admin,editor}'));

create policy brand_assets_select on public.brand_assets for select to authenticated
  using (private.is_member(workspace_id));
create policy brand_assets_write on public.brand_assets for all to authenticated
  using (private.has_role(workspace_id, '{owner,admin,editor}'))
  with check (private.has_role(workspace_id, '{owner,admin,editor}'));

revoke all on public.brands, public.brand_guidelines, public.media_assets, public.brand_assets from anon;
grant select, insert, update, delete on public.brands, public.brand_guidelines, public.media_assets, public.brand_assets to authenticated;
-- Colunas imutáveis após criação (workspace e caminho físico).
revoke update on public.media_assets from authenticated;
grant update (brand_id, alt_text, tags) on public.media_assets to authenticated;
revoke update on public.brands from authenticated;
grant update (name, slug, description, primary_color, website, archived_at) on public.brands to authenticated;

-- =============================================================================
-- Storage: bucket privado `media`. Caminho obrigatório: {workspace_id}/{arquivo}
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media', 'media', false, 524288000, -- 500 MB
  array[
    'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif',
    'video/mp4', 'video/quicktime', 'video/webm',
    'audio/mpeg', 'audio/wav', 'audio/aac',
    'application/pdf'
  ]
)
on conflict (id) do nothing;

create policy media_objects_select on storage.objects for select to authenticated
  using (
    bucket_id = 'media'
    and private.has_role(private.try_uuid((storage.foldername(name))[1]), '{owner,admin,editor,creator,analyst}')
  );
create policy media_objects_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'media'
    and private.has_role(private.try_uuid((storage.foldername(name))[1]), '{owner,admin,editor,creator}')
  );
create policy media_objects_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'media'
    and private.has_role(private.try_uuid((storage.foldername(name))[1]), '{owner,admin,editor}')
  );
