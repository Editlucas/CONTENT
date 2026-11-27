import type { Metadata } from 'next';
import Link from 'next/link';
import { KeyRound, Palette } from 'lucide-react';
import { can } from '@content-os/permissions';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState } from '@content-os/ui';
import { PageHeader } from '@/components/page-header';
import { getAIProvider, getAIProviderStatuses } from '@/lib/ai.server';
import { getActiveBrandId } from '@/lib/brand';
import { formatRelative } from '@/lib/format';
import { requireModule } from '@/lib/module-access';
import { navItem } from '@/lib/navigation';
import { createClient } from '@/lib/supabase/server';
import { Studio } from './studio';

export const metadata: Metadata = { title: 'AI Studio' };

const TASK_LABEL: Record<string, string> = { caption: 'Legendas', ideas: 'Ideias', script: 'Roteiro', campaign: 'Campanha' };

export default async function AIStudioPage({ params }: PageProps<'/w/[slug]/ai-studio'>) {
  const { slug } = await params;
  const { workspace } = await requireModule(slug, 'ai');
  const [supabase, activeBrandId] = await Promise.all([createClient(), getActiveBrandId(workspace.workspaceId)]);
  const provider = getAIProvider();
  const item = navItem('ai');

  if (!provider) {
    const statuses = getAIProviderStatuses();
    return (
      <>
        <PageHeader title={item.label} description={item.description} />
        <Card className="animate-rise">
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2"><KeyRound className="size-4 text-accent" /> IA ainda não configurada</CardTitle>
              <CardDescription>
                Nenhuma resposta é simulada: o AI Studio só funciona com um provedor real. Há opções gratuitas.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <ul className="grid gap-3 md:grid-cols-3">
              {statuses.map((s) => (
                <li key={s.id} className="rounded-2xl bg-surface-sunken p-4 ring-1 ring-border">
                  <p className="text-sm font-semibold">{s.label}</p>
                  <div className="mt-2 flex gap-1.5">
                    <Badge tone={s.free ? 'success' : 'neutral'}>{s.free ? 'Plano gratuito' : 'Pago por uso'}</Badge>
                    <Badge tone={s.configured ? 'accent' : 'neutral'}>{s.configured ? 'Configurado' : 'Não configurado'}</Badge>
                  </div>
                </li>
              ))}
            </ul>
            <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm text-muted-foreground">
              <li>Crie uma chave gratuita do Google Gemini no Google AI Studio.</li>
              <li>Salve-a como variável de ambiente <code className="text-foreground">GEMINI_API_KEY</code> no servidor (no GitHub Codespaces: segredo do Codespaces).</li>
              <li>Reinicie o app. As chaves nunca são enviadas ao navegador.</li>
            </ol>
          </CardContent>
        </Card>
      </>
    );
  }

  const [{ data: brands }, { data: history }] = await Promise.all([
    supabase.from('brands').select('id, name').eq('workspace_id', workspace.workspaceId).is('archived_at', null).order('name'),
    supabase.from('ai_generations').select('id, task, status, model, created_at, error_code')
      .eq('workspace_id', workspace.workspaceId).order('created_at', { ascending: false }).limit(8),
  ]);

  if (!brands?.length) {
    return (
      <>
        <PageHeader title={item.label} description={item.description} />
        <Card>
          <EmptyState icon={<Palette />} title="Cadastre uma marca primeiro"
            description="A IA usa o tom de voz e as diretrizes da marca para gerar conteúdo consistente."
            action={<Button asChild variant="light"><Link href={`/w/${slug}/brands` as never}>Ir para o Brand Center</Link></Button>} />
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader title={item.label} description="Gere legendas, ideias, roteiros e campanhas com o contexto da sua marca."
        actions={<Badge tone="success" dot>{provider.label}</Badge>} />
      <Studio
        slug={slug}
        brands={brands}
        defaultBrandId={brands.find((b) => b.id === activeBrandId)?.id ?? brands[0]!.id}
        canCreate={can(workspace.role, 'content.create')}
        providerLabel={`${provider.label} (${provider.model})`}
      />
      {history?.length ? (
        <Card className="mt-8 animate-rise">
          <CardHeader><div><CardTitle>Histórico recente</CardTitle><CardDescription>Gerações registradas neste workspace.</CardDescription></div></CardHeader>
          <CardContent>
            <ul className="flex flex-col divide-y divide-border/50">
              {history.map((h) => (
                <li key={h.id} className="flex items-center gap-3 py-2.5 text-sm first:pt-0 last:pb-0">
                  <Badge tone={h.status === 'succeeded' ? 'success' : 'danger'}>{h.status === 'succeeded' ? 'OK' : 'Falhou'}</Badge>
                  <span className="flex-1">{TASK_LABEL[h.task] ?? h.task}</span>
                  <span className="hidden text-xs text-subtle-foreground sm:inline">{h.model}</span>
                  <span className="text-xs text-subtle-foreground">{formatRelative(h.created_at)}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}
    </>
  );
}
