import type { Metadata } from 'next';
import { ModulePlaceholder } from '@/components/module-placeholder';
import { requireModule } from '@/lib/module-access';

export const metadata: Metadata = { title: 'Plano e cobrança' };

export default async function Page({ params }: PageProps<'/w/[slug]/billing'>) {
  await requireModule((await params).slug, 'billing');
  return (
    <ModulePlaceholder
      moduleKey="billing"
      ready={['Planos Free, Pro e Agency com limites de membros, marcas, contas e IA', 'Assinatura por workspace — alterável apenas pelo servidor']}
      next={['Integração com provedor de pagamento (ex.: Stripe)', 'Página de upgrade e histórico de faturas', 'Medidores de consumo']}
    />
  );
}
