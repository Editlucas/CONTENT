'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { toAppError } from '@content-os/database';
import { actionContext } from '@/lib/action-context';
import { requireWorkspace } from '@/lib/auth';
import { fromZodError, formValues, type FormState } from '@/lib/form-state';
import { createClient } from '@/lib/supabase/server';

const TIMEZONES = new Set(Intl.supportedValuesOf('timeZone'));

const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Informe seu nome.').max(80),
  timezone: z.string().refine((tz) => TIMEZONES.has(tz), 'Fuso horário inválido.'),
});

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const slug = z.string().min(1).max(64).parse(formData.get('slug_ws'));
  const { user } = await requireWorkspace(slug);
  const values = formValues(formData, ['fullName', 'timezone']);
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return fromZodError(parsed.error, values);
  const supabase = await createClient();
  const { error } = await supabase
    .from('profiles')
    .update({ full_name: parsed.data.fullName, timezone: parsed.data.timezone })
    .eq('id', user.id);
  if (error) return { status: 'error', message: toAppError(error).message, values };
  revalidatePath(`/w/${slug}`, 'layout');
  return { status: 'success', message: 'Perfil atualizado.' };
}

export async function updateWorkspace(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, workspace, slug } = await actionContext(formData.get('slug_ws'), 'workspace.update');
  const values = formValues(formData, ['name']);
  const parsed = z.object({ name: z.string().trim().min(2, 'Informe o nome.').max(60) }).safeParse(values);
  if (!parsed.success) return fromZodError(parsed.error, values);
  const { error } = await supabase.from('workspaces').update({ name: parsed.data.name }).eq('id', workspace.workspaceId);
  if (error) return { status: 'error', message: toAppError(error).message, values };
  revalidatePath(`/w/${slug}`, 'layout');
  return { status: 'success', message: 'Workspace atualizado.' };
}

export async function deleteWorkspace(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, workspace } = await actionContext(formData.get('slug_ws'), 'workspace.delete');
  if (String(formData.get('confirm') ?? '').trim() !== workspace.name) {
    return { status: 'error', message: 'Digite o nome exato do workspace para confirmar.' };
  }
  const { error } = await supabase.from('workspaces').delete().eq('id', workspace.workspaceId);
  if (error) return { status: 'error', message: toAppError(error).message };
  revalidatePath('/', 'layout');
  redirect('/');
}
