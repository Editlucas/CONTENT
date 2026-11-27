'use client';

import { useActionState } from 'react';
import { Alert } from '@content-os/ui';
import { SubmitButton } from '@/components/forms/submit-button';
import { initialFormState } from '@/lib/form-state';
import { acceptInvitation } from './actions';

export function AcceptInvitationForm({ token }: { token: string }) {
  const [state, action] = useActionState(acceptInvitation, initialFormState);
  return (
    <form action={action} className="flex flex-col gap-4">
      {state.status === 'error' && state.message ? <Alert tone="danger">{state.message}</Alert> : null}
      <input type="hidden" name="token" value={token} />
      <SubmitButton size="lg" className="w-full">
        Aceitar convite
      </SubmitButton>
    </form>
  );
}
