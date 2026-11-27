import 'server-only';
import { cache } from 'react';
import { notFound, redirect } from 'next/navigation';
import type { WorkspaceRole } from '@content-os/types';
import { createClient } from './supabase/server';

export interface SessionUser {
  id: string;
  email: string;
}

/** Usuário autenticado (JWT validado). Memoizado por requisição. */
export const getUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  return { id: data.claims.sub, email: String(data.claims.email ?? '') };
});

export async function requireUser(next?: string): Promise<SessionUser> {
  const user = await getUser();
  if (!user) redirect(next ? `/login?next=${encodeURIComponent(next)}` : '/login');
  return user;
}

export interface Membership {
  workspaceId: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  role: WorkspaceRole;
}

/** Workspaces dos quais o usuário participa (RLS garante o escopo). */
export const getMemberships = cache(async (): Promise<Membership[]> => {
  const user = await getUser();
  if (!user) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('workspace_members')
    .select('role, workspaces!inner(id, name, slug, logo_url)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: true });
  if (error) throw new Error('Não foi possível carregar seus workspaces.');
  return (data ?? []).map((row) => {
    const ws = row.workspaces as unknown as { id: string; name: string; slug: string; logo_url: string | null };
    return { workspaceId: ws.id, name: ws.name, slug: ws.slug, logoUrl: ws.logo_url, role: row.role };
  });
});

/** Resolve o workspace da URL e o papel do usuário; 404 se não for membro. */
export const requireWorkspace = cache(async (slug: string) => {
  const user = await requireUser(`/w/${slug}`);
  const memberships = await getMemberships();
  const current = memberships.find((m) => m.slug === slug);
  if (!current) notFound();
  return { user, workspace: current, memberships };
});

export const getProfile = cache(async () => {
  const user = await getUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from('profiles')
    .select('full_name, avatar_url, onboarded_at, timezone, locale')
    .eq('id', user.id)
    .maybeSingle();
  return data;
});
