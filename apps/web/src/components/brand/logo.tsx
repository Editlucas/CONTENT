import { cn } from '@content-os/ui';

/** Marca do CONTENT OS: monograma em pílula + wordmark geométrico. */
export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span
        aria-hidden
        className="relative grid size-8 place-items-center rounded-[10px] bg-accent text-accent-foreground shadow-[0_6px_20px_-8px_var(--accent)]"
      >
        <span className="font-display text-[13px] leading-none font-bold tracking-tighter">C/</span>
      </span>
      {compact ? (
        <span className="sr-only">CONTENT OS</span>
      ) : (
        <span className="font-display text-[15px] font-semibold tracking-[0.14em]">
          CONTENT<span className="text-accent"> OS</span>
        </span>
      )}
    </span>
  );
}
