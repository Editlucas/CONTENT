import type { Metadata } from 'next';
import Link from 'next/link';
import { Palette } from 'lucide-react';
import { can } from '@content-os/permissions';
import { Badge, Card, EmptyState } from '@content-os/ui';
import { PageHeader } from '@/components/page-header';
import { requireModule } from '@/lib/module-access';
import { navItem } from '@/lib/navigation';
import { createClient } from '@/lib/supabase/server';
import { CreateBrandDialog } from './create-brand-dialog';

export const metadata: Metadata = { title: 'Brand Center' };

export default async function BrandsPage({ params, searchParams }: PageProps<'/w/[slug]/brands'>) {
  const { slug } = await params;
  const showArchived = (await searchParams).archived === '1';
  const { workspace } = await requireModule(slug, 'brands');
  const canManage = can(workspace.role, 'brands.manage');
  const supabase = await createClient();

  let query = supabase
    .from('brands')
    .select('id, name, description, primary_color, website, archived_at')
    .eq('workspace_id', workspace.workspaceId)
    .order('name');
  query = showArchived ? query.not('archived_at', 'is', null) : query.is('archived_at', null);
  const { data: brands } = await query;
  const item = navItem('brands');

  return (
    <>
      <PageHeader
        title={item.label}
        description={item.description}
        status={item.status}
        actions={canManage ? <CreateBrandDialog workspaceSlug={slug} /> : null}
      />
      <div className="mb-5 flex gap-2">
        <Link href={`/w/${slug}/brands` as never}>
          <Badge tone={showArchived ? 'neutral' : 'inverse'}>Ativas</Badge>
        </Link>
        <Link href={`/w/${slug}/brands?archived=1` as never}>
          <Badge tone={showArchived ? 'inverse' : 'neutral'}>Arquivadas</Badge>
        </Link>
      </div>

      {!brands?.length ? (
        <Card>
          <EmptyState
            icon={<Palette />}
            title={showArchived ? 'Nenhuma marca arquivada' : 'Nenhuma marca ainda'}
            description="Cada marca guarda cor, tom de voz, público e pilares — o contexto usado no planejamento e na IA."
            action={canManage && !showArchived ? <CreateBrandDialog workspaceSlug={slug} /> : null}
          />
        </Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {brands.map((b, i) => (
            <li key={b.id} className="animate-rise" style={{ animationDelay: `${i * 40}ms` }}>
              <Link
                href={`/w/${slug}/brands/${b.id}` as never}
                className="group relative block overflow-hidden rounded-3xl bg-surface p-6 ring-1 ring-glass-border shadow-float transition-all duration-500 ease-(--ease-premium) hover:-translate-y-1"
              >
                <div
                  aria-hidden
                  className="absolute -top-16 -right-16 size-48 rounded-full opacity-40 blur-3xl transition-opacity duration-500 group-hover:opacity-70"
                  style={{ background: b.primary_color ?? 'var(--border-strong)' }}
                />
                <span
                  className="relative grid size-12 place-items-center rounded-2xl font-display text-lg font-semibold text-background ring-1 ring-white/10"
                  style={{ background: b.primary_color ?? 'var(--surface-raised)' }}
                >
                  {b.name.slice(0, 1).toUpperCase()}
                </span>
                <p className="relative mt-6 font-display text-lg font-semibold">{b.name}</p>
                <p className="relative mt-1 line-clamp-2 min-h-10 text-sm text-muted-foreground">
                  {b.description || 'Sem descrição.'}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
