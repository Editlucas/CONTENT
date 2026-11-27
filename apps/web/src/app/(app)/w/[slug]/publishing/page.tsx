import type { Metadata } from 'next';
import { ModulePlaceholder } from '@/components/module-placeholder';
import { requireModule } from '@/lib/module-access';

export const metadata: Metadata = { title: 'Publishing Center' };

export default async function Page({ params }: PageProps<'/w/[slug]/publishing'>) {
  await requireModule((await params).slug, 'publishing');
  return (
    <ModulePlaceholder
      moduleKey="publishing"
      ready={['Uma publicação por rede, com status independente', 'Fila com tentativas controladas e chave de idempotência', 'Reconciliação quando o resultado de um envio é incerto']}
      next={['Agendamento a partir de conteúdos aprovados', 'Linha do tempo de cada envio', 'Worker de publicação conectado às APIs oficiais']}
    />
  );
}
