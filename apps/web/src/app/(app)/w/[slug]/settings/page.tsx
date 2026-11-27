import type { Metadata } from 'next';
import { ModulePlaceholder } from '@/components/module-placeholder';
import { requireModule } from '@/lib/module-access';

export const metadata: Metadata = { title: 'Configurações' };

export default async function Page({ params }: PageProps<'/w/[slug]/settings'>) {
  await requireModule((await params).slug, 'settings');
  return (
    <ModulePlaceholder
      moduleKey="settings"
      ready={['Nome e endereço do workspace editáveis por proprietários e administradores', 'Registro de auditoria das alterações']}
      next={['Formulário de dados do workspace', 'Preferências de fuso horário e idioma', 'Exclusão do workspace (proprietário)']}
    />
  );
}
