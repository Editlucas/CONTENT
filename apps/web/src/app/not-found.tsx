import Link from 'next/link';
import { Button } from '@content-os/ui';
import { Logo } from '@/components/brand/logo';

export default function NotFound() {
  return (
    <main className="ambient-glow grid min-h-dvh place-items-center p-6">
      <div className="flex max-w-md animate-rise flex-col items-center text-center">
        <Logo />
        <p className="mt-10 font-display text-7xl font-semibold text-accent">404</p>
        <h1 className="mt-4 text-2xl font-semibold">Página não encontrada</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          O endereço não existe ou você não tem acesso a este workspace.
        </p>
        <Button asChild variant="light" className="mt-8">
          <Link href="/">Voltar ao início</Link>
        </Button>
      </div>
    </main>
  );
}
