import type { WorkspaceRole } from '@content-os/types';
import { PERMISSIONS, ROLE_RANK, type Permission } from './matrix';

export function can(role: WorkspaceRole | null | undefined, permission: Permission): boolean {
  if (!role) return false;
  return (PERMISSIONS[permission] as readonly WorkspaceRole[]).includes(role);
}

export function permissionsFor(role: WorkspaceRole): Permission[] {
  return (Object.keys(PERMISSIONS) as Permission[]).filter((p) => can(role, p));
}

/**
 * Um ator só pode atribuir/alterar/remover papéis estritamente abaixo do seu
 * (owner é exceção: pode gerenciar qualquer papel, inclusive transferir ownership).
 */
export function canManageRole(actor: WorkspaceRole, target: WorkspaceRole): boolean {
  if (!can(actor, 'members.manage')) return false;
  if (actor === 'owner') return true;
  return ROLE_RANK[actor] > ROLE_RANK[target];
}

export function assignableRoles(actor: WorkspaceRole): WorkspaceRole[] {
  return (Object.keys(ROLE_RANK) as WorkspaceRole[]).filter(
    (r) => r !== 'owner' && canManageRole(actor, r),
  );
}
