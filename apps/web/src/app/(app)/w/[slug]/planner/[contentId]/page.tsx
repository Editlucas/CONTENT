import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, History } from 'lucide-react';
import { z } from 'zod';
import { ROLE_LABELS, can } from '@content-os/permissions';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@content-os/ui';
import { ConfirmSubmit } from '@/components/forms/confirm-submit';
import { PageHeader } from '@/components/page-header';
import { getProfile } from '@/lib/auth';
import { LOCKED_STATUSES, REVIEWABLE_STATUSES, STATUS_META } from '@/lib/content';
import { isoToZonedLocal } from '@/lib/datetime';
import { formatDateTime, formatRelative } from '@/lib/format';
import { requireModule } from '@/lib/module-access';
import { createClient } from '@/lib/supabase/server';
import { deleteContent, setContentStatus, updateContent } from '../actions';
import { ContentForm } from '../content-form';
import { RequestApprovalForm } from './request-approval-form';

export const metadata: Metadata = { title: 'Conteúdo' };

const APPROVAL_LABEL = {
  pending: { label: 'Aguardando', tone: 'warning' },
  approved: { label: 'Aprovado', tone: 'info' },
  changes_requested: { label: 'Ajustes pedidos', tone: 'danger' },
  rejected: { label: 'Rejeitado', tone: 'danger' },
} as const;

