import { Construction } from 'lucide-react';
import { Card, CardContent } from '@content-os/ui';
import { PageHeader } from '@/components/page-header';
import { navItem } from '@/lib/navigation';

/**
 * Página de módulo ainda sem interface funcional. Mostra honestamente o que
 * já existe (ex.: tabelas, RLS, contratos) e o que falta — sem dados fictícios.
 */
export function ModulePlaceholder({
  moduleKey,
  ready,
  next,
}: {
  moduleKey: string;
  ready: string[];
  next: string[];
}) {
  const item = navItem(moduleKey);
  return (
    <>
      <PageHeader title={item.label} description={item.description} status={item.status} />
      <Card className="animate-rise [animation-delay:60ms]">
        <CardContent className="grid gap-8 p-8 md:grid-cols-[auto_1fr_1fr]">
          <div className="grid size-14 place-items-center rounded-2xl bg-warning/12 text-warning ring-1 ring-warning/25">
            <Construction className="size-6" />
          </div>
          <div>
            <p className="font-display text-sm font-semibold">Já está pronto</p>
            <ul className="mt-3 flex flex-col gap-2 text-sm text-muted-foreground">
              {ready.map((r) => (
                <li key={r} className="flex gap-2">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
                  {r}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-display text-sm font-semibold">Próximos passos</p>
            <ul className="mt-3 flex flex-col gap-2 text-sm text-muted-foreground">
              {next.map((n) => (
                <li key={n} className="flex gap-2">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-border-strong" />
                  {n}
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
