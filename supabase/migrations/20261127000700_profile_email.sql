-- =============================================================================
-- CONTENT OS · 0007 · E-mail no perfil (gestão de equipe)
-- O e-mail fica visível apenas para o próprio usuário e colegas de workspace
-- (política profiles_select). Sincronizado a partir de auth.users; o usuário
-- não pode editá-lo diretamente (sem grant de UPDATE na coluna).
-- =============================================================================

alter table public.profiles add column email text;

update public.profiles p set email = lower(u.email) from auth.users u where u.id = p.id;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    nullif(left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 80), ''),
    lower(new.email)
  );
  return new;
end;
$$;

create or replace function private.sync_user_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = lower(new.email) where id = new.id;
  return null;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function private.sync_user_email();
