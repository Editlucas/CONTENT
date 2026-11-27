'use client';

import { useFormStatus } from 'react-dom';
import { Button, type ButtonProps } from '@content-os/ui';

/** Botão de envio que pede confirmação antes de ações destrutivas. */
export function ConfirmSubmit({ message, children, ...props }: ButtonProps & { message: string }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      loading={pending}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
      {...props}
    >
      {children}
    </Button>
  );
}
