import type { WorkspaceRole } from '@content-os/types';

/**
 * Matriz de permissões do CONTENT OS.
 *
 * IMPORTANTE: esta matriz controla a EXPERIÊNCIA (o que a UI mostra/habilita).
 * A SEGURANÇA real é garantida pelas políticas RLS em supabase/migrations, que
 * replicam estas regras. O teste `parity.test.ts` falha se as duas divergirem.
 */
export const PERMISSIONS = {
  'workspace.update': ['owner', 'admin'],
  'workspace.delete': ['owner'],
  'billing.manage': ['owner'],
  'billing.view': ['owner', 'admin'],
  'members.view': ['owner', 'admin', 'editor', 'creator', 'analyst', 'client'],
  'members.invite': ['owner', 'admin'],
  'members.manage': ['owner', 'admin'],
  'brands.view': ['owner', 'admin', 'editor', 'creator', 'analyst', 'client'],
  'brands.manage': ['owner', 'admin', 'editor'],
  'content.view': ['owner', 'admin', 'editor', 'creator', 'analyst', 'client'],
  'content.create': ['owner', 'admin', 'editor', 'creator'],
  'content.edit_any': ['owner', 'admin', 'editor'],
  'content.edit_own': ['owner', 'admin', 'editor', 'creator'],
  'content.delete': ['owner', 'admin', 'editor'],
  'content.approve': ['owner', 'admin', 'editor', 'client'],
  'campaigns.view': ['owner', 'admin', 'editor', 'creator', 'analyst'],
  'campaigns.manage': ['owner', 'admin', 'editor'],
  'media.view': ['owner', 'admin', 'editor', 'creator', 'analyst'],
  'media.upload': ['owner', 'admin', 'editor', 'creator'],
  'media.delete': ['owner', 'admin', 'editor'],
  'social.view': ['owner', 'admin', 'editor', 'analyst'],
  'social.connect': ['owner', 'admin'],
  'publishing.view': ['owner', 'admin', 'editor', 'creator', 'analyst'],
  'publishing.schedule': ['owner', 'admin', 'editor'],
  'analytics.view': ['owner', 'admin', 'editor', 'analyst', 'client'],
  'ai.use': ['owner', 'admin', 'editor', 'creator'],
  'audit.view': ['owner', 'admin'],
} as const satisfies Record<string, readonly WorkspaceRole[]>;

export type Permission = keyof typeof PERMISSIONS;

/** Hierarquia usada para impedir que um papel gerencie outro superior a ele. */
export const ROLE_RANK: Record<WorkspaceRole, number> = {
  owner: 100,
  admin: 80,
  editor: 60,
  creator: 40,
  analyst: 30,
  client: 10,
};

export const ROLE_LABELS: Record<WorkspaceRole, { label: string; description: string }> = {
  owner: { label: 'Proprietário', description: 'Controle total, incluindo cobrança e exclusão do workspace.' },
  admin: { label: 'Administrador', description: 'Gerencia membros, marcas, integrações e configurações.' },
  editor: { label: 'Editor', description: 'Cria, edita, aprova e agenda conteúdos de qualquer autor.' },
  creator: { label: 'Criador', description: 'Cria e edita os próprios conteúdos e usa a IA.' },
  analyst: { label: 'Analista', description: 'Acompanha métricas, campanhas e publicações.' },
  client: { label: 'Cliente', description: 'Revisa e aprova conteúdos e acompanha resultados.' },
};
