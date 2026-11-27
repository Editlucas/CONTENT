'use client';

import { Plus } from 'lucide-react';
import { Button } from '@content-os/ui';
import { Dialog, DialogContent, DialogTrigger } from '@content-os/ui/sheet';
import { createBrand } from './actions';
import { BrandForm } from './brand-form';

export function CreateBrandDialog({ workspaceSlug }: { workspaceSlug: string }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="light">
          <Plus /> Nova marca
        </Button>
      </DialogTrigger>
      <DialogContent title="Nova marca" description="Você poderá completar as diretrizes em seguida.">
        <BrandForm workspaceSlug={workspaceSlug} action={createBrand} submitLabel="Criar marca" />
      </DialogContent>
    </Dialog>
  );
}
