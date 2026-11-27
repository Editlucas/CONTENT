'use client';

import { useActionState } from 'react';
import { Alert, Field, Input } from '@content-os/ui';
import { requestPasswordReset } from '@/app/(auth)/actions';
import { SubmitButton } from '@/components/forms/submit-button';
import { initialFormState } from '@/lib/form-state';

export function ForgotForm() {
  const [state, action] = useActionState(requestPasswordReset, initialFormState);
  if (state.status === 'success') return <Alert tone="success">{state.message}</Alert>;
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      {state.status === 'error' && state.message ? <Alert tone="danger">{state.message}</Alert> : null}
      <Field label="E-mail" htmlFor="email" error={state.fieldErrors?.email}>
        <Input id="email" name="email" type="email" autoComplete="email" required placeholder="voce@empresa.com" defaultValue={state.values?.email} />
      </Field>
      <SubmitButton size="lg" className="w-full">
        Enviar link de redefinição
      </SubmitButton>
    </form>
  );
}
