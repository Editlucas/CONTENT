-- =============================================================================
-- CONTENT OS · 0001 · Fundação: extensões, schema privado, enums e utilitários
-- =============================================================================
-- Convenções:
--   * Toda tabela em `public` tem RLS habilitado (e forçado) — sem exceções.
--   * Dados sensíveis (tokens) vivem no schema `private`, que NÃO é exposto pela
--     API (PostgREST) e não concede privilégios de tabela a anon/authenticated.
--   * Funções SECURITY DEFINER usam `set search_path = ''` e nomes qualificados.
-- =============================================================================

create extension if not exists pgcrypto with schema extensions;

-- Schema privado -------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public;
-- authenticated precisa de USAGE apenas para executar as funções auxiliares
-- usadas pelas políticas RLS. Nenhuma tabela do schema é concedida.
grant usage on schema private to authenticated, service_role;

-- Enums de domínio (espelhados em packages/types/src/enums.ts) ---------------
create type public.workspace_role as enum ('owner', 'admin', 'editor', 'creator', 'analyst', 'client');
create type public.social_platform as enum ('instagram', 'facebook', 'tiktok', 'youtube', 'linkedin');
create type public.content_status as enum (
  'idea', 'draft', 'in_review', 'changes_requested', 'approved', 'scheduled', 'published', 'archived'
);
create type public.content_format as enum ('post', 'carousel', 'reel', 'story', 'short', 'video', 'article', 'thread');
create type public.publication_status as enum ('draft', 'scheduled', 'processing', 'published', 'failed', 'cancelled');
create type public.publish_job_status as enum (
  'queued', 'running', 'succeeded', 'retry_scheduled', 'failed', 'needs_reconciliation', 'cancelled'
);
create type public.approval_status as enum ('pending', 'approved', 'changes_requested', 'rejected');
create type public.campaign_status as enum ('planning', 'active', 'paused', 'completed', 'archived');
create type public.social_account_status as enum ('active', 'expired', 'revoked', 'error');
create type public.media_kind as enum ('image', 'video', 'audio', 'document');
create type public.ai_task as enum ('caption', 'script', 'ideas', 'campaign', 'planning', 'analysis', 'brand_context');
create type public.subscription_status as enum ('trialing', 'active', 'past_due', 'canceled', 'incomplete');
create type public.invitation_status as enum ('pending', 'accepted', 'revoked', 'expired');

-- updated_at automático ------------------------------------------------------
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Conversão segura de texto para uuid (usada em políticas do Storage) -------
create or replace function private.try_uuid(value text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
begin
  return value::uuid;
exception when invalid_text_representation then
  return null;
end;
$$;

grant execute on function private.try_uuid(text) to authenticated, service_role;

-- Defesa em profundidade: novas tabelas em public não concedem nada a anon.
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke execute on functions from anon, public;
