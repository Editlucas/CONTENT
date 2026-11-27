import * as React from 'react';
import { cn } from '../lib/utils';

export function Input({ className, type = 'text', ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      type={type}
      className={cn(
        'h-11 w-full rounded-xl bg-surface-sunken px-4 text-sm text-foreground ring-1 ring-border transition-all duration-300',
        'placeholder:text-subtle-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        'aria-invalid:ring-danger/60 disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'min-h-24 w-full rounded-xl bg-surface-sunken px-4 py-3 text-sm text-foreground ring-1 ring-border transition-all duration-300',
        'placeholder:text-subtle-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        'aria-invalid:ring-danger/60',
        className,
      )}
      {...props}
    />
  );
}

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn('text-xs font-medium tracking-wide text-muted-foreground', className)} {...props} />;
}

interface FieldProps {
  label: string;
  htmlFor: string;
  error?: string | string[] | undefined;
  hint?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/** Campo com rótulo, dica e mensagem de erro acessível. */
export function Field({ label, htmlFor, error, hint, children, className }: FieldProps) {
  const message = Array.isArray(error) ? error[0] : error;
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor={htmlFor}>{label}</Label>
        {hint ? <span className="text-xs text-subtle-foreground">{hint}</span> : null}
      </div>
      {children}
      {message ? (
        <p id={`${htmlFor}-error`} role="alert" className="animate-fade-in text-xs text-danger">
          {message}
        </p>
      ) : null}
    </div>
  );
}
