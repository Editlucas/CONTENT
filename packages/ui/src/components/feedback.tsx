import * as React from 'react';
import { cn } from '../lib/utils';

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden
      className={cn(
        'animate-shimmer rounded-xl bg-[linear-gradient(90deg,var(--surface)_0%,var(--surface-raised)_50%,var(--surface)_100%)] bg-[length:200%_100%]',
        className,
      )}
      {...props}
    />
  );
}

/** Estado vazio útil: explica o que é e qual o próximo passo. */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-12 text-center', className)}>
      {icon ? (
        <div className="mb-5 grid size-14 place-items-center rounded-2xl bg-surface-raised text-muted-foreground ring-1 ring-border [&_svg]:size-6">
          {icon}
        </div>
      ) : null}
      <p className="font-display text-base font-semibold">{title}</p>
      {description ? <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p> : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'h-11 w-full appearance-none rounded-xl bg-surface-sunken bg-[url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%2212%22%20height%3D%2212%22%20fill%3D%22none%22%20stroke%3D%22%239aa0ac%22%20stroke-width%3D%222%22%3E%3Cpath%20d%3D%22M3%204.5l3%203%203-3%22/%3E%3C/svg%3E")] bg-[position:right_14px_center] bg-no-repeat px-4 pr-10 text-sm text-foreground ring-1 ring-border',
        'focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        className,
      )}
      {...props}
    />
  );
}
