'use client';

import { useFormStatus } from 'react-dom';
import { Button, type ButtonProps } from '@content-os/ui';

/** Botão de envio que reflete o estado pendente do formulário. */
export function SubmitButton({ children, ...props }: ButtonProps) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" loading={pending} {...props}>
      {children}
    </Button>
  );
}
