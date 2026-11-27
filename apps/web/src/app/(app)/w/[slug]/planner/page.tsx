import type { Metadata } from 'next';
import { ModulePlaceholder } from '@/components/module-placeholder';
import { requireModule } from '@/lib/module-access';

export const metadata: Metadata = { title: 'Content Planner' };

export default async function Page({ params }: PageProps<'/w/[slug]/planner'>) {
  await requireModule((await params).slug, 'planner');
  return (
    <ModulePlaceholder
      moduleKey="planner"
      ready={['Tabelas de conteúdos e versões, com histórico automático a cada edição', 'Fluxo de status (ideia → rascunho → revisão → aprovado → agendado) protegido no banco', 'Permissões: criadores editam apenas os próprios conteúdos']}
      next={['Calendário mensal e semanal', 'Editor de conteúdo com formatos por rede', 'Filtros por marca, status e campanha']}
    />
  );
}
