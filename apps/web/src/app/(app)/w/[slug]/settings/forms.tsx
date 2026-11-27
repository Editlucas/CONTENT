'use client';

import { useActionState } from 'react';
import { Alert, Field, Input, Select } from '@content-os/ui';
import { SubmitButton } from '@/components/forms/submit-button';
import { deleteWorkspace, updateProfile, updateWorkspace } from './actions';

export function ProfileForm({ slug, fullName, timezone, timezones }: { slug: string; fullName: string; timezone: string; timezones: string[] }) {
  const [state, action] = useActionState(updateProfile, { status: 'idle' });
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      {state.message ? <Alert tone={state.status === 'success' ? 'success' : 'danger'}>{state.message}</Alert> : null}
      <input type="hidden" name="slug_ws" value={slug} />
      <Field label="Seu nome" htmlFor="fullName" error={state.fieldErrors?.fullName}>
        <Input id="fullName" name="fullName" defaultValue={state.values?.fullName ?? fullName} required />
      </Field>
      <Field label="Fuso horário" htmlFor="timezone" error={state.fieldErrors?.timezone} hint="usado no calendário e nos agendamentos">
        <Select id="timezone" name="timezone" defaultValue={state.values?.timezone ?? timezone}>
          {timezones.map((tz) => <option key={tz} value={tz}>{tz.replaceAll('_', ' ')}</option>)}
        </Select>
      </Field>
      <SubmitButton className="self-start">Salvar perfil</SubmitButton>
    </form>
  );
}

export function WorkspaceForm({ slug, name, readOnly }: { slug: string; name: string; readOnly: boolean }) {
  const [state, action] = useActionState(updateWorkspace, { status: 'idle' });
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      {state.message ? <Alert tone={state.status === 'success' ? 'success' : 'danger'}>{state.message}</Alert> : null}
      <input type="hidden" name="slug_ws" value={slug} />
      <Field label="Nome do workspace" htmlFor="ws-name" error={state.fieldErrors?.name}>
        <Input id="ws-name" name="name" defaultValue={state.values?.name ?? name} disabled={readOnly} required />
      </Field>
      <Field label="Endereço" htmlFor="ws-slug" hint="não pode ser alterado (links existentes)">
        <Input id="ws-slug" value={`/w/${slug}`} disabled readOnly />
      </Field>
      {readOnly ? null : <SubmitButton className="self-start">Salvar</SubmitButton>}
    </form>
  );
}

export function DeleteWorkspaceForm({ slug, name }: { slug: string; name: string }) {
  const [state, action] = useActionState(deleteWorkspace, { status: 'idle' });
  return (
    <form action={action} className="flex flex-col gap-4">
      {state.message ? <Alert tone="danger">{state.message}</Alert> : null}
      <input type="hidden" name="slug_ws" value={slug} />
      <p className="text-sm text-muted-foreground">
        Exclui permanentemente marcas, conteúdos, campanhas, mídias e o histórico. Digite <strong className="text-foreground">{name}</strong> para confirmar.
      </p>
      <Input name="confirm" autoComplete="off" placeholder={name} aria-label="Nome do workspace para confirmar" />
      <SubmitButton variant="danger" className="self-start">Excluir workspace</SubmitButton>
    </form>
  );
}
