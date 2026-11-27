'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { toAppError } from '@content-os/database';
import { actionContext } from '@/lib/action-context';
import { getActiveBrandId } from '@/lib/brand';
import { ACCEPTED_MIME, MAX_FILE_BYTES, extensionFor, formatBytes } from '@/lib/media';

type Result<T> = { ok: true; data: T } | { ok: false; message: string };

const fileInput = z.object({
  slug: z.string(),
  name: z.string().min(1).max(255),
  size: z.number().int().positive(),
  mime: z.string().max(127),
});

/** Passo 1: valida e reserva um caminho seguro (gerado pelo servidor). */
export async function prepareUpload(input: z.infer<typeof fileInput>): Promise<Result<{ path: string }>> {
  const parsed = fileInput.safeParse(input);
  if (!parsed.success) return { ok: false, message: 'Arquivo inválido.' };
  const { supabase, workspace } = await actionContext(parsed.data.slug, 'media.upload');
  const { name, size, mime } = parsed.data;

  if (!ACCEPTED_MIME[mime]) return { ok: false, message: `${name}: tipo de arquivo não suportado.` };
  if (size > MAX_FILE_BYTES) return { ok: false, message: `${name}: o limite é ${formatBytes(MAX_FILE_BYTES)} por arquivo.` };

  // Checagem antecipada da cota (o banco revalida no registro).
  const { data: sub } = await supabase.from('subscriptions').select('plans(limits)').eq('workspace_id', workspace.workspaceId).maybeSingle();
  const limitMb = Number((sub as unknown as { plans: { limits: Record<string, number> } | null })?.plans?.limits?.storage_mb ?? NaN);
  if (Number.isFinite(limitMb)) {
    const { data: rows } = await supabase.from('media_assets').select('size_bytes').eq('workspace_id', workspace.workspaceId);
    const used = (rows ?? []).reduce((sum, r) => sum + Number(r.size_bytes), 0);
    if (used + size > limitMb * 1024 * 1024) {
      return { ok: false, message: `Armazenamento do plano esgotado (${formatBytes(used)} de ${formatBytes(limitMb * 1024 * 1024)}).` };
    }
  }
  return { ok: true, data: { path: `${workspace.workspaceId}/${crypto.randomUUID()}.${extensionFor(mime)}` } };
}

const completeInput = z.object({
  slug: z.string(),
  path: z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.[a-z0-9]{2,5}$/),
  name: z.string().min(1).max(255),
  size: z.number().int().positive(),
  mime: z.string().max(127),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  durationMs: z.number().int().nonnegative().nullable(),
});

/** Passo 3: confirma que o arquivo existe no Storage e registra os metadados. */
export async function completeUpload(input: z.infer<typeof completeInput>): Promise<Result<{ id: string }>> {
  const parsed = completeInput.safeParse(input);
  if (!parsed.success) return { ok: false, message: 'Dados do upload inválidos.' };
  const { supabase, workspace, user, slug } = await actionContext(parsed.data.slug, 'media.upload');
  const d = parsed.data;
  const kind = ACCEPTED_MIME[d.mime];
  if (!kind || !d.path.startsWith(`${workspace.workspaceId}/`)) return { ok: false, message: 'Upload inválido.' };

  const [folder, file] = d.path.split('/') as [string, string];
  const { data: listed } = await supabase.storage.from('media').list(folder, { search: file, limit: 1 });
  if (!listed?.some((o) => o.name === file)) return { ok: false, message: 'O arquivo não chegou ao armazenamento. Tente novamente.' };

  const brandId = await getActiveBrandId(workspace.workspaceId);
  const { data, error } = await supabase
    .from('media_assets')
    .insert({
      workspace_id: workspace.workspaceId,
      brand_id: brandId,
      storage_path: d.path,
      kind,
      mime_type: d.mime,
      size_bytes: d.size,
      width: d.width,
      height: d.height,
      duration_ms: d.durationMs,
      alt_text: d.name.replace(/\.[^.]+$/, '').slice(0, 500),
      uploaded_by: user.id,
    })
    .select('id')
    .single();
  if (error || !data) {
    // Evita arquivo órfão quando o registro é recusado (ex.: cota).
    await supabase.storage.from('media').remove([d.path]);
    return { ok: false, message: toAppError(error).message };
  }
  revalidatePath(`/w/${slug}/media`);
  return { ok: true, data: { id: data.id } };
}

export async function updateMedia(formData: FormData) {
  const { supabase, workspace, slug } = await actionContext(formData.get('slug_ws'), 'media.upload');
  const id = z.uuid().parse(formData.get('mediaId'));
  const alt = z.string().trim().max(500).parse(String(formData.get('altText') ?? ''));
  await supabase.from('media_assets').update({ alt_text: alt || null }).eq('id', id).eq('workspace_id', workspace.workspaceId);
  revalidatePath(`/w/${slug}/media`);
}

export async function deleteMedia(formData: FormData) {
  const { supabase, workspace, slug } = await actionContext(formData.get('slug_ws'), 'media.delete');
  const id = z.uuid().parse(formData.get('mediaId'));
  const { data: asset } = await supabase.from('media_assets').select('storage_path')
    .eq('id', id).eq('workspace_id', workspace.workspaceId).maybeSingle();
  if (!asset) return;
  // Remove o registro primeiro (falha se a mídia estiver em uso por um conteúdo).
  const { error } = await supabase.from('media_assets').delete().eq('id', id).eq('workspace_id', workspace.workspaceId);
  if (!error) await supabase.storage.from('media').remove([asset.storage_path]);
  revalidatePath(`/w/${slug}/media`);
}
