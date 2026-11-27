import type { Permission } from '@content-os/permissions';

/**
 * Status de cada módulo, exibido na interface:
 *  - live: funcional com backend real
 *  - partial: parte funcional, parte em construção (indicado na página)
 *  - development: em desenvolvimento — página informa o que está pronto
 */
export type ModuleStatus = 'live' | 'partial' | 'development';

export type IconName =
  | 'dashboard' | 'planner' | 'ai' | 'brand' | 'media' | 'campaigns'
  | 'publishing' | 'approvals' | 'social' | 'analytics' | 'team' | 'settings' | 'billing';

export interface NavItem {
  key: string;
  label: string;
  /** Segmento após /w/[slug] ('' = dashboard). */
  segment: string;
  icon: IconName;
  permission: Permission;
  status: ModuleStatus;
  description: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAVIGATION: NavGroup[] = [
  {
    label: 'Visão geral',
    items: [
      { key: 'dashboard', label: 'Dashboard', segment: '', icon: 'dashboard', permission: 'content.view', status: 'live',
        description: 'Resumo do workspace: produção, aprovações e publicações.' },
    ],
  },
  {
    label: 'Criar',
    items: [
      { key: 'planner', label: 'Content Planner', segment: 'planner', icon: 'planner', permission: 'content.view', status: 'development',
        description: 'Calendário editorial, ideias e produção de conteúdo por marca.' },
      { key: 'ai', label: 'AI Studio', segment: 'ai-studio', icon: 'ai', permission: 'ai.use', status: 'development',
        description: 'Legendas, roteiros, ideias e campanhas com o contexto de cada marca.' },
      { key: 'brands', label: 'Brand Center', segment: 'brands', icon: 'brand', permission: 'brands.view', status: 'development',
        description: 'Identidade, tom de voz, pilares e ativos de cada marca.' },
      { key: 'media', label: 'Media Library', segment: 'media', icon: 'media', permission: 'media.view', status: 'development',
        description: 'Biblioteca de imagens, vídeos e documentos do workspace.' },
    ],
  },
  {
    label: 'Distribuir',
    items: [
      { key: 'campaigns', label: 'Campaign Manager', segment: 'campaigns', icon: 'campaigns', permission: 'campaigns.view', status: 'development',
        description: 'Campanhas com objetivos, período e conteúdos vinculados.' },
      { key: 'approvals', label: 'Approval Center', segment: 'approvals', icon: 'approvals', permission: 'content.view', status: 'development',
        description: 'Revisão e aprovação de conteúdos pela equipe e por clientes.' },
      { key: 'publishing', label: 'Publishing Center', segment: 'publishing', icon: 'publishing', permission: 'publishing.view', status: 'development',
        description: 'Agendamentos e status de cada publicação, por rede social.' },
      { key: 'social', label: 'Social Connect', segment: 'social', icon: 'social', permission: 'social.view', status: 'development',
        description: 'Conexão oficial (OAuth) com Instagram, Facebook, TikTok, YouTube e LinkedIn.' },
    ],
  },
  {
    label: 'Medir',
    items: [
      { key: 'analytics', label: 'Analytics', segment: 'analytics', icon: 'analytics', permission: 'analytics.view', status: 'development',
        description: 'Métricas coletadas das APIs oficiais das redes conectadas.' },
    ],
  },
  {
    label: 'Workspace',
    items: [
      { key: 'team', label: 'Equipe', segment: 'team', icon: 'team', permission: 'members.view', status: 'live',
        description: 'Membros, papéis e convites.' },
      { key: 'settings', label: 'Configurações', segment: 'settings', icon: 'settings', permission: 'workspace.update', status: 'development',
        description: 'Dados do workspace e preferências.' },
      { key: 'billing', label: 'Plano e cobrança', segment: 'billing', icon: 'billing', permission: 'billing.view', status: 'development',
        description: 'Plano atual, limites e consumo.' },
    ],
  },
];

export const ALL_NAV_ITEMS = NAVIGATION.flatMap((g) => g.items);

export function navItem(key: string): NavItem {
  const item = ALL_NAV_ITEMS.find((i) => i.key === key);
  if (!item) throw new Error(`Módulo desconhecido: ${key}`);
  return item;
}

export function workspaceHref(slug: string, segment = ''): string {
  return segment ? `/w/${slug}/${segment}` : `/w/${slug}`;
}
