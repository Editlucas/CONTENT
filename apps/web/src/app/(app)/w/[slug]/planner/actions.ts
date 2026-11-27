'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { toAppError } from '@content-os/database';
import { can } from '@content-os/permissions';
import { contentFormat, socialPlatform } from '@content-os/schemas';
import { actionContext } from '@/lib/action-context';
import { getProfile } from '@/lib/auth';
import { LOCKED_STATUSES } from '@/lib/content';
import { zonedLocalToIso } from '@/lib/datetime';
import { fromZodError, formValues, type FormState } from '@/lib/form-state';

const contentInput = z.object({
  brandId: z.uuid({ message: 'Selecione uma marca.' }),
  title: z.string().trim().min(1, 'Informe um título.').max(160),
  format: contentFormat,
  body: z.string().max(10_000, 'Máximo de 10.000 caracteres.').optional(),
  platforms: z.array(socialPlatform).max(5),
  plannedFor: z.string().nullable(),
});

async function parseContent(formData: FormData) {
  const values = formValues(formData, ['brandId', 'title', 'format', 'body', 'plannedFor']);
  const profile = await getProfile();
  const tz = profile?.timezone ?? 'America/Sao_Paulo';
  const plannedLocal = values.plannedFor?.trim();
  const plannedFor = plannedLocal ? zonedLocalToIso(plannedLocal, tz) : null;
  const parsed = contentInput.safeParse({
    brandId: values.brandId,
    title: values.title,
    format: values.format,
    body: values.body || undefined,
    platforms: formData.getAll('platforms').map(String),
    plannedFor,
  });
  if (plannedLocal && !plannedFor) {
    return { values, parsed: null, error: { status: 'error', values, fieldErrors: { plannedFor: ['Data inválida.'] } } as FormState };
  }
  return { values, parsed, error: null };
}

export async function createContent(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, workspace, user, slug } = await actionContext(formData.get('slug_ws'), 'content.create');
  const { values, parsed, error: inputError } = await parseContent(formData);
  if (inputError) return inputError;
  if (!parsed!.success) return fromZodError(parsed!.error, values);
  const input = parsed!.data;

  const { data, error } = await supabase
    .from('contents')
    .insert({
      workspace_id: workspace.workspaceId,
      brand_id: input.brandId,
      title: input.title,
      body: input.body ?? null,
      format: input.format,
      platforms: input.platforms,
      planned_for: input.plannedFor,
      author_id: user.id,
      status: formData.get('asIdea') === 'on' ? 'idea' : 'draft',
    })
    .select('id')
    .single();
  if (error || !data) return { status: 'error', message: toAppError(error).message, values };
  revalidatePath(`/w/${slug}`, 'layout');
  redirect(`/w/${slug}/planner/${data.id}`);
}

export async function updateContent(_prev: FormState, formData: FormData): Promise<FormState> {
  const ctx = await actionContext(formData.get('slug_ws'), 'content.edit_own');
  const contentId = z.uuid().parse(formData.get('contentId'));
  const { values, parsed, error: inputError } = await parseContent(formData);
  if (inputError) return inputError;
  if (!parsed!.success) return fromZodError(parsed!.error, values);
  const input = parsed!.data;

  const { data: current } = await ctx.supabase
    .from('contents')
    .select('status, author_id, title, body')
    .eq('id', contentId)
    .eq('workspace_id', ctx.workspace.workspaceId)
    .maybeSingle();
  if (!current) return { status: 'error', message: 'Conteúdo não encontrado.' };
  if (!can(ctx.workspace.role, 'content.edit_any') && current.author_id !== ctx.user.id) {
    return { status: 'error', message: 'Você só pode editar os próprios conteúdos.' };
  }
  if (LOCKED_STATUSES.includes(current.status)) {
    return { status: 'error', message: 'Este conteúdo não pode ser editado no status atual.' };
  }

  // Editar texto de um conteúdo aprovado exige nova aprovação.
  const textChanged = input.title !== current.title || (input.body ?? null) !== current.body;
  const nextStatus = current.status === 'approved' && textChanged ? 'draft' : current.status;

  const { error } = await ctx.supabase
    .from('contents')
    .update({
      brand_id: input.brandId,
      title: input.title,
      body: input.body ?? null,
      format: input.format,
      platforms: input.platforms,
      planned_for: input.plannedFor,
      status: nextStatus,
    })
    .eq('id', contentId)
    .eq('workspace_id', ctx.workspace.workspaceId);
  if (error) return { status: 'error', message: toAppError(error).message, values };
  revalidatePath(`/w/${ctx.slug}`, 'layout');
  return {
    status: 'success',
    message: nextStatus !== current.status ? 'Salvo. O texto mudou, então o conteúdo voltou para rascunho e precisa de nova aprovação.' : 'Alterações salvas.',
  };
}

export async function requestApproval(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, slug } = await actionContext(formData.get('slug_ws'), 'content.edit_own');
  const contentId = z.uuid().parse(formData.get('contentId'));
  const note = z.string().trim().max(2000).parse(String(formData.get('note') ?? ''));
  const { error } = await supabase.rpc('request_approval', { p_content_id: contentId, p_note: note || undefined });
  if (error) return { status: 'error', message: toAppError(error).message };
  revalidatePath(`/w/${slug}`, 'layout');
  return { status: 'success', message: 'Enviado para aprovação.' };
}

export async function setContentStatus(formData: FormData) {
  const { supabase, workspace, slug } = await actionContext(formData.get('slug_ws'), 'content.edit_own');
  const contentId = z.uuid().parse(formData.get('contentId'));
  const status = z.enum(['idea', 'draft', 'archived']).parse(formData.get('status'));
  await supabase.from('contents').update({ status }).eq('id', contentId).eq('workspace_id', workspace.workspaceId);
  revalidatePath(`/w/${slug}`, 'layout');
}

export async function deleteContent(formData: FormData) {
  const { supabase, workspace, slug } = await actionContext(formData.get('slug_ws'), 'content.delete');
  const contentId = z.uuid().parse(formData.get('contentId'));
  await supabase.from('contents').delete().eq('id', contentId).eq('workspace_id', workspace.workspaceId);
  revalidatePath(`/w/${slug}`, 'layout');
  redirect(`/w/${slug}/planner`);
}
