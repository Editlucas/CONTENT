'use client';

import { Menu } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@content-os/ui/sheet';
import { Logo } from '@/components/brand/logo';
import { BrandSwitcher } from './brand-switcher';
import { SidebarNav } from './sidebar-nav';
import type { ShellProps } from './types';
import { UserMenu } from './user-menu';
import { WorkspaceSwitcher } from './workspace-switcher';

function SidebarBody(props: ShellProps & { onNavigate?: () => void }) {
  return (
    <>
      <div className="flex flex-col gap-5 px-4 pt-5">
        <Link href={`/w/${props.workspace.slug}` as never} className="w-fit rounded-lg px-1" onClick={props.onNavigate}>
          <Logo />
        </Link>
        <WorkspaceSwitcher current={props.workspace} workspaces={props.workspaces} />
      </div>
      <div className="scrollbar-thin mt-6 flex-1 overflow-y-auto px-3 pb-6">
        <SidebarNav nav={props.nav} onNavigate={props.onNavigate} />
      </div>
      <div className="border-t border-border/60 p-3">
        <UserMenu {...props.user} />
      </div>
    </>
  );
}

export function AppShell({ children, ...props }: ShellProps & { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-border/60 bg-background-deep/60 lg:flex">
        <SidebarBody {...props} />
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border/40 bg-background/70 px-4 backdrop-blur-xl sm:px-8">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              aria-label="Abrir menu"
              className="grid size-10 place-items-center rounded-full text-muted-foreground ring-1 ring-border hover:bg-surface-raised lg:hidden"
            >
              <Menu className="size-5" />
            </SheetTrigger>
            <SheetContent>
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <SidebarBody {...props} onNavigate={() => setOpen(false)} />
            </SheetContent>
          </Sheet>
          <span className="truncate text-sm text-subtle-foreground lg:hidden">{props.workspace.name}</span>
          <div className="ml-auto">
            <BrandSwitcher slug={props.workspace.slug} brands={props.brands} activeId={props.activeBrandId} />
          </div>
        </header>
        <main id="conteudo" className="flex-1 px-4 py-8 sm:px-8 lg:px-10">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
