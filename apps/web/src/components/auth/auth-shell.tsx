import Link from 'next/link';
import { Logo } from '@/components/brand/logo';

const STAGES = ['Planejar', 'Criar', 'Aprovar', 'Publicar', 'Analisar'] as const;
const NETWORKS = ['IG', 'FB', 'TT', 'YT', 'IN'] as const;
const PIPELINE = [
  { label: 'Rascunho', tone: 'bg-surface-raised text-muted-foreground' },
  { label: 'Em revisão', tone: 'bg-warning/15 text-warning' },
  { label: 'Aprovado', tone: 'bg-info/15 text-info' },
  { label: 'Agendado', tone: 'bg-accent text-accent-foreground' },
] as const;

/**
 * Layout das telas de autenticação. O painel visual é ilustrativo do fluxo do
 * produto — não exibe dados nem métricas.
 */
export function AuthShell({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="ambient-glow grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link href="/" className="w-fit rounded-lg">
          <Logo />
        </Link>
        <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <div className="animate-rise">
            <h1 className="text-[32px] leading-[1.1] font-semibold">{title}</h1>
            {description ? <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{description}</p> : null}
          </div>
          <div className="mt-8 animate-rise [animation-delay:80ms]">{children}</div>
          {footer ? <div className="mt-8 text-sm text-muted-foreground">{footer}</div> : null}
        </main>
        <p className="text-xs text-subtle-foreground">© {new Date().getFullYear()} CONTENT OS</p>
      </div>

      <aside aria-hidden className="relative hidden overflow-hidden p-4 lg:block">
        <div className="relative flex h-full flex-col overflow-hidden rounded-[32px] bg-surface-sunken ring-1 ring-glass-border">
          <div className="pointer-events-none absolute -top-40 -right-32 size-[560px] rounded-full bg-accent/20 blur-[120px]" />
          <div className="pointer-events-none absolute -bottom-48 -left-24 size-[420px] rounded-full bg-accent/8 blur-[100px]" />

          <nav className="glass relative mx-auto mt-8 flex w-fit items-center gap-1 rounded-full p-1.5">
            {STAGES.map((stage, i) => (
              <span
                key={stage}
                className={
                  i === 1
                    ? 'rounded-full bg-foreground px-4 py-1.5 text-xs font-medium text-background'
                    : 'px-3.5 py-1.5 text-xs font-medium tracking-wide text-muted-foreground'
                }
              >
                {stage}
              </span>
            ))}
          </nav>

          <div className="relative flex flex-1 flex-col justify-center px-14">
            <p className="font-display text-[56px] leading-[1.02] font-semibold tracking-tight text-balance xl:text-[68px]">
              Seu conteúdo.
              <br />
              <span className="text-accent">Em um só fluxo.</span>
            </p>
            <p className="mt-6 max-w-md text-[15px] leading-relaxed text-muted-foreground">
              Do briefing à publicação: marcas, calendário, aprovações e redes sociais organizados por workspace.
            </p>

            <div className="mt-12 flex items-end gap-6">
              <div className="glass w-80 animate-float rounded-3xl p-5 shadow-float">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium tracking-wide text-muted-foreground">Fluxo de aprovação</span>
                  <span className="size-2 rounded-full bg-accent" />
                </div>
                <ol className="mt-4 flex flex-col gap-2">
                  {PIPELINE.map((step) => (
                    <li key={step.label} className="flex items-center justify-between rounded-2xl bg-background/40 px-3 py-2.5">
                      <span className="h-2 w-24 rounded-full bg-foreground/10" />
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${step.tone}`}>{step.label}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="flex flex-col gap-3 pb-2">
                <span className="text-xs font-medium tracking-wide text-muted-foreground">Uma publicação por rede</span>
                <div className="flex gap-2">
                  {NETWORKS.map((n, i) => (
                    <span
                      key={n}
                      className={
                        i === 0
                          ? 'grid size-10 place-items-center rounded-full bg-foreground text-[11px] font-semibold text-background'
                          : 'grid size-10 place-items-center rounded-full bg-surface-raised text-[11px] font-semibold text-muted-foreground ring-1 ring-border'
                      }
                    >
                      {n}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
