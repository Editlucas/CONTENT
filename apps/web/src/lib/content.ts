import type { ContentFormat, ContentStatus } from '@content-os/types';

type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info' | 'inverse';

export const STATUS_META: Record<ContentStatus, { label: string; tone: Tone; dot: string }> = {
  idea: { label: 'Ideia', tone: 'neutral', dot: 'bg-subtle-foreground' },
  draft: { label: 'Rascunho', tone: 'neutral', dot: 'bg-muted-foreground' },
  in_review: { label: 'Em revisão', tone: 'warning', dot: 'bg-warning' },
  changes_requested: { label: 'Ajustes pedidos', tone: 'danger', dot: 'bg-danger' },
  approved: { label: 'Aprovado', tone: 'info', dot: 'bg-info' },
  scheduled: { label: 'Agendado', tone: 'accent', dot: 'bg-accent' },
  published: { label: 'Publicado', tone: 'success', dot: 'bg-accent' },
  archived: { label: 'Arquivado', tone: 'neutral', dot: 'bg-border-strong' },
};

export const FORMAT_LABELS: Record<ContentFormat, string> = {
  post: 'Post',
  carousel: 'Carrossel',
  reel: 'Reel',
  story: 'Story',
  short: 'Short',
  video: 'Vídeo',
  article: 'Artigo',
  thread: 'Thread',
};

/** Estados em que o conteúdo não deve ser editado diretamente. */
export const LOCKED_STATUSES: ContentStatus[] = ['in_review', 'scheduled', 'published'];

/** Estados a partir dos quais é possível pedir aprovação (espelha request_approval). */
export const REVIEWABLE_STATUSES: ContentStatus[] = ['idea', 'draft', 'changes_requested'];
