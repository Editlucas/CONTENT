'use client';

import { RotateCcw } from 'lucide-react';
import { Button, Card, CardContent } from '@content-os/ui';

export default function WorkspaceError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <Card className="mx-auto mt-12 max-w-lg animate-rise">
      <CardContent className="flex flex-col items-center gap-4 p-10 text-center">
        <p className="font-display text-xl font-semibold">Algo deu errado</p>
        <p className="text-sm text-muted-foreground">
          Não foi possível carregar esta página. Verifique sua conexão e tente novamente.
        </p>
        <Button variant="secondary" onClick={reset}>
          <RotateCcw /> Tentar novamente
        </Button>
      </CardContent>
    </Card>
  );
}
