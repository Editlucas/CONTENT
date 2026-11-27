import * as React from 'react';
import { cn } from '../lib/utils';

const tones = {
  danger: 'bg-danger/10 text-danger ring-danger/25',
  success: 'bg-accent-muted text-accent ring-accent/25',
  info: 'bg-info/10 text-info ring-info/25',
  warning: 'bg-warning/10 text-warning ring-warning/25',
} as const;

export function Alert({
  tone = 'info',
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { tone?: keyof typeof tones }) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn('animate-rise rounded-xl px-4 py-3 text-sm ring-1', tones[tone], className)}
      {...props}
    />
  );
}
