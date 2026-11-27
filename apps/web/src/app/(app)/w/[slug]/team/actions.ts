'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { toAppError } from '@content-os/database';
import { can, canManageRole } from '@content-os/permissions';
import { inviteMemberSchema, workspaceRole } from '@content-os/schemas';
import { requireWorkspace } from '@/lib/auth';
import { getSiteUrl } from '@/lib/env';
import { fromZodError, formValues, type FormState } from '@/lib/form-state';
import { createClient } from '@/lib/supabase/server';

export interface InviteState extends FormState {
  inviteUrl?: string;
}

const slugField = z.string().min(1).max(64);

export interface ActionResult {
  ok: boolean;
  message: string;
}

/**
 * Cria convite e devolve o link para o administrador copiar. O envio
 * automático por e-mail depende de um provedor de e-mail ainda não configurado.
 */
export async function inviteMember(_prev: InviteState, formData: FormData): Promise<InviteState> {
  const slug = slugField.parse(formData.get('slug'));
  const { workspace } = await requireWorkspace(slug);
  if (!can(workspace.role, 'members.invite')) return { status: 'error', message: 'Sem permissão para convidar.' };

  const values = formValues(formData, ['email', 'role']);
  const parsed = inviteMemberSchema.safeParse(values);
  if (!parsed.success) return fromZodError(parsed.error, values);

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('create_invitation', {
    p_workspace_id: workspace.workspaceId,
    p_email: parsed.data.email,
    p_role: parsed.data.role,
  });
  const invitation = data?.[0];
  if (error || !invitation) return { status: 'error', message: toAppError(error).message, values };

  revalidatePath(`/w/${slug}/team`);
  return {
    status: 'success',
    message: `Convite criado para ${parsed.data.email}. Copie o link e envie para a pessoa — ele expira em 7 dias.`,
    inviteUrl: `${getSiteUrl()}/invite/${invitation.token}`,
  };
}

export async function changeMemberRole(formData: FormData): Promise<ActionResult> {
  const slug = slugField.parse(formData.get('slug'));
  const memberId = z.uuid().parse(formData.get('memberId'));
  const role = workspaceRole.parse(formData.get('role'));
  const { workspace } = await requireWorkspace(slug);
  if (!canManageRole(workspace.role, role)) return { ok: false, message: 'Você não pode atribuir este papel.' };

  const supabase = await createClient();
  // A RPC revalida hierarquia e posse no banco.
  const { error } = await supabase.rpc('update_member_role', { p_member_id: memberId, p_role: role });
  if (error) return { ok: false, message: toAppError(error).message };
  revalidatePath(`/w/${slug}/team`);
  return { ok: true, message: 'Papel atualizado.' };
}

export async function removeMember(formData: FormData): Promise<ActionResult> {
  const slug = slugField.parse(formData.get('slug'));
  const memberId = z.uuid().parse(formData.get('memberId'));
  const { workspace } = await requireWorkspace(slug);
  const supabase = await createClient();
  // RLS decide: gestor com papel superior ou o próprio membro saindo.
  const { data, error } = await supabase
    .from('workspace_members')
    .delete()
    .eq('id', memberId)
    .eq('workspace_id', workspace.workspaceId)
    .select('id');
  if (error) return { ok: false, message: toAppError(error).message };
  if (!data?.length) return { ok: false, message: 'Você não tem permissão para remover este membro.' };
  revalidatePath(`/w/${slug}/team`);
  return { ok: true, message: 'Membro removido.' };
}

export async function revokeInvitation(formData: FormData): Promise<ActionResult> {
  const slug = slugField.parse(formData.get('slug'));
  const invitationId = z.uuid().parse(formData.get('invitationId'));
  const { workspace } = await requireWorkspace(slug);
  if (!can(workspace.role, 'members.invite')) return { ok: false, message: 'Sem permissão.' };
  const supabase = await createClient();
  const { error } = await supabase
    .from('invitations')
    .update({ status: 'revoked' })
    .eq('id', invitationId)
    .eq('workspace_id', workspace.workspaceId)
    .eq('status', 'pending');
  if (error) return { ok: false, message: toAppError(error).message };
  revalidatePath(`/w/${slug}/team`);
  return { ok: true, message: 'Convite revogado.' };
}