export default async function ContentPage({ params }: PageProps<'/w/[slug]/planner/[contentId]'>) {
  const { slug, contentId } = await params;
  if (!z.uuid().safeParse(contentId).success) notFound();
  const { workspace, user } = await requireModule(slug, 'planner');
  const [profile, supabase] = await Promise.all([getProfile(), createClient()]);
  const tz = profile?.timezone ?? 'America/Sao_Paulo';

  const { data: content } = await supabase
    .from('contents')
    .select('*')
    .eq('id', contentId)
    .eq('workspace_id', workspace.workspaceId)
    .maybeSingle();
  if (!content) notFound();

  const [{ data: brands }, { data: versions }, { data: approvals }] = await Promise.all([
    supabase.from('brands').select('id, name').eq('workspace_id', workspace.workspaceId).order('name'),
    supabase.from('content_versions').select('version, title, created_by, created_at').eq('content_id', content.id)
      .order('version', { ascending: false }).limit(20),
    supabase.from('approvals').select('id, status, request_note, decision_comment, decided_by, decided_at, created_at, content_version')
      .eq('content_id', content.id).order('created_at', { ascending: false }).limit(20),
  ]);

  const peopleIds = Array.from(new Set([...(versions ?? []).map((v) => v.created_by), ...(approvals ?? []).map((a) => a.decided_by)].filter(Boolean))) as string[];
  const { data: people } = peopleIds.length
    ? await supabase.from('profiles').select('id, full_name, email').in('id', peopleIds)
    : { data: [] };
  const nameOf = (id: string | null) => {
    const p = (people ?? []).find((x) => x.id === id);
    return p?.full_name || p?.email || 'Alguém';
  };

  const isAuthor = content.author_id === user.id;
  const canEdit = (can(workspace.role, 'content.edit_any') || (can(workspace.role, 'content.edit_own') && isAuthor))
    && !LOCKED_STATUSES.includes(content.status);
  const canRequest = (can(workspace.role, 'content.edit_any') || (can(workspace.role, 'content.edit_own') && isAuthor))
    && REVIEWABLE_STATUSES.includes(content.status);
  const meta = STATUS_META[content.status];

  return (
    <>
      <PageHeader
        eyebrow={
          <Link href={`/w/${slug}/planner` as never} className="inline-flex items-center gap-1.5 hover:text-foreground">
            <ArrowLeft className="size-4" /> Content Planner
          </Link>
        }
        title={content.title}
        actions={<Badge tone={meta.tone} dot>{meta.label}</Badge>}
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card className="animate-rise">
          <CardContent className="p-6 md:p-8">
            {LOCKED_STATUSES.includes(content.status) ? (
              <p className="mb-5 rounded-xl bg-surface-sunken px-4 py-3 text-sm text-muted-foreground ring-1 ring-border">
                {content.status === 'in_review'
                  ? 'Em revisão: a edição fica bloqueada até a decisão de quem aprova.'
                  : 'Conteúdo agendado ou publicado não pode ser editado.'}
              </p>
            ) : null}
            <ContentForm
              workspaceSlug={slug}
              brands={brands ?? []}
              action={updateContent}
              submitLabel="Salvar alterações"
              readOnly={!canEdit}
              initial={{
                id: content.id,
                brandId: content.brand_id,
                title: content.title,
                body: content.body ?? '',
                format: content.format,
                platforms: content.platforms,
                plannedFor: content.planned_for ? isoToZonedLocal(content.planned_for, tz) : '',
              }}
            />
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6">
          {canRequest ? (
            <Card className="animate-rise [animation-delay:60ms]">
              <CardHeader>
                <div>
                  <CardTitle>Aprovação</CardTitle>
                  <CardDescription>Envie a versão atual (v{content.current_version}) para revisão.</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <RequestApprovalForm workspaceSlug={slug} contentId={content.id} />
              </CardContent>
            </Card>
          ) : null}

          <Card className="animate-rise [animation-delay:100ms]">
            <CardHeader>
              <div>
                <CardTitle>Histórico</CardTitle>
                <CardDescription>Versões e decisões de aprovação.</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <ol className="flex flex-col gap-3">
                {(approvals ?? []).map((a) => (
                  <li key={a.id} className="rounded-2xl bg-surface-sunken p-3 text-sm ring-1 ring-border">
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone={APPROVAL_LABEL[a.status].tone}>{APPROVAL_LABEL[a.status].label}</Badge>
                      <span className="text-xs text-subtle-foreground">v{a.content_version} · {formatRelative(a.decided_at ?? a.created_at)}</span>
                    </div>
                    {a.decision_comment ? <p className="mt-2 text-muted-foreground">“{a.decision_comment}” — {nameOf(a.decided_by)}</p> : null}
                    {a.request_note && !a.decision_comment ? <p className="mt-2 text-muted-foreground">{a.request_note}</p> : null}
                  </li>
                ))}
                {(versions ?? []).map((v) => (
                  <li key={v.version} className="flex items-center gap-3 text-sm">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-raised text-[10px] font-semibold ring-1 ring-border">
                      v{v.version}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-muted-foreground">{nameOf(v.created_by)}</span>
                    <span className="text-xs text-subtle-foreground" title={formatDateTime(v.created_at, tz)}>{formatRelative(v.created_at)}</span>
                  </li>
                ))}
                {!versions?.length && !approvals?.length ? (
                  <li className="flex items-center gap-2 text-sm text-subtle-foreground"><History className="size-4" /> Sem histórico.</li>
                ) : null}
              </ol>
            </CardContent>
          </Card>

          {canEdit ? (
            <Card className="animate-rise [animation-delay:140ms]">
              <CardContent className="flex flex-wrap gap-2 p-5">
                {content.status === 'idea' || content.status === 'draft' ? (
                  <form action={setContentStatus}>
                    <input type="hidden" name="slug_ws" value={slug} />
                    <input type="hidden" name="contentId" value={content.id} />
                    <input type="hidden" name="status" value={content.status === 'idea' ? 'draft' : 'idea'} />
                    <Button type="submit" size="sm" variant="secondary">
                      {content.status === 'idea' ? 'Mover para rascunho' : 'Voltar para ideia'}
                    </Button>
                  </form>
                ) : null}
                <form action={setContentStatus}>
                  <input type="hidden" name="slug_ws" value={slug} />
                  <input type="hidden" name="contentId" value={content.id} />
                  <input type="hidden" name="status" value="archived" />
                  <Button type="submit" size="sm" variant="ghost">Arquivar</Button>
                </form>
                {can(workspace.role, 'content.delete') ? (
                  <form action={deleteContent}>
                    <input type="hidden" name="slug_ws" value={slug} />
                    <input type="hidden" name="contentId" value={content.id} />
                    <ConfirmSubmit size="sm" variant="danger" message="Excluir este conteúdo e todo o seu histórico? Esta ação não pode ser desfeita.">Excluir</ConfirmSubmit>
                  </form>
                ) : null}
              </CardContent>
            </Card>
          ) : null}
          <p className="px-1 text-xs text-subtle-foreground">
            Seu papel: {ROLE_LABELS[workspace.role].label}
          </p>
        </div>
      </div>
    </>
  );
}
