'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { AIError, isTaskId, runTask, type TaskId, type TaskOutput } from '@content-os/ai-engine';
import { toAppError } from '@content-os/database';
import { SOCIAL_PLATFORMS } from '@content-os/types';
import { actionContext } from '@/lib/action-context';
import { getAIProvider } from '@/lib/ai.server';
import { getAdminClient } from '@/lib/supabase/admin';

export type StudioState =
  | { status: 'idle' }
  | { status: 'error'; message: string }
  | { status: 'success'; task: TaskId; output: TaskOutput<TaskId>; brandId: string; remaining: number | null };

const num = (v: FormDataEntryValue | null) => (v === null || v === '' ? undefined : Number(v));
const str = (v: FormDataEntryValue | null) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
const platformOf = (v: FormDataEntryValue | null) =>
  SOCIAL_PLATFORMS.includes(v as (typeof SOCIAL_PLATFORMS)[number]) ? (v as (typeof SOCIAL_PLATFORMS)[number]) : undefined;

function taskInput(task: TaskId, fd: FormData): Record<string, unknown> {
  switch (task) {
    case 'caption':
      return { brief: str(fd.get('brief')), platform: platformOf(fd.get('platform')), objective: str(fd.get('objective')), variations: num(fd.get('variations')) };
    case 'ideas':
      return { theme: str(fd.get('theme')), count: num(fd.get('count')), platform: platformOf(fd.get('platform')) };
    case 'script':
      return { topic: str(fd.get('topic')), durationSeconds: num(fd.get('durationSeconds')), platform: platformOf(fd.get('platform')) };
    case 'campaign':
      return { goal: str(fd.get('goal')), period: str(fd.get('period')) };
  }
}

export async function generate(_prev: StudioState, formData: FormData): Promise<StudioState> {
  const { supabase, workspace, user } = await actionContext(formData.get('slug_ws'), 'ai.use');
  const task = formData.get('task');
  if (!isTaskId(task)) return { status: 'error', message: 'Tarefa inválida.' };
  const brandId = z.uuid().safeParse(formData.get('brandId'));
  if (!brandId.success) return { status: 'error', message: 'Selecione uma marca.' };

  const provider = getAIProvider();
  if (!provider) return { status: 'error', message: 'Nenhum provedor de IA configurado.' };

  // Limite do plano (validado no banco).
  const { data: remaining, error: quotaError } = await supabase.rpc('ai_quota_remaining', { p_workspace_id: workspace.workspaceId });
  if (quotaError) return { status: 'error', message: toAppError(quotaError).message };
  if (remaining !== null && remaining <= 0) {
    return { status: 'error', message: 'O limite mensal de gerações de IA do plano foi atingido.' };
  }

  // Contexto da marca (RLS garante que pertence ao workspace).
  const [{ data: brand }, { data: guide }] = await Promise.all([
    supabase.from('brands').select('id, name, description').eq('id', brandId.data).eq('workspace_id', workspace.workspaceId).maybeSingle(),
    supabase.from('brand_guidelines').select('*').eq('brand_id', brandId.data).maybeSingle(),
  ]);
  if (!brand) return { status: 'error', message: 'Marca não encontrada.' };

  const input = taskInput(task, formData);
  const admin = getAdminClient();
  try {
    const result = await runTask(provider, task, input, {
      name: brand.name,
      description: brand.description,
      voiceTone: guide?.voice_tone,
      audience: guide?.audience,
      pillars: guide?.pillars,
      doList: guide?.do_list,
      dontList: guide?.dont_list,
      hashtags: guide?.hashtags,
    }, { signal: AbortSignal.timeout(90_000) });

    // Histórico + consumo (o trigger agrega em ai_usage). Feito com a chave
    // secreta porque usuários não podem gravar consumo diretamente.
    await admin.from('ai_generations').insert({
      workspace_id: workspace.workspaceId,
      brand_id: brand.id,
      task,
      provider: result.provider,
      model: result.model,
      input: result.input as never,
      output: result.output as never,
      status: 'succeeded',
      input_tokens: result.inputTokens,
      output_tokens: result.outputTokens,
      latency_ms: result.latencyMs,
      created_by: user.id,
    });
    revalidatePath(`/w/${workspace.slug}/ai-studio`);
    return { status: 'success', task, output: result.output, brandId: brand.id, remaining: remaining === null ? null : remaining - 1 };
  } catch (e) {
    const err = e instanceof AIError ? e : new AIError('unavailable');
    if (err.code !== 'invalid_input') {
      await admin.from('ai_generations').insert({
        workspace_id: workspace.workspaceId,
        brand_id: brand.id,
        task,
        provider: provider.id,
        model: provider.model,
        input: input as never,
        output: null,
        status: 'failed',
        error_code: err.code,
        created_by: user.id,
      });
    }
    if (err.code === 'invalid_input') return { status: 'error', message: 'Preencha os campos obrigatórios.' };
    console.error('[ai-studio]', err.code, err.detail);
    return { status: 'error', message: err.message };
  }
}

const saveSchema = z.object({
  brandId: z.uuid(),
  title: z.string().trim().min(1).max(160),
  body: z.string().max(10_000),
});

/** Salva um resultado como ideia no Content Planner. */
export async function saveAsIdea(slug: string, data: z.infer<typeof saveSchema>): Promise<{ ok: boolean; message: string }> {
  const { supabase, workspace, user } = await actionContext(slug, 'content.create');
  const parsed = saveSchema.safeParse(data);
  if (!parsed.success) return { ok: false, message: 'Dados inválidos.' };
  const { error } = await supabase.from('contents').insert({
    workspace_id: workspace.workspaceId,
    brand_id: parsed.data.brandId,
    title: parsed.data.title,
    body: parsed.data.body || null,
    status: 'idea',
    author_id: user.id,
  });
  if (error) return { ok: false, message: toAppError(error).message };
  revalidatePath(`/w/${slug}`, 'layout');
  return { ok: true, message: 'Salvo como ideia no Content Planner.' };
}
