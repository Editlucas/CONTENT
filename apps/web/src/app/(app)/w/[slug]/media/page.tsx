import type { Metadata } from 'next';
import Link from 'next/link';
import { FileText, Film, Images, Music } from 'lucide-react';
import { can } from '@content-os/permissions';
import { MEDIA_KINDS, type MediaKind } from '@content-os/types';
import { Badge, Card, CardContent, EmptyState } from '@content-os/ui';
import { ConfirmSubmit } from '@/components/forms/confirm-submit';
import { PageHeader } from '@/components/page-header';
import { getActiveBrandId } from '@/lib/brand';
import { formatRelative } from '@/lib/format';
import { formatBytes } from '@/lib/media';
import { requireModule } from '@/lib/module-access';
import { navItem } from '@/lib/navigation';
import { createClient } from '@/lib/supabase/server';
import { deleteMedia } from './actions';
import { Uploader } from './uploader';

export const metadata: Metadata = { title: 'Media Library' };

const KIND_META: Record<MediaKind, { label: string; icon: typeof Images }> = {
  image: { label: 'Imagens', icon: Images },
  video: { label: 'Vídeos', icon: Film },
  audio: { label: 'Áudios', icon: Music },
  document: { label: 'Documentos', icon: FileText },
};

export default async function MediaPage({ params, searchParams }: PageProps<'/w/[slug]/media'>) {
  const { slug } = await params;
  const sp = await searchParams;
  const kind = MEDIA_KINDS.includes(sp.kind as MediaKind) ? (sp.kind as MediaKind) : null;
  const { workspace } = await requireModule(slug, 'media');
  const [supabase, activeBrandId] = await Promise.all([createClient(), getActiveBrandId(workspace.workspaceId)]);

  let q = supabase.from('media_assets')
    .select('id, storage_path, kind, mime_type, size_bytes, width, height, duration_ms, alt_text, created_at')
    .eq('workspace_id', workspace.workspaceId).order('created_at', { ascending: false }).limit(120);
  if (kind) q = q.eq('kind', kind);
  if (activeBrandId) q = q.eq('brand_id', activeBrandId);
  const { data: assets } = await q;

  // Bucket privado: URLs assinadas e temporárias (1 h) apenas para quem tem acesso.
  const paths = (assets ?? []).filter((a) => a.kind === 'image' || a.kind === 'video').map((a) => a.storage_path);
  const { data: signed } = paths.length ? await supabase.storage.from('media').createSignedUrls(paths, 3600) : { data: [] };
  const urlByPath = new Map((signed ?? []).filter((s) => s.signedUrl).map((s) => [s.path, s.signedUrl]));

  const canUpload = can(workspace.role, 'media.upload');
  const canDelete = can(workspace.role, 'media.delete');
  const item = navItem('media');
  const base = `/w/${slug}/media`;

  return (
    <>
      <PageHeader title={item.label} description={activeBrandId ? 'Mídias da marca ativa. Novos envios são associados a ela.' : item.description} />
      {canUpload ? <div className="mb-6 animate-rise"><Uploader workspaceSlug={slug} /></div> : null}

      <div className="mb-5 flex flex-wrap gap-1.5">
        <Link href={base as never}><Badge tone={!kind ? 'inverse' : 'neutral'}>Todos</Badge></Link>
        {MEDIA_KINDS.map((k) => (
          <Link key={k} href={`${base}?kind=${k}` as never}><Badge tone={kind === k ? 'inverse' : 'neutral'}>{KIND_META[k].label}</Badge></Link>
        ))}
      </div>

      {!assets?.length ? (
        <Card><EmptyState icon={<Images />} title="Biblioteca vazia" description="Envie imagens e vídeos para usar nos conteúdos." /></Card>
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {assets.map((a) => {
            const url = urlByPath.get(a.storage_path);
            const Icon = KIND_META[a.kind].icon;
            return (
              <li key={a.id} className="group animate-rise">
                <Card className="overflow-hidden">
                  <div className="relative aspect-square bg-surface-sunken">
                    {url && a.kind === 'image' ? (
                      // eslint-disable-next-line @next/next/no-img-element -- URL assinada e temporária do Storage
                      <img src={url} alt={a.alt_text ?? ''} loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    ) : url && a.kind === 'video' ? (
                      <video src={url} muted playsInline preload="metadata" className="size-full object-cover" />
                    ) : (
                      <div className="grid size-full place-items-center"><Icon className="size-8 text-subtle-foreground" /></div>
                    )}
                    {canDelete ? (
                      <form action={deleteMedia} className="absolute top-2 right-2 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                        <input type="hidden" name="slug_ws" value={slug} />
                        <input type="hidden" name="mediaId" value={a.id} />
                        <ConfirmSubmit size="sm" variant="danger" message="Excluir este arquivo? Ele não pode estar em uso por conteúdos.">Excluir</ConfirmSubmit>
                      </form>
                    ) : null}
                  </div>
                  <CardContent className="p-3">
                    <p className="truncate text-xs font-medium" title={a.alt_text ?? ''}>{a.alt_text || 'Sem descrição'}</p>
                    <p className="mt-0.5 text-[11px] text-subtle-foreground">
                      {formatBytes(Number(a.size_bytes))}
                      {a.width && a.height ? ` · ${a.width}×${a.height}` : ''}
                      {a.duration_ms ? ` · ${Math.round(a.duration_ms / 1000)}s` : ''} · {formatRelative(a.created_at)}
                    </p>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
