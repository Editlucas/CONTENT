/**
 * Enumerações de domínio. Os valores DEVEM coincidir com os enums do PostgreSQL
 * (supabase/migrations). Um teste em packages/database garante essa paridade.
 */
export const WORKSPACE_ROLES = ['owner', 'admin', 'editor', 'creator', 'analyst', 'client'] as const;
export type WorkspaceRole = (typeof WORKSPACE_ROLES)[number];

export const SOCIAL_PLATFORMS = ['instagram', 'facebook', 'tiktok', 'youtube', 'linkedin'] as const;
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];

export const CONTENT_STATUSES = [
  'idea',
  'draft',
  'in_review',
  'changes_requested',
  'approved',
  'scheduled',
  'published',
  'archived',
] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

export const CONTENT_FORMATS = ['post', 'carousel', 'reel', 'story', 'short', 'video', 'article', 'thread'] as const;
export type ContentFormat = (typeof CONTENT_FORMATS)[number];

/** Status de cada publicação (uma por rede social). */
export const PUBLICATION_STATUSES = ['draft', 'scheduled', 'processing', 'published', 'failed', 'cancelled'] as const;
export type PublicationStatus = (typeof PUBLICATION_STATUSES)[number];

/**
 * Status interno dos jobs da fila. `needs_reconciliation` indica resultado externo incerto
 * (ex.: timeout após envio) — exige consulta à rede antes de qualquer nova tentativa.
 */
export const PUBLISH_JOB_STATUSES = [
  'queued',
  'running',
  'succeeded',
  'retry_scheduled',
  'failed',
  'needs_reconciliation',
  'cancelled',
] as const;
export type PublishJobStatus = (typeof PUBLISH_JOB_STATUSES)[number];

export const APPROVAL_STATUSES = ['pending', 'approved', 'changes_requested', 'rejected'] as const;
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

export const CAMPAIGN_STATUSES = ['planning', 'active', 'paused', 'completed', 'archived'] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

export const SOCIAL_ACCOUNT_STATUSES = ['active', 'expired', 'revoked', 'error'] as const;
export type SocialAccountStatus = (typeof SOCIAL_ACCOUNT_STATUSES)[number];

export const MEDIA_KINDS = ['image', 'video', 'audio', 'document'] as const;
export type MediaKind = (typeof MEDIA_KINDS)[number];

export const AI_TASKS = ['caption', 'script', 'ideas', 'campaign', 'planning', 'analysis', 'brand_context'] as const;
export type AITask = (typeof AI_TASKS)[number];

export const SUBSCRIPTION_STATUSES = ['trialing', 'active', 'past_due', 'canceled', 'incomplete'] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export const INVITATION_STATUSES = ['pending', 'accepted', 'revoked', 'expired'] as const;
export type InvitationStatus = (typeof INVITATION_STATUSES)[number];
