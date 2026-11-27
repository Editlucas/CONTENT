import type { CampaignStatus } from '@content-os/types';

export const CAMPAIGN_STATUS_META: Record<CampaignStatus, { label: string; tone: 'neutral' | 'accent' | 'warning' | 'info' | 'success' }> = {
  planning: { label: 'Planejamento', tone: 'neutral' },
  active: { label: 'Ativa', tone: 'accent' },
  paused: { label: 'Pausada', tone: 'warning' },
  completed: { label: 'Concluída', tone: 'info' },
  archived: { label: 'Arquivada', tone: 'neutral' },
};
