import type { Metadata } from 'next';
import { ModulePlaceholder } from '@/components/module-placeholder';
import { requireModule } from '@/lib/module-access';

export const metadata: Metadata = { title: 'Campaign Manager' };

export default async function Page({ params }: PageProps<'/w/[slug]/campaigns'>) {
  await requireModule((await params).slug, 'campaigns');
  return (
    <ModulePlaceholder
      moduleKey="campaigns"
      ready={['Campanhas por marca com objetivo, status e período', 'Vínculo de conteúdos às campanhas', 'Validação de datas no banco']}
      next={['Criação e edição de campanhas', 'Linha do tempo da campanha', 'Resultados agregados (após Analytics)']}
    />
  );
}
