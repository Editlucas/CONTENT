'use client';

import { useActionState } from 'react';
import { CAMPAIGN_STATUSES, type CampaignStatus } from '@content-os/types';
import { Alert, Field, Input, Select, Textarea } from '@content-os/ui';
import { SubmitButton } from '@/components/forms/submit-button';
import type { FormState } from '@/lib/form-state';
import { CAMPAIGN_STATUS_META } from './status';

export interface CampaignFormValues {
  id?: string;
  brandId: string;
  name: string;
  objective: string;
  status: CampaignStatus;
  startsOn: string;
  endsOn: string;
}

export function CampaignForm({
  workspaceSlug, brands, action, initial, submitLabel, readOnly = false,
}: {
  workspaceSlug: string;
  brands: { id: string; name: string }[];
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  initial: CampaignFormValues;
  submitLabel: string;
  readOnly?: boolean;
}) {
  const [state, formAction] = useActionState(action, { status: 'idle' });
  const v = { ...initial, ...state.values } as CampaignFormValues;
  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      {state.status === 'error' && state.message ? <Alert tone="danger">{state.message}</Alert> : null}
      {state.status === 'success' && state.message ? <Alert tone="success">{state.message}</Alert> : null}
      <input type="hidden" name="slug_ws" value={workspaceSlug} />
      {initial.id ? <input type="hidden" name="campaignId" value={initial.id} /> : null}
      <fieldset disabled={readOnly} className="flex flex-col gap-5 disabled:opacity-70">
        <Field label="Nome" htmlFor="c-name" error={state.fieldErrors?.name}>
          <Input id="c-name" name="name" required maxLength={120} defaultValue={v.name} placeholder="Ex.: Lançamento de verão" />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Marca" htmlFor="c-brand" error={state.fieldErrors?.brandId}>
            <Select id="c-brand" name="brandId" defaultValue={v.brandId}>
              {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Select>
          </Field>
          <Field label="Status" htmlFor="c-status" error={state.fieldErrors?.status}>
            <Select id="c-status" name="status" defaultValue={v.status}>
              {CAMPAIGN_STATUSES.map((s) => <option key={s} value={s}>{CAMPAIGN_STATUS_META[s].label}</option>)}
            </Select>
          </Field>
          <Field label="Início" htmlFor="c-start" error={state.fieldErrors?.startsOn}>
            <Input id="c-start" name="startsOn" type="date" defaultValue={v.startsOn} className="[color-scheme:dark]" />
          </Field>
          <Field label="Fim" htmlFor="c-end" error={state.fieldErrors?.endsOn}>
            <Input id="c-end" name="endsOn" type="date" defaultValue={v.endsOn} className="[color-scheme:dark]" />
          </Field>
        </div>
        <Field label="Objetivo" htmlFor="c-objective" error={state.fieldErrors?.objective}>
          <Textarea id="c-objective" name="objective" maxLength={1000} defaultValue={v.objective} placeholder="O que esta campanha precisa alcançar?" />
        </Field>
      </fieldset>
      {readOnly ? null : <SubmitButton className="self-start">{submitLabel}</SubmitButton>}
    </form>
  );
}
