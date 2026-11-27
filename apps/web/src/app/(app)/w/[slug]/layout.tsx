import type { CSSProperties } from 'react';
import { cookies } from 'next/headers';
import { can, ROLE_LABELS } from '@content-os/permissions';
import { AppShell } from '@/components/shell/app-shell';
import type { ShellNavGroup } from '@/components/shell/types';
import { getProfile, requireWorkspace } from '@/lib/auth';
import { brandCookieName } from '@/lib/brand';
import { NAVIGATION, workspaceHref } from '@/lib/navigation';
import { createClient } from '@/lib/supabase/server';

export default async function WorkspaceLayout({ children, params }: LayoutProps<'/w/[slug]'>) {
  const { slug } = await params;
  const { user, workspace, memberships } = await requireWorkspace(slug);
  const supabase = await createClient();

  const [profile, brandsResult, cookieStore] = await Promise.all([
    getProfile(),
    supabase
      .from('brands')
      .select('id, name, primary_color')
      .eq('workspace_id', workspace.workspaceId)
      .is('archived_at', null)
      .order('name'),
    cookies(),
  ]);

  const brands = (brandsResult.data ?? []).map((b) => ({ id: b.id, name: b.name, color: b.primary_color }));
  const savedBrandId = cookieStore.get(brandCookieName(workspace.workspaceId))?.value ?? null;
  const activeBrand = brands.find((b) => b.id === savedBrandId) ?? null;

  // Navegação filtrada no SERVIDOR pelo papel do usuário.
  const nav: ShellNavGroup[] = NAVIGATION.map((group) => ({
    label: group.label,
    items: group.items
      .filter((item) => can(workspace.role, item.permission))
      .map((item) => ({
        key: item.key,
        label: item.label,
        href: workspaceHref(slug, item.segment),
        icon: item.icon,
        status: item.status,
      })),
  })).filter((g) => g.items.length > 0);

  const style = { '--ambient': activeBrand?.color ?? '#b8f52b' } as CSSProperties;

  return (
    <div className="ambient-glow" style={style}>
      <AppShell
        nav={nav}
        workspace={{ name: workspace.name, slug: workspace.slug, role: workspace.role }}
        workspaces={memberships.map((m) => ({ name: m.name, slug: m.slug, role: m.role }))}
        brands={brands}
        activeBrandId={activeBrand?.id ?? null}
        user={{ name: profile?.full_name ?? '', email: user.email, roleLabel: ROLE_LABELS[workspace.role].label }}
      >
        {children}
      </AppShell>
    </div>
  );
}
