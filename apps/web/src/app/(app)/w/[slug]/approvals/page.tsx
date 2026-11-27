import type { Metadata } from 'next';
import { ModulePlaceholder } from '@/components/module-placeholder';
import { requireModule } from '@/lib/module-access';

export const metadata: Metadata = { title: 'Approval Center' };

export default async function Page({ params }: PageProps<'/w/[slug]/approvals'>) {
  await requireModule((await params).slug, 'approvals');
  return (
    <ModulePlaceholder
      moduleKey="approvals"
      ready={['Pedidos de aprovação ligados à versão do conteúdo', 'Clientes aprovam ou pedem ajustes com justificativa obrigatória', 'Somente um pedido pendente por conteúdo']}
      next={['Fila de aprovações com pré-visualização', 'Comentários e histórico de decisões', 'Notificações para autores']}
    />
  );
}
