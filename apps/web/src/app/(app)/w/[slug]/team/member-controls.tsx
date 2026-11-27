'use client';

import { useTransition } from 'react';
import { toast } from 'sonner';
import { ROLE_LABELS, assignableRoles } from '@content-os/permissions';
import type { WorkspaceRole } from '@content-os/types';
import { Button, Select } from '@content-os/ui';
import { changeMemberRole, removeMember, revokeInvitation, type ActionResult } from './actions';

function useAction() {
  const [pending, start] = useTransition();
  const run = (fn: (fd: FormData) => Promise<ActionResult>, fields: Record<string, string>) =>
    start(async () => {
      const fd = new FormData();
      for (const [k, v] of Object.entries(fields)) fd.set(k, v);
      const result = await fn(fd);
      if (result.ok) toast.success(result.message);
      else toast.error(result.message);
    });
  return { pending, run };
}

export function MemberControls({
  slug,
  memberId,
  role,
  actorRole,
  canManage,
  isSelf,
}: {
  slug: string;
  memberId: string;
  role: WorkspaceRole;
  actorRole: WorkspaceRole;
  canManage: boolean;
  isSelf: boolean;
}) {
  const { pending, run } = useAction();
  const options = Array.from(new Set([role, ...assignableRoles(actorRole), ...(actorRole === 'owner' ? (['owner'] as const) : [])]));

  return (
    <div className="flex items-center gap-2">
      {canManage ? (
        <Select
          aria-label="Papel"
          className="h-9 w-40 text-xs"
          value={role}
          disabled={pending}
          onChange={(e) => run(changeMemberRole, { slug, memberId, role: e.target.value })}
        >
          {options.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r].label}
            </option>
          ))}
        </Select>
      ) : null}
      {canManage || (isSelf && role !== 'owner') ? (
        <Button
          size="sm"
          variant="ghost"
          disabled={pending}
          onClick={() => {
            const question = isSelf ? 'Deseja sair deste workspace?' : 'Remover este membro do workspace?';
            if (window.confirm(question)) run(removeMember, { slug, memberId });
          }}
        >
          {isSelf ? 'Sair' : 'Remover'}
        </Button>
      ) : null}
    </div>
  );
}

export function RevokeInvitationButton({ slug, invitationId }: { slug: string; invitationId: string }) {
  const { pending, run } = useAction();
  return (
    <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(revokeInvitation, { slug, invitationId })}>
      Revogar
    </Button>
  );
}
