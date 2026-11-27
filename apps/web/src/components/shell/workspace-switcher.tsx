'use client';

import { Check, ChevronsUpDown, Plus } from 'lucide-react';
import Link from 'next/link';
import { Avatar } from '@content-os/ui';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@content-os/ui/dropdown-menu';
import type { ShellWorkspace } from './types';

export function WorkspaceSwitcher({ current, workspaces }: { current: ShellWorkspace; workspaces: ShellWorkspace[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex w-full items-center gap-3 rounded-2xl bg-surface p-2 pr-3 text-left ring-1 ring-glass-border transition-colors hover:bg-surface-raised">
        <Avatar name={current.name} tone="accent" className="size-8 rounded-xl" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{current.name}</span>
          <span className="block truncate text-xs text-subtle-foreground">Workspace</span>
        </span>
        <ChevronsUpDown className="size-4 text-subtle-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-[var(--radix-dropdown-menu-trigger-width)]">
        <DropdownMenuLabel>Seus workspaces</DropdownMenuLabel>
        {workspaces.map((ws) => (
          <DropdownMenuItem key={ws.slug} asChild>
            <Link href={`/w/${ws.slug}` as never}>
              <Avatar name={ws.name} className="size-6 rounded-lg text-[10px]" />
              <span className="flex-1 truncate">{ws.name}</span>
              {ws.slug === current.slug ? <Check className="!text-accent" /> : null}
            </Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/onboarding">
            <Plus />
            Novo workspace
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
