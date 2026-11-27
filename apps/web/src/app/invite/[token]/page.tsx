import type { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '@content-os/ui';
import { AuthShell } from '@/components/auth/auth-shell';
import { getUser } from '@/lib/auth';
import { AcceptInvitationForm } from './accept-form';

export const metadata: Metadata = { title: 'Convite' };

export default async function InvitePage({ params }: PageProps<'/invite/[token]'>) {
  const { token } = await params;
  const user = await getUser();
  const next = encodeURIComponent(`/invite/${token}`);

  if (!user) {
    return (
      <AuthShell
        title="Você foi convidado"
        description="Entre ou crie sua conta usando o mesmo e-mail que recebeu o convite."
      >
        <div className="flex flex-col gap-3">
          <Button asChild size="lg">
            <Link href={`/login?next=${next}`}>Entrar</Link>
          </Button>
          <Button asChild size="lg" variant="secondary">
            <Link href="/signup">Criar conta</Link>
          </Button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Participar do workspace"
      description={`Você está conectado como ${user.email}. O convite só pode ser aceito pelo e-mail convidado.`}
    >
      <AcceptInvitationForm token={token} />
    </AuthShell>
  );
}
