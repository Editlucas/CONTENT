import type { Metadata } from 'next';
import { ModulePlaceholder } from '@/components/module-placeholder';
import { requireModule } from '@/lib/module-access';

export const metadata: Metadata = { title: 'AI Studio' };

export default async function Page({ params }: PageProps<'/w/[slug]/ai-studio'>) {
  await requireModule((await params).slug, 'ai');
  return (
    <ModulePlaceholder
      moduleKey="ai"
      ready={['Registro de gerações e consumo mensal por workspace', 'Limite de gerações por plano (Free, Pro, Agency)', 'Camada independente de fornecedor de IA (pacote ai-engine)']}
      next={['Configurar um provedor de IA (chave de API no servidor)', 'Geração de legendas, roteiros e ideias com o contexto da marca', 'Histórico de gerações']}
    />
  );
}
