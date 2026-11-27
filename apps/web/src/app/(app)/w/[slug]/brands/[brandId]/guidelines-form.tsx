'use client';

import { useActionState } from 'react';
import { Alert, Field, Textarea } from '@content-os/ui';
import { SubmitButton } from '@/components/forms/submit-button';
import { saveGuidelines } from '../actions';

export interface GuidelinesValues {
  voiceTone: string;
  audience: string;
  pillars: string[];
  doList: string[];
  dontList: string[];
  hashtags: string[];
}

export function GuidelinesForm({
  workspaceSlug,
  brandId,
  initial,
  readOnly,
}: {
  workspaceSlug: string;
  brandId: string;
  initial: GuidelinesValues;
  readOnly: boolean;
}) {
  const [state, action] = useActionState(saveGuidelines, { status: 'idle' });
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      {state.status === 'error' && state.message ? <Alert tone="danger">{state.message}</Alert> : null}
      {state.status === 'success' && state.message ? <Alert tone="success">{state.message}</Alert> : null}
      <input type="hidden" name="slug_ws" value={workspaceSlug} />
      <input type="hidden" name="brandId" value={brandId} />
      <fieldset disabled={readOnly} className="grid gap-5 md:grid-cols-2">
        <Field label="Tom de voz" htmlFor="voiceTone" error={state.fieldErrors?.voiceTone} className="md:col-span-2">
          <Textarea id="voiceTone" name="voiceTone" maxLength={2000} defaultValue={initial.voiceTone}
            placeholder="Ex.: próximo e bem-humorado, sem gírias; frases curtas; fala com 'você'." />
        </Field>
        <Field label="Público" htmlFor="audience" error={state.fieldErrors?.audience} className="md:col-span-2">
          <Textarea id="audience" name="audience" maxLength={2000} defaultValue={initial.audience}
            placeholder="Quem a marca quer alcançar, dores e desejos." />
        </Field>
        <Field label="Pilares de conteúdo" htmlFor="pillars" hint="um por linha" error={state.fieldErrors?.pillars}>
          <Textarea id="pillars" name="pillars" defaultValue={initial.pillars.join('\n')} placeholder={'Bastidores\nEducação\nProduto'} />
        </Field>
        <Field label="Hashtags" htmlFor="hashtags" hint="uma por linha" error={state.fieldErrors?.hashtags}>
          <Textarea id="hashtags" name="hashtags" defaultValue={initial.hashtags.join('\n')} placeholder={'#suamarca\n#seunicho'} />
        </Field>
        <Field label="Faça" htmlFor="doList" hint="uma regra por linha" error={state.fieldErrors?.doList}>
          <Textarea id="doList" name="doList" defaultValue={initial.doList.join('\n')} placeholder="Use exemplos reais" />
        </Field>
        <Field label="Não faça" htmlFor="dontList" hint="uma regra por linha" error={state.fieldErrors?.dontList}>
          <Textarea id="dontList" name="dontList" defaultValue={initial.dontList.join('\n')} placeholder="Prometer resultados" />
        </Field>
      </fieldset>
      {readOnly ? null : <SubmitButton className="self-start">Salvar diretrizes</SubmitButton>}
    </form>
  );
}
