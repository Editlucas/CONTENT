import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, CalendarClock, Check, CircleCheckBig, FilePen, Send } from 'lucide-react';
import { can } from '@content-os/permissions';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, cn } from '@content-os/ui';
import { PageHeader } from '@/components/page-header';
import { getProfile, requireWorkspace } from '@/lib/auth';
import { PLATFORM_LABELS, formatDateTime, formatRelative, greeting } from '@/lib/format';
import { getDashboardData } from '@/lib/queries/dashboard';

export const metadata: Metadata = { title: 'Dashboard' };

export default async function DashboardPage({ params }: PageProps<'/w/[slug]'>) {
  const { slug } = await params;
  const { workspace } = await requireWorkspace(slug);
  const [profile, data] = await Promise.all([getProfile(), getDashboardData(workspace.workspaceId, workspace.role)]);
  const tz = profile?.timezone ?? 'America/Sao_Paulo';
  const firstName = profile?.full_name?.split(' ')[0];
  const base = `/w/${slug}`;

  const steps = [
    { done: data.setup.hasBrand, label: 'Cadastre sua primeira marca', href: `${base}/brands`, show: can(workspace.role, 'brands.manage') },
    { done: data.setup.hasTeam, label: 'Convide sua equipe ou cliente', href: `${base}/team`, show: can(workspace.role, 'members.invite') },
    { done: Boolean(data.setup.hasSocial), label: 'Conecte uma rede social', href: `${base}/social`, show: can(workspace.role, 'social.connect') },
    { done: data.setup.hasContent, label: 'Planeje o primeiro conteúdo', href: `${base}/planner`, show: can(workspace.role, 'content.create') },
  ].filter((s) => s.show);
  const completed = steps.filter((s) => s.done).length;

  const kpis = [
    { label: 'Em produção', value: data.counts.inProduction, hint: 'ideias, rascunhos e revisões', icon: FilePen },
    { label: 'Aguardando aprovação', value: data.counts.pendingApprovals, hint: 'pedidos de revisão abertos', icon: CircleCheckBig },
    { label: 'Agendadas', value: data.counts.scheduled, hint: 'publicações na fila', icon: CalendarClock },
    { label: 'Publicadas', value: data.counts.publishedLast30, hint: 'nos últimos 30 dias', icon: Send },
  ].filter((k) => k.value !== null);

  return (
    <>
      <PageHeader
        eyebrow={`${greeting(tz)}${firstName ? `, ${firstName}` : ''}`}
        title={workspace.name}
        description="Visão geral da produção, aprovações e publicações deste workspace."
        actions={
          can(workspace.role, 'content.create') ? (
            <Button asChild variant="light">
              <Link href={`${base}/planner` as never}>
                Novo conteúdo <ArrowRight />
              </Link>
            </Button>
          ) : null
        }
      />

      {steps.length > 0 && completed < steps.length ? (
        <Card className="mb-6 animate-rise overflow-hidden">
          <CardContent className="grid gap-6 p-6 md:grid-cols-[minmax(0,260px)_1fr] md:p-8">
            <div>
              <p className="font-display text-lg font-semibold">Primeiros passos</p>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {completed} de {steps.length} concluídos. Complete a configuração para aproveitar o fluxo completo.
              </p>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-surface-raised">
                <div
                  className="h-full rounded-full bg-accent transition-all duration-700"
                  style={{ width: `${(completed / steps.length) * 100}%` }}
                />
              </div>
            </div>
            <ol className="grid gap-2 sm:grid-cols-2">
              {steps.map((step) => (
                <li key={step.label}>
                  <Link
                    href={step.href as never}
                    className={cn(
                      'flex items-center gap-3 rounded-2xl p-3 ring-1 transition-all duration-300',
                      step.done
                        ? 'bg-accent-muted/40 ring-accent/20'
                        : 'bg-surface-sunken ring-border hover:bg-surface-raised hover:ring-border-strong',
                    )}
                  >
                    <span
                      className={cn(
                        'grid size-8 shrink-0 place-items-center rounded-full',
                        step.done ? 'bg-accent text-accent-foreground' : 'ring-1 ring-border-strong',
                      )}
                    >
                      {step.done ? <Check className="size-4" /> : null}
                    </span>
                    <span className={cn('text-sm', step.done ? 'text-muted-foreground line-through' : 'font-medium')}>
                      {step.label}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      ) : null}

      <section aria-label="Indicadores" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((kpi, i) => (
          <Card key={kpi.label} className="animate-rise" style={{ animationDelay: `${60 + i * 50}ms` }}>
            <CardContent className="flex flex-col gap-4 p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium tracking-wide text-muted-foreground">{kpi.label}</span>
                <span className="grid size-8 place-items-center rounded-full bg-surface-raised ring-1 ring-border">
                  <kpi.icon className="size-4 text-muted-foreground" />
                </span>
              </div>
              <div>
                <p className="font-display text-4xl font-semibold tabular-nums">{kpi.value}</p>
                <p className="mt-1 text-xs text-subtle-foreground">{kpi.hint}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {data.upcoming !== null ? (
          <Card className="animate-rise [animation-delay:260ms]">
            <CardHeader>
              <div>
                <CardTitle>Próximas publicações</CardTitle>
                <CardDescription>Uma publicação por rede social.</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              {data.upcoming.length === 0 ? (
                <EmptyState
                  icon={<CalendarClock />}
                  title="Nada agendado ainda"
                  description="Conteúdos aprovados podem ser agendados para cada rede conectada."
                  className="py-8"
                />
              ) : (
                <ul className="flex flex-col gap-2">
                  {data.upcoming.map((p) => (
                    <li key={p.id} className="flex items-center gap-3 rounded-2xl bg-surface-sunken p-3 ring-1 ring-border">
                      <span className="grid size-9 place-items-center rounded-full bg-foreground text-[11px] font-semibold text-background">
                        {PLATFORM_LABELS[p.platform].short}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">{p.title}</span>
                      <span className="text-xs text-muted-foreground tabular-nums">{formatDateTime(p.scheduledAt, tz)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        ) : null}

        <Card className="animate-rise [animation-delay:310ms]">
          <CardHeader>
            <div>
              <CardTitle>Aguardando aprovação</CardTitle>
              <CardDescription>Pedidos de revisão mais antigos primeiro.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {data.approvals.length === 0 ? (
              <EmptyState
                icon={<CircleCheckBig />}
                title="Nenhuma aprovação pendente"
                description="Quando um conteúdo for enviado para revisão, ele aparece aqui."
                className="py-8"
              />
            ) : (
              <ul className="flex flex-col gap-2">
                {data.approvals.map((a) => (
                  <li key={a.id} className="flex items-center gap-3 rounded-2xl bg-surface-sunken p-3 ring-1 ring-border">
                    <span className="size-2 shrink-0 rounded-full bg-warning" />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{a.title}</span>
                    <span className="text-xs text-muted-foreground">{formatRelative(a.requestedAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
