import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthShell } from '@/components/auth/auth-shell';
import { ResetForm } from '@/components/auth/reset-form';
import { getUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'Nova senha' };

/** Acessada a partir do link de recuperação (sessão de recuperação ativa). */
export default async function ResetPasswordPage() {
  const user = await getUser();
  if (!user) redirect('/login?error=link_invalido');
  return (
    <AuthShell title="Defina uma nova senha" description={`Conta: ${user.email}`}>
      <ResetForm />
    </AuthShell>
  );
}
