'use client';

import { useActionState, useState } from 'react';
import { slugify } from '@content-os/schemas';
import { Alert, Field, Input } from '@content-os/ui';
import { SubmitButton } from '@/components/forms/submit-button';
import { initialFormState } from '@/lib/form-state';
import { completeOnboarding } from './actions';

export function OnboardingForm({ defaultName }: { defaultName: string }) {
  const [state, action] = useActionState(completeOnboarding, initialFormState);
  const [name, setName] = useState(state.values?.name ?? '');
  const [slug, setSlug] = useState(state.values?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(false);
  const effectiveSlug = slugTouched ? slug : slugify(name);

  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      {state.status === 'error' && state.message ? <Alert tone="danger">{state.message}</Alert> : null}

      <section className="flex flex-col gap-5">
        <StepLabel index={1} title="Sobre você" />
        <Field label="Seu nome" htmlFor="fullName" error={state.fieldErrors?.fullName}>
          <Input id="fullName" name="fullName" required autoComplete="name" defaultValue={state.values?.fullName ?? defaultName} />
        </Field>
      </section>

      <section className="flex flex-col gap-5">
        <StepLabel index={2} title="Seu workspace" />
        <Field label="Nome do workspace" htmlFor="name" error={state.fieldErrors?.name} hint="ex.: nome da agência ou empresa">
          <Input id="name" name="name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Estúdio Aurora" />
        </Field>
        <Field label="Endereço" htmlFor="slug" error={state.fieldErrors?.slug}>
          <div className="flex items-center rounded-xl bg-surface-sunken ring-1 ring-border focus-within:ring-2 focus-within:ring-ring">
            <span className="pl-4 text-sm text-subtle-foreground">contentos.app/w/</span>
            <input
              id="slug"
              name="slug"
              value={effectiveSlug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value.toLowerCase());
              }}
              className="h-11 flex-1 bg-transparent pr-4 text-sm text-foreground outline-none"
              aria-invalid={Boolean(state.fieldErrors?.slug)}
            />
          </div>
        </Field>
      </section>

      <section className="flex flex-col gap-5">
        <StepLabel index={3} title="Primeira marca" optional />
        <Field label="Nome da marca" htmlFor="brandName" error={state.fieldErrors?.brandName}>
          <Input id="brandName" name="brandName" placeholder="Você pode adicionar outras depois" defaultValue={state.values?.brandName} />
        </Field>
      </section>

      <SubmitButton size="lg" className="w-full">
        Criar workspace
      </SubmitButton>
    </form>
  );
}

function StepLabel({ index, title, optional }: { index: number; title: string; optional?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-7 place-items-center rounded-full bg-surface-raised text-xs font-semibold ring-1 ring-border">
        {index}
      </span>
      <span className="text-sm font-medium">{title}</span>
      {optional ? <span className="text-xs text-subtle-foreground">opcional</span> : null}
    </div>
  );
}
