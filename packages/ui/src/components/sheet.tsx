'use client';

import { Dialog as Primitive } from 'radix-ui';
import * as React from 'react';
import { cn } from '../lib/utils';

export const Sheet = Primitive.Root;
export const SheetTrigger = Primitive.Trigger;
export const SheetClose = Primitive.Close;
export const SheetTitle = Primitive.Title;

/** Painel lateral (navegação mobile). */
export function SheetContent({ className, children, ...props }: React.ComponentProps<typeof Primitive.Content>) {
  return (
    <Primitive.Portal>
      <Primitive.Overlay className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm data-[state=open]:animate-fade-in" />
      <Primitive.Content
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-[min(320px,88vw)] flex-col bg-background ring-1 ring-glass-border',
          'data-[state=open]:animate-rise focus:outline-none',
          className,
        )}
        {...props}
      >
        {children}
      </Primitive.Content>
    </Primitive.Portal>
  );
}

export function Dialog(props: React.ComponentProps<typeof Primitive.Root>) {
  return <Primitive.Root {...props} />;
}
export const DialogTrigger = Primitive.Trigger;
export const DialogClose = Primitive.Close;

export function DialogContent({
  className,
  children,
  title,
  description,
  ...props
}: React.ComponentProps<typeof Primitive.Content> & { title: string; description?: string }) {
  return (
    <Primitive.Portal>
      <Primitive.Overlay className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm data-[state=open]:animate-fade-in" />
      <Primitive.Content
        className={cn(
          'fixed top-1/2 left-1/2 z-50 w-[min(480px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-3xl bg-surface p-6 shadow-float ring-1 ring-glass-border',
          'data-[state=open]:animate-fade-in focus:outline-none',
          className,
        )}
        {...props}
      >
        <Primitive.Title className="font-display text-lg font-semibold">{title}</Primitive.Title>
        {description ? (
          <Primitive.Description className="mt-1.5 text-sm text-muted-foreground">{description}</Primitive.Description>
        ) : (
          <Primitive.Description className="sr-only">{title}</Primitive.Description>
        )}
        <div className="mt-5">{children}</div>
      </Primitive.Content>
    </Primitive.Portal>
  );
}
