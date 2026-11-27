'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { toAppError } from '@content-os/database';
import { actionContext } from '@/lib/action-context';
import type { FormState } from '@/lib/form-state';

const decisionSchema = z.object({
  approvalId: z.uuid(),
  decision: z.enum(['approved', 'changes_requested', 'rejected']),
  comment: z.string().trim().max(2000),
});

export async function decideApproval(_prev: FormState, formData: FormData): Promise<FormState> {
  const { supabase, slug } = await actionContext(formData.get('slug_ws'), 'content.approve');
  const parsed = decisionSchema.safeParse({
    approvalId: formData.get('approvalId'),
    decision: formData.get('decision'),
    comment: formData.get('comment') ?? '',
  });
  if (!parsed.success) return { status: 'error', message: 'Decisão inválida.' };
  if (parsed.data.decision !== 'approved' && !parsed.data.comment) {
    return { status: 'error', message: 'Explique o que precisa mudar.', fieldErrors: { comment: ['Obrigatório ao pedir ajustes.'] } };
  }
  const { error } = await supabase.rpc('decide_approval', {
    p_approval_id: parsed.data.approvalId,
    p_decision: parsed.data.decision,
    p_comment: parsed.data.comment || undefined,
  });
  if (error) return { status: 'error', message: toAppError(error).message };
  revalidatePath(`/w/${slug}`, 'layout');
  return {
    status: 'success',
    message: parsed.data.decision === 'approved' ? 'Conteúdo aprovado.' : 'Ajustes solicitados ao autor.',
  };
}
