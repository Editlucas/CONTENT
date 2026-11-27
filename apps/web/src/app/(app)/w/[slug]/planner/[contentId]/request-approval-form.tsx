'use client';

import { useActionState } from 'react';
import { Alert, Textarea } from '@content-os/ui';
import { SubmitButton } from '@/components/forms/submit-button';
import { requestApproval } from '../actions';

export function RequestApprovalForm({ workspaceSlug, contentId }: { workspaceSlug: string; contentId: string }) {
  const [state, action] = useActionState(requestApproval, { status: 'idle' });
  if (state.status === 'success') return <Alert tone="success">{state.message}</Alert>;
  return (
    <form action={action} className="flex flex-col gap-3">
      {state.status === 'error' && state.message ? <Alert tone="danger">{state.message}</Alert> : null}
      <input type="hidden" name="slug_ws" value={workspaceSlug} />
      <input type="hidden" name="contentId" value={contentId} />
      <Textarea name="note" rows={3} maxLength={2000} placeholder="Observação para quem vai revisar (opcional)" />
      <SubmitButton className="w-full">Enviar para aprovação</SubmitButton>
    </form>
  );
}
