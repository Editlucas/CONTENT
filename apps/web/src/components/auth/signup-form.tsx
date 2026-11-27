'use client';

import { useActionState } from 'react';
import { Alert, Field, Input } from '@content-os/ui';
import { signUp } from '@/app/(auth)/actions';
import { PasswordInput } from '@/components/forms/password-input';
import { SubmitButton } from '@/components/forms/submit-button';
import { initialFormState } from '@/lib/form-state';

export function SignupForm() {
  const [state, action] = useActionState(signUp, initialFormState);
  if (state.status === 'success') {
    return <Alert tone="success">{state.message}</Alert>;
  }
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      {state.status === 'error' && state.message ? <Alert tone="danger">{state.message}</Alert> : null}
      <Field label="Nome" htmlFor="fullName" error={state.fieldErrors?.fullName}>
        <Input id="fullName" name="fullName" autoComplete="name" required placeholder="Seu nome" defaultValue={state.values?.fullName} />
      </Field>
      <Field label="E-mail" htmlFor="email" error={state.fieldErrors?.email}>
        <Input id="email" name="email" type="email" autoComplete="email" required placeholder="voce@empresa.com" defaultValue={state.values?.email} />
      </Field>
      <Field label="Senha" htmlFor="password" error={state.fieldErrors?.password} hint="mín. 10 caracteres">
        <PasswordInput id="password" name="password" autoComplete="new-password" required minLength={10} />
      </Field>
      <p className="text-xs leading-relaxed text-subtle-foreground">
        Use letras maiúsculas, minúsculas e números. Enviaremos um link para confirmar seu e-mail.
      </p>
      <SubmitButton size="lg" className="w-full">
        Criar conta
      </SubmitButton>
    </form>
  );
}
