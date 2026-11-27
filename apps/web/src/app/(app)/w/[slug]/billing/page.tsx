import type { Metadata } from 'next';
import { Check } from 'lucide-react';
import { Alert, Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, cn } from '@content-os/ui';
import { PageHeader } from '@/components/page-header';
import { formatBytes } from '@/lib/media';
import { requireModule } from '@/lib/module-access';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Plano e cobrança' };

type Limits = Partial<Record<'members' | 'brands' | 'social_accounts' | 'ai_generations_per_month' | 'storage_mb', number>>;

const SUB_STATUS: Record<string, string> = {
  trialing: 'Em teste', active: 'Ativo', past_due: 'Pagamento pendente', canceled: 'Cancelado', incomplete: 'Incompleto',
};

function Meter({ label, used, limit, format = (n: number) => n.toLocaleString('pt-BR') }: {
  label: string; used: number; limit: number | undefined; format?: (n: number) => string;
}) {
  const pct = limit ? Math.min(100, (used / limit) * 100) : 0;
  return (
    <div className="rounded-2xl bg-surface-sunken p-4 ring-1 ring-border">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <span className="text-xs text-subtle-foreground tabular-nums">{limit ? `de ${format(limit)}` : 'ilimitado'}</span>
      </div>
      <p className="mt-2 font-display text-2xl font-semibold tabular-nums">{format(used)}</p>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-raised">
        <div className={cn('h-full rounded-full transition-all duration-700', pct >= 90 ? 'bg-danger' : pct >= 70 ? 'bg-warning' : 'bg-accent')} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default async function BillingPage({ params }: PageProps<'/w/[slug]/billing'>) {
  const { slug } = await params;
  const { workspace } = await requireModule(slug, 'billing');
  const supabase = await createClient();

  const [{ data: sub }, { data: plans }, { data: usageRows }] = await Promise.all([
    supabase.from('subscriptions').select('plan_id, status, current_period_end').eq('workspace_id', workspace.workspaceId).maybeSingle(),
    supabase.from('plans').select('id, name, description, price_cents, currency, billing_interval, limits').order('sort_order'),
    supabase.rpc('workspace_usage', { p_workspace_id: workspace.workspaceId }),
  ]);
  const usage = usageRows?.[0];
  const current = (plans ?? []).find((p) => p.id === sub?.plan_id);
  const limits = (current?.limits ?? {}) as Limits;
  const n = (v: unknown) => Number(v ?? 0);

  return (
    <>
      <PageHeader title="Plano e cobrança" description="Plano atual, limites e consumo deste workspace." />

      <Card className="mb-6 animate-rise">
        <CardContent className="flex flex-col gap-6 p-6 md:p-8">
          <div className="flex flex-wrap items-center gap-3">
            <p className="font-display text-2xl font-semibold">Plano {current?.name ?? '—'}</p>
            {sub ? <Badge tone="accent" dot>{SUB_STATUS[sub.status] ?? sub.status}</Badge> : null}
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Meter label="Membros (+ convites)" used={n(usage?.members) + n(usage?.pending_invitations)} limit={limits.members} />
            <Meter label="Marcas ativas" used={n(usage?.brands)} limit={limits.brands} />
            <Meter label="Contas sociais" used={n(usage?.social_accounts)} limit={limits.social_accounts} />
            <Meter label="Gerações de IA no mês" used={n(usage?.ai_generations_month)} limit={limits.ai_generations_per_month} />
            <Meter label="Armazenamento" used={n(usage?.storage_bytes)} limit={limits.storage_mb ? limits.storage_mb * 1024 * 1024 : undefined} format={formatBytes} />
          </div>
        </CardContent>
      </Card>

      <Alert tone="info" className="mb-6">
        Os pagamentos online ainda não estão ativos. A mudança de plano será liberada quando o provedor de cobrança for configurado.
      </Alert>

      <div className="grid gap-4 md:grid-cols-3">
        {(plans ?? []).map((p, i) => {
          const l = p.limits as Limits;
          const isCurrent = p.id === sub?.plan_id;
          return (
            <Card key={p.id} className={cn('animate-rise', isCurrent && 'ring-2 ring-accent/60')} style={{ animationDelay: `${i * 60}ms` }}>
              <CardHeader>
                <div>
                  <CardTitle className="font-display text-lg">{p.name}</CardTitle>
                  <CardDescription>{p.description}</CardDescription>
                </div>
                {isCurrent ? <Badge tone="accent">Atual</Badge> : null}
              </CardHeader>
              <CardContent>
                <p className="font-display text-2xl font-semibold">
                  {p.price_cents === null
                    ? <span className="text-base text-muted-foreground">Preço a definir</span>
                    : new Intl.NumberFormat('pt-BR', { style: 'currency', currency: p.currency }).format(p.price_cents / 100)}
                </p>
                <ul className="mt-5 flex flex-col gap-2 text-sm text-muted-foreground">
                  {[
                    `${l.members ?? '∞'} membros`,
                    `${l.brands ?? '∞'} marcas`,
                    `${l.social_accounts ?? '∞'} contas sociais`,
                    `${l.ai_generations_per_month?.toLocaleString('pt-BR') ?? '∞'} gerações de IA/mês`,
                    `${l.storage_mb ? formatBytes(l.storage_mb * 1024 * 1024) : '∞'} de armazenamento`,
                  ].map((f) => (
                    <li key={f} className="flex items-center gap-2"><Check className="size-4 text-accent" /> {f}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </>
  );
}
