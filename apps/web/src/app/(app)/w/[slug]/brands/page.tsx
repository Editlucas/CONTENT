import type { Metadata } from 'next';
import { ModulePlaceholder } from '@/components/module-placeholder';
import { requireModule } from '@/lib/module-access';

export const metadata: Metadata = { title: 'Brand Center' };

export default async function Page({ params }: PageProps<'/w/[slug]/brands'>) {
  await requireModule((await params).slug, 'brands');
  return (
    <ModulePlaceholder
      moduleKey="brands"
      ready={['Marcas por workspace com cor, site e descrição', 'Diretrizes: tom de voz, público, pilares, faça/não faça e hashtags', 'Ativos da marca vinculados à biblioteca de mídia']}
      next={['Cadastro e edição de marcas', 'Editor de diretrizes', 'Upload de logotipos e referências']}
    />
  );
}
