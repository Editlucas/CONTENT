'use client';

import { useActionState, useState } from 'react';
import { CONTENT_FORMATS, SOCIAL_PLATFORMS, type ContentFormat, type SocialPlatform } from '@content-os/types';
import { Alert, Field, Input, Select, Textarea, cn } from '@content-os/ui';
import { SubmitButton } from '@/components/forms/submit-button';
import { FORMAT_LABELS } from '@/lib/content';
import { PLATFORM_LABELS } from '@/lib/format';
import type { FormState } from '@/lib/form-state';

export interface ContentFormValues {
  id?: string;
  brandId: string;
  title: string;
  body: string;
  format: ContentFormat;
  platforms: SocialPlatform[];
  plannedFor: string; // datetime-local no fuso do usuário
}

export function ContentForm({
  workspaceSlug,
  brands,
  action,
  initial,
  submitLabel,
  readOnly = false,
  allowIdea = false,
}: {
  workspaceSlug: string;
  brands: { id: string; name: string }[];
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  initial: ContentFormValues;
  submitLabel: string;
  readOnly?: boolean;
  allowIdea?: boolean;
}) {
  const [state, formAction] = useActionState(action, { status: 'idle' });
  const [platforms, setPlatforms] = useState<SocialPlatform[]>(initial.platforms);
  const [body, setBody] = useState(initial.body);
  const v = { ...initial, ...state.values } as ContentFormValues;

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      {state.status === 'error' && state.message ? <Alert tone="danger">{state.message}</Alert> : null}
      {state.status === 'success' && state.message ? <Alert tone="success">{state.message}</Alert> : null}
      <input type="hidden" name="slug_ws" value={workspaceSlug} />
      {initial.id ? <input type="hidden" name="contentId" value={initial.id} /> : null}
      <fieldset disabled={readOnly} className="flex flex-col gap-5 disabled:opacity-70">
        <Field label="Título" htmlFor="title" error={state.fieldErrors?.title}>
          <Input id="title" name="title" required maxLength={160} defaultValue={v.title} placeholder="Ex.: Lançamento do cardápio de verão" />
        </Field>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Marca" htmlFor="brandId" error={state.fieldErrors?.brandId}>
            <Select id="brandId" name="brandId" defaultValue={v.brandId}>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Formato" htmlFor="format" error={state.fieldErrors?.format}>
            <Select id="format" name="format" defaultValue={v.format}>
              {CONTENT_FORMATS.map((f) => (
                <option key={f} value={f}>{FORMAT_LABELS[f]}</option>
              ))}
            </Select>
          </Field>
          <Field label="Data planejada" htmlFor="plannedFor" error={state.fieldErrors?.plannedFor}>
            <Input id="plannedFor" name="plannedFor" type="datetime-local" defaultValue={v.plannedFor} className="[color-scheme:dark]" />
          </Field>
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium tracking-wide text-muted-foreground">Redes de destino</span>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Redes de destino">
            {SOCIAL_PLATFORMS.map((p) => {
              const on = platforms.includes(p);
              return (
                <label
                  key={p}
                  className={cn(
                    'flex h-10 cursor-pointer items-center gap-2 rounded-full pr-4 pl-1 text-sm ring-1 transition-all duration-300 has-focus-visible:ring-2 has-focus-visible:ring-ring',
                    on ? 'bg-foreground text-background ring-foreground' : 'bg-surface-sunken text-muted-foreground ring-border hover:ring-border-strong',
                  )}
                >
                  <input
                    type="checkbox"
                    name="platforms"
                    value={p}
                    checked={on}
                    onChange={() => setPlatforms((cur) => (on ? cur.filter((x) => x !== p) : [...cur, p]))}
                    className="sr-only"
                  />
                  <span className={cn('grid size-8 place-items-center rounded-full text-[10px] font-semibold', on ? 'bg-background text-foreground' : 'bg-surface-raised')}>
                    {PLATFORM_LABELS[p].short}
                  </span>
                  {PLATFORM_LABELS[p].name}
                </label>
              );
            })}
          </div>
        </div>
        <Field label="Texto / legenda" htmlFor="body" error={state.fieldErrors?.body} hint={`${body.length.toLocaleString('pt-BR')} / 10.000`}>
          <Textarea id="body" name="body" rows={8} maxLength={10000} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Escreva o texto do conteúdo, roteiro ou legenda." />
        </Field>
        {allowIdea ? (
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input type="checkbox" name="asIdea" className="size-4 accent-[var(--accent)]" />
            Salvar como ideia (ainda não é rascunho)
          </label>
        ) : null}
      </fieldset>
      {readOnly ? null : <SubmitButton className="self-start">{submitLabel}</SubmitButton>}
    </form>
  );
}
