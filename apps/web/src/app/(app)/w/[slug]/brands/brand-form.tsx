'use client';

import { useActionState, useState } from 'react';
import { slugify } from '@content-os/schemas';
import { Alert, Field, Input, Textarea } from '@content-os/ui';
import { SubmitButton } from '@/components/forms/submit-button';
import type { FormState } from '@/lib/form-state';

export interface BrandFormValues {
  id?: string;
  name: string;
  slug: string;
  description: string;
  primaryColor: string;
  website: string;
}

export function BrandForm({
  workspaceSlug,
  action,
  initial,
  submitLabel,
  readOnly = false,
}: {
  workspaceSlug: string;
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  initial?: BrandFormValues;
  submitLabel: string;
  readOnly?: boolean;
}) {
  const [state, formAction] = useActionState(action, { status: 'idle' });
  const v = { ...initial, ...state.values } as Partial<BrandFormValues>;
  const [name, setName] = useState(v.name ?? '');
  const [slug, setSlug] = useState(v.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(Boolean(initial?.slug));
  const [color, setColor] = useState(v.primaryColor || '#B8F52B');

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      {state.status === 'error' && state.message ? <Alert tone="danger">{state.message}</Alert> : null}
      {state.status === 'success' && state.message ? <Alert tone="success">{state.message}</Alert> : null}
      <input type="hidden" name="slug_ws" value={workspaceSlug} />
      {initial?.id ? <input type="hidden" name="brandId" value={initial.id} /> : null}
      <fieldset disabled={readOnly} className="flex flex-col gap-5 disabled:opacity-70">
        <div className="grid gap-5 sm:grid-cols-[1fr_auto]">
          <Field label="Nome da marca" htmlFor="brand-name" error={state.fieldErrors?.name}>
            <Input id="brand-name" name="name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Aurora Café" />
          </Field>
          <Field label="Cor principal" htmlFor="brand-color" error={state.fieldErrors?.primaryColor}>
            <div className="flex h-11 items-center gap-2 rounded-xl bg-surface-sunken px-2 ring-1 ring-border">
              <input
                id="brand-color"
                type="color"
                name="primaryColor"
                value={color}
                onChange={(e) => setColor(e.target.value.toUpperCase())}
                className="size-8 cursor-pointer rounded-full border-0 bg-transparent p-0 [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0"
              />
              <span className="w-20 font-mono text-xs text-muted-foreground">{color}</span>
            </div>
          </Field>
        </div>
        <Field label="Endereço" htmlFor="brand-slug" error={state.fieldErrors?.slug} hint="usado em links internos">
          <Input
            id="brand-slug"
            name="slug"
            value={slugTouched ? slug : slugify(name)}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value.toLowerCase());
            }}
          />
        </Field>
        <Field label="Descrição" htmlFor="brand-description" error={state.fieldErrors?.description}>
          <Textarea id="brand-description" name="description" maxLength={500} defaultValue={v.description} placeholder="O que a marca faz e para quem" />
        </Field>
        <Field label="Site" htmlFor="brand-website" error={state.fieldErrors?.website}>
          <Input id="brand-website" name="website" type="url" defaultValue={v.website} placeholder="https://" />
        </Field>
      </fieldset>
      {readOnly ? null : <SubmitButton className="self-start">{submitLabel}</SubmitButton>}
    </form>
  );
}
