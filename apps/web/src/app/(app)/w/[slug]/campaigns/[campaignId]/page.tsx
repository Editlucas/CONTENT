import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, FileText, X } from 'lucide-react';
import { z } from 'zod';
import { can } from '@content-os/permissions';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, Select } from '@content-os/ui';
import { ConfirmSubmit } from '@/components/forms/confirm-submit';
import { PageHeader } from '@/components/page-header';
import { STATUS_META } from '@/lib/content';
import { requireModule } from '@/lib/module-access';
import { createClient } from '@/lib/supabase/server';
import { deleteCampaign, linkContent, unlinkContent, updateCampaign } from '../actions';
import { CampaignForm } from '../campaign-form';
import { CAMPAIGN_STATUS_META } from '../status';

export const metadata: Metadata = { title: 'Campanha' };

export default async function CampaignPage({ params }: PageProps<'/w/[slug]/campaigns/[campaignId]'>) {
  const { slug, campaignId } = await params;
  if (!z.uuid().safeParse(campaignId).success) notFound();
  const { workspace } = await requireModule(slug, 'campaigns');
  const canManage = can(workspace.role, 'campaigns.manage');
  const supabase = await createClient();

  const { data: campaign } = await supabase.from('campaigns').select('*')
    .eq('id', campaignId).eq('workspace_id', workspace.workspaceId).maybeSingle();
  if (!campaign) notFound();

  const [{ data: brands }, { data: links }] = await Promise.all([
    supabase.from('brands').select('id, name').eq('workspace_id', workspace.workspaceId).order('name'),
    supabase.from('campaign_contents').select('content_id').eq('campaign_id', campaign.id),
  ]);
  const linkedIds = (links ?? []).map((l) => l.content_id);
  const [{ data: linked }, { data: candidates }] = await Promise.all([
    linkedIds.length
      ? supabase.from('contents').select('id, title, status').in('id', linkedIds).order('planned_for', { nullsFirst: false })
      : Promise.resolve({ data: [] as { id: string; title: string; status: keyof typeof STATUS_META }[] }),
    supabase.from('contents').select('id, title').eq('workspace_id', workspace.workspaceId)
      .eq('brand_id', campaign.brand_id).neq('status', 'archived').order('updated_at', { ascending: false }).limit(100),
  ]);
  const available = (candidates ?? []).filter((c) => !linkedIds.includes(c.id));
  const meta = CAMPAIGN_STATUS_META[campaign.status];

  return (
    <>
      <PageHeader
        eyebrow={<Link href={`/w/${slug}/campaigns` as never} className="inline-flex items-center gap-1.5 hover:text-foreground"><ArrowLeft className="size-4" /> Campaign Manager</Link>}
        title={campaign.name}
        actions={
          <>
            <Badge tone={meta.tone} dot>{meta.label}</Badge>
            {canManage ? (
              <form action={deleteCampaign}>
                <input type="hidden" name="slug_ws" value={slug} />
                <input type="hidden" name="campaignId" value={campaign.id} />
                <ConfirmSubmit variant="ghost" size="sm" message="Excluir esta campanha? Os conteúdos vinculados não serão apagados.">Excluir</ConfirmSubmit>
              </form>
            ) : null}
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr]">
        <Card className="animate-rise self-start">
          <CardHeader><div><CardTitle>Detalhes</CardTitle></div></CardHeader>
          <CardContent>
            <CampaignForm
              workspaceSlug={slug}
              brands={brands ?? []}
              action={updateCampaign}
              submitLabel="Salvar"
              readOnly={!canManage}
              initial={{
                id: campaign.id, brandId: campaign.brand_id, name: campaign.name, objective: campaign.objective ?? '',
                status: campaign.status, startsOn: campaign.starts_on ?? '', endsOn: campaign.ends_on ?? '',
              }}
            />
          </CardContent>
        </Card>
        <Card className="animate-rise [animation-delay:80ms]">
          <CardHeader>
            <div>
              <CardTitle>Conteúdos da campanha</CardTitle>
              <CardDescription>{linked?.length ?? 0} vinculados</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {canManage && available.length ? (
              <form action={linkContent} className="flex gap-2">
                <input type="hidden" name="slug_ws" value={slug} />
                <input type="hidden" name="campaignId" value={campaign.id} />
                <Select name="contentId" aria-label="Conteúdo" className="flex-1">
                  {available.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                </Select>
                <Button type="submit" variant="secondary">Vincular</Button>
              </form>
            ) : null}
            {!linked?.length ? (
              <EmptyState icon={<FileText />} title="Nenhum conteúdo vinculado" description="Vincule conteúdos da mesma marca a esta campanha." className="py-8" />
            ) : (
              <ul className="flex flex-col gap-2">
                {linked.map((c) => (
                  <li key={c.id} className="flex items-center gap-3 rounded-2xl bg-surface-sunken p-3 ring-1 ring-border">
                    <Link href={`/w/${slug}/planner/${c.id}` as never} className="min-w-0 flex-1 truncate text-sm font-medium hover:text-accent">{c.title}</Link>
                    <Badge tone={STATUS_META[c.status].tone}>{STATUS_META[c.status].label}</Badge>
                    {canManage ? (
                      <form action={unlinkContent}>
                        <input type="hidden" name="slug_ws" value={slug} />
                        <input type="hidden" name="campaignId" value={campaign.id} />
                        <input type="hidden" name="contentId" value={c.id} />
                        <Button type="submit" size="icon-sm" variant="ghost" aria-label="Desvincular"><X /></Button>
                      </form>
                    ) : null}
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
