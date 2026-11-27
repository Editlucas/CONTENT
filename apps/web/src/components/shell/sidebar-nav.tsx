'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@content-os/ui';
import { NAV_ICONS } from './icons';
import type { ShellNavGroup } from './types';

export function SidebarNav({ nav, onNavigate }: { nav: ShellNavGroup[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Módulos" className="flex flex-col gap-6">
      {nav.map((group) => (
        <div key={group.label} className="flex flex-col gap-1">
          <p className="px-3 pb-1 text-[11px] font-medium tracking-[0.12em] text-subtle-foreground uppercase">
            {group.label}
          </p>
          {group.items.map((item) => {
            const Icon = NAV_ICONS[item.icon];
            const isRoot = item.href.split('/').length === 3;
            const active = isRoot ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.key}
                href={item.href as never}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'group flex h-10 items-center gap-3 rounded-full px-3 text-sm font-medium transition-all duration-300 ease-(--ease-premium)',
                  active
                    ? 'bg-foreground text-background shadow-[0_8px_24px_-12px_rgb(255_255_255/0.35)]'
                    : 'text-muted-foreground hover:bg-surface-raised hover:text-foreground',
                )}
              >
                <Icon className={cn('size-[18px] shrink-0', active ? 'text-background' : 'text-subtle-foreground group-hover:text-foreground')} />
                <span className="truncate">{item.label}</span>
                {item.status === 'development' ? (
                  <span
                    title="Em desenvolvimento"
                    className={cn('ml-auto size-1.5 shrink-0 rounded-full', active ? 'bg-background/40' : 'bg-warning/70')}
                  />
                ) : null}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
