import type { Metadata } from 'next';
import { ModulePlaceholder } from '@/components/module-placeholder';
import { requireModule } from '@/lib/module-access';

export const metadata: Metadata = { title: 'Social Connect' };

export default async function Page({ params }: PageProps<'/w/[slug]/social'>) {
  await requireModule((await params).slug, 'social');
  return (
    <ModulePlaceholder
      moduleKey="social"
      ready={['Armazenamento de contas e tokens cifrados fora do alcance do navegador', 'Somente proprietários e administradores conectam contas', 'Contratos de conectores para Instagram, Facebook, TikTok, YouTube e LinkedIn']}
      next={['Cadastrar os apps oficiais em cada plataforma (exige aprovação delas)', 'Fluxo OAuth de conexão', 'Renovação automática de tokens']}
    />
  );
}
