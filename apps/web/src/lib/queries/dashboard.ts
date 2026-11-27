import 'server-only';
import { can } from '@content-os/permissions';
import type { SocialPlatform, WorkspaceRole } from '@content-os/types';
import { createClient } from '@/lib/supabase/server';

export interface DashboardData {
  counts: {
    inProduction: number;
    pendingApprovals: number;
    scheduled: number | null;
    publishedLast30: number | null;
  };
  setup: {
    hasBrand: boolean;
    hasTeam: boolean;
    hasSocial: boolean | null;
    hasContent: boolean;
  };
  upcoming: { id: string; platform: SocialPlatform; scheduledAt: string; title: string }[] | null;
  approvals: { id: string; contentId: string; title: string; requestedAt: string }[];
}

type Client = Awaited<ReturnType<typeof createClient>>;

async function count(query: PromiseLike<{ count: number | null; error: unknown }>): Promise<number> {
  const { count: c, error } = await query;
  if (error) throw new Error('Falha ao carregar o dashboard.');
  return c ?? 0;
}

/**
 * Todas as consultas passam pelo RLS com a sessão do usuário. Blocos que o
 * papel não pode ver retornam null (a UI os oculta), em vez de zero.
 */
export async function getDashboardData(workspaceId: string, role: WorkspaceRole): Promise<DashboardData> {
  const supabase: Client = await createClient();
  const canPublishing = can(role, 'publishing.view');
  const canSocial = can(role, 'social.view');
  const since = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
  const head = { count: 'exact', head: true } as const;

  const [inProduction, pendingApprovals, scheduled, publishedLast30, brands, members, social, contents, upcoming, approvals] =
    await Promise.all([
      count(supabase.from('contents').select('id', head).eq('workspace_id', workspaceId)
        .in('status', ['idea', 'draft', 'in_review', 'changes_requested'])),
      count(supabase.from('approvals').select('id', head).eq('workspace_id', workspaceId).eq('status', 'pending')),
      canPublishing
        ? count(supabase.from('publications').select('id', head).eq('workspace_id', workspaceId).eq('status', 'scheduled'))
        : null,
      canPublishing
        ? count(supabase.from('publications').select('id', head).eq('workspace_id', workspaceId)
            .eq('status', 'published').gte('published_at', since))
        : null,
      count(supabase.from('brands').select('id', head).eq('workspace_id', workspaceId)),
      count(supabase.from('workspace_members').select('id', head).eq('workspace_id', workspaceId)),
      canSocial ? count(supabase.from('social_accounts').select('id', head).eq('workspace_id', workspaceId)) : null,
      count(supabase.from('contents').select('id', head).eq('workspace_id', workspaceId)),
      canPublishing
        ? supabase.from('publications')
            .select('id, platform, scheduled_at, contents(title)')
            .eq('workspace_id', workspaceId).eq('status', 'scheduled')
            .order('scheduled_at', { ascending: true }).limit(5)
        : null,
      supabase.from('approvals')
        .select('id, content_id, created_at, contents(title)')
        .eq('workspace_id', workspaceId).eq('status', 'pending')
        .order('created_at', { ascending: true }).limit(5),
    ]);

  type WithTitle = { contents: { title: string } | null };

  return {
    counts: { inProduction, pendingApprovals, scheduled, publishedLast30 },
    setup: { hasBrand: brands > 0, hasTeam: members > 1, hasSocial: social === null ? null : social > 0, hasContent: contents > 0 },
    upcoming: upcoming
      ? (upcoming.data ?? []).map((p) => ({
          id: p.id,
          platform: p.platform,
          scheduledAt: p.scheduled_at ?? '',
          title: (p as unknown as WithTitle).contents?.title ?? 'Conteúdo',
        }))
      : null,
    approvals: (approvals.data ?? []).map((a) => ({
      id: a.id,
      contentId: a.content_id,
      requestedAt: a.created_at,
      title: (a as unknown as WithTitle).contents?.title ?? 'Conteúdo',
    })),
  };
}
