import type { Metadata } from 'next';
import Link from 'next/link';
import { Megaphone } from 'lucide-react';
import { can } from '@content-os/permissions';
import { Badge, Card, EmptyState } from '@content-os/ui';
import { PageHeader } from '@/components/page-header';
import { getActiveBrandId } from '@/lib/brand';
import { requireModule } from '@/lib/module-access';
import { navItem } from '@/lib/navigation';
import { createClient } from '@/lib/supabase/server';
import { CreateCampaignDialog } from './create-campaign-dialog';
import { CAMPAIGN_STATUS_META } from './status';

export const metadata: Metadata = { title: 'Campaign Manager' };

const fmtDate = (d: string | null) =>
  d ? new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`)) : '—';

export default async function CampaignsPage({ params }: PageProps<'/w/[slug]/campaigns'>) {
  const { slug } = await params;
  const { workspace } = await requireModule(slug, 'campaigns');
  const [supabase, activeBrandId] = await Promise.all([createClient(), getActiveBrandId(workspace.workspaceId)]);
  const canManage = can(workspace.role, 'campaigns.manage');

  const { data: brands } = await supabase.from('brands').select('id, name, primary_color')
    .eq('workspace_id', workspace.workspaceId).is('archived_at', null).order('name');
  const brandById = new Map((brands ?? []).map((b) => [b.id, b]));
  const activeBrand = activeBrandId ? brandById.get(activeBrandId) : undefined;

  let q = supabase.from('campaigns').select('id, name, objective, status, starts_on, ends_on, brand_id, campaign_contents(count)')
    .eq('workspace_id', workspace.workspaceId).order('created_at', { ascending: false });
  if (activeBrand) q = q.eq('brand_id', activeBrand.id);
  const { data: campaigns } = await q;
  const item = navItem('campaigns');
  const dialog = canManage && brands?.length
    ? <CreateCampaignDialog workspaceSlug={slug} brands={brands} defaultBrandId={activeBrand?.id ?? brands[0]!.id} />
    : null;

  return (
    <>
      <PageHeader title={item.label} description={activeBrand ? `Campanhas de ${activeBrand.name}.` : item.description} actions={dialog} />
      {!campaigns?.length ? (
        <Card className="animate-rise">
          <EmptyState
            icon={<Megaphone />}
            title="Nenhuma campanha"
            description={brands?.length ? 'Agrupe conteúdos por objetivo e período para acompanhar cada iniciativa.' : 'Cadastre uma marca no Brand Center antes de criar campanhas.'}
            action={dialog}
          />
        </Card>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {campaigns.map((c, i) => {
            const brand = brandById.get(c.brand_id);
            const meta = CAMPAIGN_STATUS_META[c.status];
            const count = (c.campaign_contents as unknown as { count: number }[])?.[0]?.count ?? 0;
            return (
              <li key={c.id} className="animate-rise" style={{ animationDelay: `${i * 40}ms` }}>
                <Link href={`/w/${slug}/campaigns/${c.id}` as never}
                  className="block rounded-3xl bg-surface p-6 ring-1 ring-glass-border shadow-float transition-all duration-500 ease-(--ease-premium) hover:-translate-y-1">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="size-2.5 rounded-full" style={{ background: brand?.primary_color ?? 'var(--border-strong)' }} />
                      {brand?.name ?? 'Marca'}
                    </span>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </div>
                  <p className="mt-4 font-display text-lg font-semibold">{c.name}</p>
                  <p className="mt-1 line-clamp-2 min-h-10 text-sm text-muted-foreground">{c.objective || 'Sem objetivo definido.'}</p>
                  <div className="mt-5 flex items-center justify-between text-xs text-subtle-foreground">
                    <span>{fmtDate(c.starts_on)} → {fmtDate(c.ends_on)}</span>
                    <span>{count} {count === 1 ? 'conteúdo' : 'conteúdos'}</span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
