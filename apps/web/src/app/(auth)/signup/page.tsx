import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthShell } from '@/components/auth/auth-shell';
import { SignupForm } from '@/components/auth/signup-form';

export const metadata: Metadata = { title: 'Criar conta' };

export default function SignupPage() {
  return (
    <AuthShell
      title="Crie sua conta"
      description="Comece organizando sua primeira marca. Você pode convidar a equipe depois."
      footer={
        <>
          Já tem conta?{' '}
          <Link href="/login" className="font-medium text-foreground underline-offset-4 hover:text-accent hover:underline">
            Entrar
          </Link>
        </>
      }
    >
      <SignupForm />
    </AuthShell>
  );
}
