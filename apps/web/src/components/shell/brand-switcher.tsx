'use client';

import { Check, ChevronDown, Layers } from 'lucide-react';
import Link from 'next/link';
import { useTransition } from 'react';
import { cn } from '@content-os/ui';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@content-os/ui/dropdown-menu';
import { selectBrand } from '@/app/(app)/w/[slug]/actions';
import type { ShellBrand } from './types';

/** Seletor de marca em pílula. A cor da marca vira a cor ambiente do app. */
export function BrandSwitcher({ slug, brands, activeId }: { slug: string; brands: ShellBrand[]; activeId: string | null }) {
  const [pending, start] = useTransition();
  const active = brands.find((b) => b.id === activeId) ?? null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          'glass flex h-10 items-center gap-2.5 rounded-full pr-3 pl-1.5 text-sm font-medium transition-all hover:bg-surface-raised',
          pending && 'opacity-60',
        )}
      >
        <span
          className="grid size-7 place-items-center rounded-full ring-1 ring-white/10"
          style={{ background: active?.color ?? 'var(--surface-raised)' }}
        >
          {active ? null : <Layers className="size-3.5 text-muted-foreground" />}
        </span>
        <span className="max-w-40 truncate">{active?.name ?? 'Todas as marcas'}</span>
        <ChevronDown className="size-4 text-subtle-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Marca ativa</DropdownMenuLabel>
        <DropdownMenuItem onSelect={() => start(() => selectBrand(slug, null))}>
          <Layers />
          <span className="flex-1">Todas as marcas</span>
          {!active ? <Check className="!text-accent" /> : null}
        </DropdownMenuItem>
        {brands.map((b) => (
          <DropdownMenuItem key={b.id} onSelect={() => start(() => selectBrand(slug, b.id))}>
            <span className="size-4 rounded-full ring-1 ring-white/10" style={{ background: b.color ?? 'var(--surface-raised)' }} />
            <span className="flex-1 truncate">{b.name}</span>
            {b.id === activeId ? <Check className="!text-accent" /> : null}
          </DropdownMenuItem>
        ))}
        {brands.length === 0 ? (
          <p className="px-3 py-2 text-xs text-subtle-foreground">Nenhuma marca cadastrada.</p>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={`/w/${slug}/brands` as never}>Gerenciar marcas</Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
