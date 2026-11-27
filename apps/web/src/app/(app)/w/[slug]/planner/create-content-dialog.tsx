'use client';

import { Plus } from 'lucide-react';
import { Button } from '@content-os/ui';
import { Dialog, DialogContent, DialogTrigger } from '@content-os/ui/sheet';
import { createContent } from './actions';
import { ContentForm } from './content-form';

export function CreateContentDialog({
  workspaceSlug,
  brands,
  defaultBrandId,
  defaultPlannedFor = '',
  trigger,
}: {
  workspaceSlug: string;
  brands: { id: string; name: string }[];
  defaultBrandId: string;
  defaultPlannedFor?: string;
  trigger?: React.ReactNode;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button variant="light">
            <Plus /> Novo conteúdo
          </Button>
        )}
      </DialogTrigger>
      <DialogContent title="Novo conteúdo" className="w-[min(640px,calc(100vw-32px))]">
        <ContentForm
          workspaceSlug={workspaceSlug}
          brands={brands}
          action={createContent}
          submitLabel="Criar conteúdo"
          allowIdea
          initial={{ brandId: defaultBrandId, title: '', body: '', format: 'post', platforms: [], plannedFor: defaultPlannedFor }}
        />
      </DialogContent>
    </Dialog>
  );
}
