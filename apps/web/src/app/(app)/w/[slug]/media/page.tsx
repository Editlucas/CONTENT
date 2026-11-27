import type { Metadata } from 'next';
import { ModulePlaceholder } from '@/components/module-placeholder';
import { requireModule } from '@/lib/module-access';

export const metadata: Metadata = { title: 'Media Library' };

export default async function Page({ params }: PageProps<'/w/[slug]/media'>) {
  await requireModule((await params).slug, 'media');
  return (
    <ModulePlaceholder
      moduleKey="media"
      ready={['Bucket privado por workspace com políticas de acesso por papel', 'Metadados de arquivos (tipo, tamanho, dimensões, checksum)', 'Limite de 500 MB por arquivo e tipos permitidos']}
      next={['Upload com arrastar e soltar', 'Galeria com filtros por marca e tipo', 'Vínculo de mídia aos conteúdos']}
    />
  );
}
