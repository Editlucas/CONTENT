'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { Alert, Field, Input } from '@content-os/ui';
import { signIn } from '@/app/(auth)/actions';
import { PasswordInput } from '@/components/forms/password-input';
import { SubmitButton } from '@/components/forms/submit-button';
import { initialFormState } from '@/lib/form-state';

export function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const [state, action] = useActionState(signIn, initialFormState);
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      {notice && state.status === 'idle' ? <Alert tone="info">{notice}</Alert> : null}
      {state.status === 'error' && state.message ? <Alert tone="danger">{state.message}</Alert> : null}
      <input type="hidden" name="next" value={next ?? '/'} />
      <Field label="E-mail" htmlFor="email" error={state.fieldErrors?.email}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="voce@empresa.com"
          defaultValue={state.values?.email}
          aria-invalid={Boolean(state.fieldErrors?.email)}
        />
      </Field>
      <Field
        label="Senha"
        htmlFor="password"
        error={state.fieldErrors?.password}
        hint={
          <Link href="/forgot-password" className="text-muted-foreground transition-colors hover:text-accent">
            Esqueceu a senha?
          </Link>
        }
      >
        <PasswordInput id="password" name="password" autoComplete="current-password" required />
      </Field>
      <SubmitButton size="lg" className="mt-2 w-full">
        Entrar
      </SubmitButton>
    </form>
  );
}
