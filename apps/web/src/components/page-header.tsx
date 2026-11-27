import { Badge } from '@content-os/ui';
import type { ModuleStatus } from '@/lib/navigation';

export function PageHeader({
  title,
  description,
  status,
  actions,
  eyebrow,
}: {
  title: string;
  description?: React.ReactNode;
  status?: ModuleStatus;
  actions?: React.ReactNode;
  eyebrow?: React.ReactNode;
}) {
  return (
    <header className="mb-8 flex animate-rise flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow ? <div className="mb-3 text-sm text-muted-foreground">{eyebrow}</div> : null}
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-semibold sm:text-[34px]">{title}</h1>
          {status === 'development' ? (
            <Badge tone="warning" dot>
              Em desenvolvimento
            </Badge>
          ) : status === 'partial' ? (
            <Badge tone="info" dot>
              Parcial
            </Badge>
          ) : null}
        </div>
        {description ? <p className="mt-2 max-w-2xl text-[15px] text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </header>
  );
}
