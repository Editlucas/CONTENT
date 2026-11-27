import { z } from 'zod';
import { WORKSPACE_ROLES } from '@content-os/types';
import { email } from './auth';
import { slug } from './common';

export const workspaceRole = z.enum(WORKSPACE_ROLES);

export const createWorkspaceSchema = z.object({
  name: z.string().trim().min(2, 'Informe o nome do workspace.').max(60),
  slug,
});

export const updateWorkspaceSchema = createWorkspaceSchema.partial();

/** Owner nunca é atribuído por convite — apenas por transferência explícita. */
export const inviteMemberSchema = z.object({
  email,
  role: workspaceRole.exclude(['owner']),
});

export const updateMemberRoleSchema = z.object({
  memberId: z.uuid(),
  role: workspaceRole.exclude(['owner']),
});

export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;
export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;
