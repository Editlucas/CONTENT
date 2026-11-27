'use client';

import { useActionState } from 'react';
import { Alert, Field } from '@content-os/ui';
import { updatePassword } from '@/app/(auth)/actions';
import { PasswordInput } from '@/components/forms/password-input';
import { SubmitButton } from '@/components/forms/submit-button';
import { initialFormState } from '@/lib/form-state';

export function ResetForm() {
  const [state, action] = useActionState(updatePassword, initialFormState);
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      {state.status === 'error' && state.message ? <Alert tone="danger">{state.message}</Alert> : null}
      <Field label="Nova senha" htmlFor="password" error={state.fieldErrors?.password} hint="mín. 10 caracteres">
        <PasswordInput id="password" name="password" autoComplete="new-password" required minLength={10} />
      </Field>
      <Field label="Confirme a nova senha" htmlFor="confirmPassword" error={state.fieldErrors?.confirmPassword}>
        <PasswordInput id="confirmPassword" name="confirmPassword" autoComplete="new-password" required />
      </Field>
      <SubmitButton size="lg" className="w-full">
        Salvar nova senha
      </SubmitButton>
    </form>
  );
}
