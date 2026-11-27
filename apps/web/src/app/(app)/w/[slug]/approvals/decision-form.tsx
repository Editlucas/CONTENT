'use client';

import { Check, MessageSquareWarning } from 'lucide-react';
import { useActionState, useState } from 'react';
import { Alert, Button, Textarea } from '@content-os/ui';
import { decideApproval } from './actions';

export function DecisionForm({ workspaceSlug, approvalId }: { workspaceSlug: string; approvalId: string }) {
  const [state, action, pending] = useActionState(decideApproval, { status: 'idle' });
  const [mode, setMode] = useState<'idle' | 'changes'>('idle');

  if (state.status === 'success') return <Alert tone="success">{state.message}</Alert>;
  return (
    <form action={action} className="flex flex-col gap-3">
      {state.status === 'error' && state.message ? <Alert tone="danger">{state.message}</Alert> : null}
      <input type="hidden" name="slug_ws" value={workspaceSlug} />
      <input type="hidden" name="approvalId" value={approvalId} />
      {mode === 'changes' ? (
        <>
          <Textarea name="comment" rows={3} maxLength={2000} required autoFocus placeholder="O que precisa mudar?" />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" name="decision" value="changes_requested" variant="danger" loading={pending}>
              Enviar pedido de ajustes
            </Button>
            <Button type="button" variant="ghost" onClick={() => setMode('idle')}>Cancelar</Button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap gap-2">
          <input type="hidden" name="comment" value="" />
          <Button type="submit" name="decision" value="approved" loading={pending}>
            <Check /> Aprovar
          </Button>
          <Button type="button" variant="secondary" onClick={() => setMode('changes')}>
            <MessageSquareWarning /> Pedir ajustes
          </Button>
        </div>
      )}
    </form>
  );
}
