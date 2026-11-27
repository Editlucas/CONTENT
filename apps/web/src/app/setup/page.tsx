import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Card, CardContent } from '@content-os/ui';
import { Logo } from '@/components/brand/logo';
import { isSupabaseConfigured } from '@/lib/env';

export const metadata: Metadata = { title: 'Configuração necessária' };

// A configuração é lida em tempo de execução, não no build.
export const dynamic = 'force-dynamic';

/** Exibida quando as variáveis do Supabase não estão definidas. */
export default function SetupPage() {
  if (isSupabaseConfigured()) redirect('/');
  return (
    <main className="ambient-glow grid min-h-dvh place-items-center p-6">
      <Card className="w-full max-w-lg animate-rise">
        <CardContent className="flex flex-col gap-5 p-8">
          <Logo />
          <h1 className="text-2xl font-semibold">Conecte o Supabase para começar</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            O CONTENT OS ainda não encontrou as variáveis de ambiente do Supabase. Copie o arquivo{' '}
            <code className="rounded bg-surface-raised px-1.5 py-0.5 text-foreground">.env.example</code> para{' '}
            <code className="rounded bg-surface-raised px-1.5 py-0.5 text-foreground">apps/web/.env.local</code> e preencha:
          </p>
          <pre className="overflow-x-auto rounded-xl bg-surface-sunken p-4 text-xs leading-relaxed text-muted-foreground ring-1 ring-border">
{`NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
SUPABASE_SECRET_KEY=...   # somente servidor`}
          </pre>
          <p className="text-sm text-muted-foreground">
            Em desenvolvimento local, rode <code className="text-foreground">pnpm db:start</code> e use os valores exibidos.
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
