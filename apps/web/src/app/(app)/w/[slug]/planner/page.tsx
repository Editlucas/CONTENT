import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarDays, ChevronLeft, ChevronRight, FilePen, List, Palette } from 'lucide-react';
import { can } from '@content-os/permissions';
import { CONTENT_STATUSES, type ContentStatus } from '@content-os/types';
import { Badge, Button, Card, CardContent, EmptyState, cn } from '@content-os/ui';
import { PageHeader } from '@/components/page-header';
import { getProfile } from '@/lib/auth';
import { getActiveBrandId } from '@/lib/brand';
import { FORMAT_LABELS, STATUS_META } from '@/lib/content';
import {
  currentMonth, isValidMonth, monthGrid, monthRangeIso, shiftMonth, zonedDayKey,
} from '@/lib/datetime';
import { PLATFORM_LABELS, formatDateTime } from '@/lib/format';
import { requireModule } from '@/lib/module-access';
import { navItem } from '@/lib/navigation';
import { createClient } from '@/lib/supabase/server';
import { CreateContentDialog } from './create-content-dialog';

export const metadata: Metadata = { title: 'Content Planner' };

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export default async function PlannerPage({ params, searchParams }: PageProps<'/w/[slug]/planner'>) {
  const { slug } = await params;
  const sp = await searchParams;
  const { workspace } = await requireModule(slug, 'planner');
  const [profile, activeBrandId, supabase] = await Promise.all([
    getProfile(),
    getActiveBrandId(workspace.workspaceId),
    createClient(),
  ]);
  const tz = profile?.timezone ?? 'America/Sao_Paulo';
  const view = sp.view === 'list' ? 'list' : 'calendar';
  const month = isValidMonth(sp.month) ? sp.month : currentMonth(tz);
  const status = CONTENT_STATUSES.includes(sp.status as ContentStatus) ? (sp.status as ContentStatus) : null;
  const canCreate = can(workspace.role, 'content.create');

  const { data: brands } = await supabase
    .from('brands')
    .select('id, name, primary_color')
    .eq('workspace_id', workspace.workspaceId)
    .is('archived_at', null)
    .order('name');
  const brandList = brands ?? [];
  const brandById = new Map(brandList.map((b) => [b.id, b]));
  const activeBrand = activeBrandId ? brandById.get(activeBrandId) : undefined;

  let query = supabase
    .from('contents')
    .select('id, title, status, format, platforms, planned_for, brand_id, updated_at')
    .eq('workspace_id', workspace.workspaceId)
    .neq('status', 'archived');
  if (activeBrand) query = query.eq('brand_id', activeBrand.id);
  if (status) query = query.eq('status', status);
  if (view === 'calendar') {
    const range = monthRangeIso(month, tz);
    query = query.gte('planned_for', range.from).lt('planned_for', range.to).order('planned_for');
  } else {
    query = query.order('updated_at', { ascending: false }).limit(200);
  }
  const { data: contents } = await query;
  const items = contents ?? [];

  // Ideias e rascunhos sem data (barra lateral do calendário).
  let unscheduledQuery = supabase
    .from('contents')
    .select('id, title, status, brand_id')
    .eq('workspace_id', workspace.workspaceId)
    .is('planned_for', null)
    .in('status', ['idea', 'draft', 'changes_requested'])
    .order('updated_at', { ascending: false })
    .limit(20);
  if (activeBrand) unscheduledQuery = unscheduledQuery.eq('brand_id', activeBrand.id);
  const { data: unscheduled } = view === 'calendar' ? await unscheduledQuery : { data: [] };

  const base = `/w/${slug}/planner`;
  const qs = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams();
    const current = { view, month: view === 'calendar' ? month : null, status, ...patch };
    for (const [k, v] of Object.entries(current)) if (v) next.set(k, v);
    const s = next.toString();
    return (s ? `${base}?${s}` : base) as never;
  };
  const item = navItem('planner');
  const defaultBrandId = activeBrand?.id ?? brandList[0]?.id ?? '';
  const createButton =
    canCreate && brandList.length > 0 ? (
      <CreateContentDialog workspaceSlug={slug} brands={brandList} defaultBrandId={defaultBrandId} />
    ) : null;

  if (brandList.length === 0) {
    return (
      <>
        <PageHeader title={item.label} description={item.description} />
        <Card>
          <EmptyState
            icon={<Palette />}
            title="Cadastre uma marca primeiro"
            description="Todo conteúdo pertence a uma marca — é dela que vêm o tom de voz e as diretrizes."
            action={
              can(workspace.role, 'brands.manage') ? (
                <Button asChild variant="light">
                  <Link href={`/w/${slug}/brands` as never}>Ir para o Brand Center</Link>
                </Button>
              ) : null
            }
          />
        </Card>
      </>
    );
  }

  const today = zonedDayKey(new Date().toISOString(), tz);
  const byDay = new Map<string, typeof items>();
  for (const c of items) {
    if (!c.planned_for) continue;
    const key = zonedDayKey(c.planned_for, tz);
    byDay.set(key, [...(byDay.get(key) ?? []), c]);
  }
  const monthLabel = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${month}-01T12:00:00Z`),
  );

  return (
    <>
      <PageHeader
        title={item.label}
        description={activeBrand ? `Conteúdos de ${activeBrand.name}.` : 'Conteúdos de todas as marcas.'}
        actions={createButton}
      />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <nav aria-label="Visualização" className="glass flex rounded-full p-1">
          {[
            { key: 'calendar', label: 'Calendário', icon: CalendarDays },
            { key: 'list', label: 'Lista', icon: List },
          ].map((v) => (
            <Link
              key={v.key}
              href={qs({ view: v.key, month: v.key === 'calendar' ? month : null })}
              aria-current={view === v.key ? 'page' : undefined}
              className={cn(
                'flex h-8 items-center gap-2 rounded-full px-3.5 text-xs font-medium transition-all duration-300',
                view === v.key ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <v.icon className="size-3.5" /> {v.label}
            </Link>
          ))}
        </nav>
        <div className="flex flex-wrap gap-1.5">
          <Link href={qs({ status: null })}>
            <Badge tone={!status ? 'inverse' : 'neutral'}>Todos</Badge>
          </Link>
          {(['idea', 'draft', 'in_review', 'changes_requested', 'approved', 'scheduled', 'published'] as const).map((s) => (
            <Link key={s} href={qs({ status: s })}>
              <Badge tone={status === s ? 'inverse' : 'neutral'}>{STATUS_META[s].label}</Badge>
            </Link>
          ))}
        </div>
      </div>

      {view === 'calendar' ? (
        <div className="grid gap-6 xl:grid-cols-[1fr_260px]">
          <Card className="animate-rise overflow-hidden">
            <div className="flex items-center justify-between gap-3 p-5">
              <p className="font-display text-lg font-semibold capitalize">{monthLabel}</p>
              <div className="flex items-center gap-1">
                <Button asChild size="icon-sm" variant="ghost" aria-label="Mês anterior">
                  <Link href={qs({ month: shiftMonth(month, -1) })}><ChevronLeft /></Link>
                </Button>
                <Button asChild size="sm" variant="secondary">
                  <Link href={qs({ month: currentMonth(tz) })}>Hoje</Link>
                </Button>
                <Button asChild size="icon-sm" variant="ghost" aria-label="Próximo mês">
                  <Link href={qs({ month: shiftMonth(month, 1) })}><ChevronRight /></Link>
                </Button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <div className="grid min-w-[720px] grid-cols-7 border-t border-border/60">
                {WEEKDAYS.map((d) => (
                  <div key={d} className="px-3 py-2 text-[11px] font-medium tracking-wide text-subtle-foreground uppercase">
                    {d}
                  </div>
                ))}
                {monthGrid(month).map((day) => {
                  const dayItems = byDay.get(day.key) ?? [];
                  return (
                    <div
                      key={day.key}
                      className={cn(
                        'min-h-28 border-t border-r border-border/40 p-2 [&:nth-child(7n)]:border-r-0',
                        !day.inMonth && 'bg-background-deep/40',
                      )}
                    >
                      <span
                        className={cn(
                          'grid size-7 place-items-center rounded-full text-xs tabular-nums',
                          day.key === today ? 'bg-accent font-semibold text-accent-foreground' : day.inMonth ? 'text-muted-foreground' : 'text-subtle-foreground/50',
                        )}
                      >
                        {day.day}
                      </span>
                      <ul className="mt-1 flex flex-col gap-1">
                        {dayItems.slice(0, 3).map((c) => (
                          <li key={c.id}>
                            <Link
                              href={`${base}/${c.id}` as never}
                              title={c.title}
                              className="flex items-center gap-1.5 rounded-lg bg-surface-raised px-2 py-1 text-[11px] font-medium ring-1 ring-border transition-colors hover:ring-border-strong"
                            >
                              <span className={cn('size-1.5 shrink-0 rounded-full', STATUS_META[c.status].dot)} />
                              <span className="truncate">{c.title}</span>
                            </Link>
                          </li>
                        ))}
                        {dayItems.length > 3 ? (
                          <li className="px-2 text-[11px] text-subtle-foreground">+{dayItems.length - 3} mais</li>
                        ) : null}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>
          <Card className="animate-rise self-start [animation-delay:80ms]">
            <CardContent className="p-5">
              <p className="font-display text-sm font-semibold">Sem data</p>
              <p className="mt-1 text-xs text-muted-foreground">Ideias e rascunhos ainda não planejados.</p>
              {unscheduled?.length ? (
                <ul className="mt-4 flex flex-col gap-1.5">
                  {unscheduled.map((c) => (
                    <li key={c.id}>
                      <Link
                        href={`${base}/${c.id}` as never}
                        className="flex items-center gap-2 rounded-xl bg-surface-sunken px-3 py-2 text-sm ring-1 ring-border hover:ring-border-strong"
                      >
                        <span className={cn('size-1.5 shrink-0 rounded-full', STATUS_META[c.status].dot)} />
                        <span className="truncate">{c.title}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-xs text-subtle-foreground">Nada pendente.</p>
              )}
            </CardContent>
          </Card>
        </div>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            icon={<FilePen />}
            title="Nenhum conteúdo encontrado"
            description={status ? 'Nenhum conteúdo com este status.' : 'Crie o primeiro conteúdo para começar o planejamento.'}
            action={createButton}
          />
        </Card>
      ) : (
        <Card className="animate-rise">
          <ul className="flex flex-col divide-y divide-border/50">
            {items.map((c) => (
              <li key={c.id}>
                <Link
                  href={`${base}/${c.id}` as never}
                  className="flex flex-col gap-2 px-5 py-4 transition-colors hover:bg-surface-raised/50 sm:flex-row sm:items-center sm:gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{c.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {brandById.get(c.brand_id)?.name ?? 'Marca'} · {FORMAT_LABELS[c.format]}
                      {c.planned_for ? ` · ${formatDateTime(c.planned_for, tz)}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex -space-x-1.5">
                      {c.platforms.map((p) => (
                        <span key={p} className="grid size-6 place-items-center rounded-full bg-surface-raised text-[9px] font-semibold ring-2 ring-surface">
                          {PLATFORM_LABELS[p].short}
                        </span>
                      ))}
                    </div>
                    <Badge tone={STATUS_META[c.status].tone}>{STATUS_META[c.status].label}</Badge>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
