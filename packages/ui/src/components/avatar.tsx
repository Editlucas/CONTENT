import { cn } from '../lib/utils';

export function initials(name: string | null | undefined): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? (parts.at(-1)?.[0] ?? '') : '')).toUpperCase();
}

/** Avatar circular com iniciais (imagens de perfil chegam com o upload de mídia). */
export function Avatar({
  name,
  className,
  tone = 'neutral',
}: {
  name: string | null | undefined;
  className?: string;
  tone?: 'neutral' | 'accent' | 'inverse';
}) {
  const tones = {
    neutral: 'bg-surface-raised text-foreground ring-1 ring-border',
    accent: 'bg-accent text-accent-foreground',
    inverse: 'bg-foreground text-background',
  };
  return (
    <span
      aria-hidden
      className={cn('grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold', tones[tone], className)}
    >
      {initials(name)}
    </span>
  );
}
