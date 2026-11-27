'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { toAppError } from '@content-os/database';
import { requireUser } from '@/lib/auth';
import type { FormState } from '@/lib/form-state';
import { createClient } from '@/lib/supabase/server';

const tokenSchema = z.string().regex(/^[0-9a-f]{64}$/, 'Convite inválido.');

export async function acceptInvitation(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = tokenSchema.safeParse(formData.get('token'));
  if (!parsed.success) return { status: 'error', message: 'Convite inválido.' };
  await requireUser(`/invite/${parsed.data}`);

  const supabase = await createClient();
  const { data: member, error } = await supabase.rpc('accept_invitation', { p_token: parsed.data });
  if (error || !member) return { status: 'error', message: toAppError(error).message };

  const { data: ws } = await supabase.from('workspaces').select('slug').eq('id', member.workspace_id).single();
  redirect(ws ? `/w/${ws.slug}` : '/');
}
