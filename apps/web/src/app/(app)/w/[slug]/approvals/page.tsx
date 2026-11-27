import type { Metadata } from 'next';
import Link from 'next/link';
import { CircleCheckBig } from 'lucide-react';
import { can } from '@content-os/permissions';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState } from '@content-os/ui';
import { PageHeader } from '@/components/page-header';
import { FORMAT_LABELS } from '@/lib/content';
import { PLATFORM_LABELS, formatRelative } from '@/lib/format';
import { requireModule } from '@/lib/module-access';
import { navItem } from '@/lib/navigation';
import { createClient } from '@/lib/supabase/server';
import { DecisionForm } from './decision-form';

export const metadata: Metadata = { title: 'Approval Center' };

type ContentJoin = {
  contents: { id: string; title: string; body: string | null; format: keyof typeof FORMAT_LABELS; platforms: (keyof typeof PLATFORM_LABELS)[]; brand_id: string } | null;
};

export default async function ApprovalsPage({ params }: PageProps<'/w/[slug]/approvals'>) {
  const { slug } = await params;
  const { workspace } = await requireModule(slug, 'approvals');
  const canDecide = can(workspace.role, 'content.approve');
  const supabase = await createClient();

  const [{ data: pending }, { data: recent }, { data: brands }] = await Promise.all([
    supabase.from('approvals')
      .select('id, content_version, request_note, requested_by, created_at, contents(id, title, body, format, platforms, brand_id)')
      .eq('workspace_id', workspace.workspaceId).eq('status', 'pending').order('created_at'),
    supabase.from('approvals')
      .select('id, status, decision_comment, decided_by, decided_at, contents(id, title)')
      .eq('workspace_id', workspace.workspaceId).neq('status', 'pending')
      .order('decided_at', { ascending: false }).limit(10),
    supabase.from('brands').select('id, name, primary_color').eq('workspace_id', workspace.workspaceId),
  ]);
  const brandById = new Map((brands ?? []).map((b) => [b.id, b]));
  const ids = Array.from(new Set([...(pending ?? []).map((p) => p.requested_by), ...(recent ?? []).map((r) => r.decided_by)].filter(Boolean))) as string[];
  const { data: people } = ids.length ? await supabase.from('profiles').select('id, full_name, email').in('id', ids) : { data: [] };
  const nameOf = (id: string | null) => {
    const p = (people ?? []).find((x) => x.id === id);
    return p?.full_name || p?.email || 'Alguém';
  };
  const item = navItem('approvals');

  return (
    <>
      <PageHeader title={item.label} description="Revise os conteúdos enviados pela equipe. Pedidos de ajuste exigem justificativa." />
      {!pending?.length ? (
        <Card className="animate-rise">
          <EmptyState icon={<CircleCheckBig />} title="Tudo revisado" description="Nenhum conteúdo aguardando aprovação no momento." />
        </Card>
      ) : (
        <ul className="flex flex-col gap-4">
          {pending.map((a, i) => {
            const c = (a as unknown as ContentJoin).contents;
            if (!c) return null;
            const brand = brandById.get(c.brand_id);
            return (
              <li key={a.id} className="animate-rise" style={{ animationDelay: `${i * 50}ms` }}>
                <Card>
                  <CardContent className="grid gap-6 p-6 md:grid-cols-[1fr_280px]">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span className="size-2.5 rounded-full" style={{ background: brand?.primary_color ?? 'var(--border-strong)' }} />
                        {brand?.name} · {FORMAT_LABELS[c.format]} · v{a.content_version}
                        {c.platforms.map((p) => <Badge key={p}>{PLATFORM_LABELS[p].short}</Badge>)}
                      </div>
                      <Link href={`/w/${slug}/planner/${c.id}` as never} className="mt-2 block font-display text-lg font-semibold hover:text-accent">
                        {c.title}
                      </Link>
                      <p className="mt-3 line-clamp-6 text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
                        {c.body || 'Sem texto.'}
                      </p>
                    </div>
                    <div className="flex flex-col gap-4 rounded-2xl bg-surface-sunken p-4 ring-1 ring-border">
                      <p className="text-xs text-muted-foreground">
                        Enviado por <span className="text-foreground">{nameOf(a.requested_by)}</span> {formatRelative(a.created_at)}
                      </p>
                      {a.request_note ? <p className="text-sm">“{a.request_note}”</p> : null}
                      {canDecide ? (
                        <DecisionForm workspaceSlug={slug} approvalId={a.id} />
                      ) : (
                        <p className="text-xs text-subtle-foreground">Seu papel não decide aprovações.</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      {recent?.length ? (
        <Card className="mt-8 animate-rise">
          <CardHeader>
            <div>
              <CardTitle>Decisões recentes</CardTitle>
              <CardDescription>Últimas 10 aprovações e pedidos de ajuste.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col divide-y divide-border/50">
              {recent.map((r) => {
                const c = (r as unknown as { contents: { id: string; title: string } | null }).contents;
                return (
                  <li key={r.id} className="flex items-center gap-3 py-3 text-sm first:pt-0 last:pb-0">
                    <Badge tone={r.status === 'approved' ? 'info' : 'danger'}>{r.status === 'approved' ? 'Aprovado' : 'Ajustes'}</Badge>
                    <span className="min-w-0 flex-1 truncate">{c?.title}</span>
                    <span className="hidden text-xs text-muted-foreground sm:inline">{nameOf(r.decided_by)}</span>
                    <span className="text-xs text-subtle-foreground">{r.decided_at ? formatRelative(r.decided_at) : ''}</span>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      ) : null}
    </>
  );
}
