import type { Metadata } from 'next';
import { ModulePlaceholder } from '@/components/module-placeholder';
import { requireModule } from '@/lib/module-access';

export const metadata: Metadata = { title: 'Analytics' };

export default async function Page({ params }: PageProps<'/w/[slug]/analytics'>) {
  await requireModule((await params).slug, 'analytics');
  return (
    <ModulePlaceholder
      moduleKey="analytics"
      ready={['Snapshots de métricas por conta e por publicação, com origem registrada', 'Acesso para analistas e clientes']}
      next={['Coleta via APIs oficiais (após Social Connect)', 'Gráficos por período, rede e campanha', 'Exportação de relatórios']}
    />
  );
}
