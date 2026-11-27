'use client';

import { Plus } from 'lucide-react';
import { Button } from '@content-os/ui';
import { Dialog, DialogContent, DialogTrigger } from '@content-os/ui/sheet';
import { createCampaign } from './actions';
import { CampaignForm } from './campaign-form';

export function CreateCampaignDialog({ workspaceSlug, brands, defaultBrandId }: { workspaceSlug: string; brands: { id: string; name: string }[]; defaultBrandId: string }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="light"><Plus /> Nova campanha</Button>
      </DialogTrigger>
      <DialogContent title="Nova campanha" className="w-[min(560px,calc(100vw-32px))]">
        <CampaignForm
          workspaceSlug={workspaceSlug}
          brands={brands}
          action={createCampaign}
          submitLabel="Criar campanha"
          initial={{ brandId: defaultBrandId, name: '', objective: '', status: 'planning', startsOn: '', endsOn: '' }}
        />
      </DialogContent>
    </Dialog>
  );
}
