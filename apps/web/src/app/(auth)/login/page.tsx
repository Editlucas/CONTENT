import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthShell } from '@/components/auth/auth-shell';
import { LoginForm } from '@/components/auth/login-form';
import { safeNextPath } from '@/lib/safe-redirect';

export const metadata: Metadata = { title: 'Entrar' };

const NOTICES: Record<string, string> = {
  link_invalido: 'O link é inválido ou expirou. Tente novamente.',
};

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const params = await searchParams;
  const error = typeof params.error === 'string' ? NOTICES[params.error] : undefined;
  return (
    <AuthShell
      title="Bem-vindo de volta"
      description="Entre para acessar seus workspaces, marcas e calendário."
      footer={
        <>
          Ainda não tem conta?{' '}
          <Link href="/signup" className="font-medium text-foreground underline-offset-4 hover:text-accent hover:underline">
            Criar conta
          </Link>
        </>
      }
    >
      <LoginForm next={safeNextPath(params.next)} notice={error} />
    </AuthShell>
  );
}
