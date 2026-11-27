'use client';

import { Check, Copy, UserPlus } from 'lucide-react';
import { useActionState, useState } from 'react';
import { ROLE_LABELS, assignableRoles } from '@content-os/permissions';
import type { WorkspaceRole } from '@content-os/types';
import { Alert, Button, Field, Input, Select } from '@content-os/ui';
import { Dialog, DialogContent, DialogTrigger } from '@content-os/ui/sheet';
import { SubmitButton } from '@/components/forms/submit-button';
import { inviteMember, type InviteState } from './actions';

export function InviteDialog({ slug, actorRole }: { slug: string; actorRole: WorkspaceRole }) {
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setFormKey((k) => k + 1); // reinicia o formulário ao fechar
      }}
    >
      <DialogTrigger asChild>
        <Button variant="light">
          <UserPlus /> Convidar
        </Button>
      </DialogTrigger>
      <DialogContent title="Convidar para o workspace" description="A pessoa precisa entrar com este mesmo e-mail para aceitar.">
        <InviteForm key={formKey} slug={slug} actorRole={actorRole} />
      </DialogContent>
    </Dialog>
  );
}

function InviteForm({ slug, actorRole }: { slug: string; actorRole: WorkspaceRole }) {
  const [state, action] = useActionState<InviteState, FormData>(inviteMember, { status: 'idle' });
  const roles = assignableRoles(actorRole);

  if (state.status === 'success' && state.inviteUrl) {
    return <InviteLink url={state.inviteUrl} message={state.message ?? ''} />;
  }
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      {state.status === 'error' && state.message ? <Alert tone="danger">{state.message}</Alert> : null}
      <input type="hidden" name="slug" value={slug} />
      <Field label="E-mail" htmlFor="invite-email" error={state.fieldErrors?.email}>
        <Input id="invite-email" name="email" type="email" required placeholder="pessoa@empresa.com" defaultValue={state.values?.email} />
      </Field>
      <Field label="Papel" htmlFor="invite-role" error={state.fieldErrors?.role}>
        <Select id="invite-role" name="role" defaultValue={state.values?.role ?? 'editor'}>
          {roles.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r].label} — {ROLE_LABELS[r].description}
            </option>
          ))}
        </Select>
      </Field>
      <SubmitButton className="w-full">Gerar convite</SubmitButton>
    </form>
  );
}

function InviteLink({ url, message }: { url: string; message: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      <Alert tone="success">{message}</Alert>
      <div className="flex items-center gap-2 rounded-xl bg-surface-sunken p-1.5 pl-4 ring-1 ring-border">
        <code className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{url}</code>
        <Button
          size="sm"
          variant={copied ? 'secondary' : 'primary'}
          onClick={async () => {
            await navigator.clipboard.writeText(url);
            setCopied(true);
          }}
        >
          {copied ? <Check /> : <Copy />}
          {copied ? 'Copiado' : 'Copiar'}
        </Button>
      </div>
      <p className="text-xs text-subtle-foreground">
        Por segurança, este link é exibido apenas uma vez. O envio automático por e-mail será ativado quando um
        provedor de e-mail for configurado.
      </p>
    </div>
  );
}
