import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthShell } from '@/components/auth/auth-shell';
import { ForgotForm } from '@/components/auth/forgot-form';

export const metadata: Metadata = { title: 'Recuperar senha' };

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Recuperar senha"
      description="Informe o e-mail da sua conta e enviaremos um link seguro para criar uma nova senha."
      footer={
        <Link href="/login" className="font-medium text-foreground underline-offset-4 hover:text-accent hover:underline">
          Voltar para o login
        </Link>
      }
    >
      <ForgotForm />
    </AuthShell>
  );
}
