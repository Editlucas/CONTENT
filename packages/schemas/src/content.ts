import { z } from 'zod';
import { CAMPAIGN_STATUSES, CONTENT_FORMATS, CONTENT_STATUSES, SOCIAL_PLATFORMS } from '@content-os/types';

export const contentStatus = z.enum(CONTENT_STATUSES);
export const contentFormat = z.enum(CONTENT_FORMATS);
export const socialPlatform = z.enum(SOCIAL_PLATFORMS);

export const createContentSchema = z.object({
  brandId: z.uuid(),
  title: z.string().trim().min(1, 'Informe um título.').max(160),
  format: contentFormat,
  body: z.string().max(10_000).optional(),
  plannedFor: z.iso.datetime({ offset: true }).optional(),
  platforms: z.array(socialPlatform).max(SOCIAL_PLATFORMS.length).default([]),
});

export const createCampaignSchema = z
  .object({
    brandId: z.uuid(),
    name: z.string().trim().min(2).max(120),
    objective: z.string().trim().max(1000).optional(),
    status: z.enum(CAMPAIGN_STATUSES).default('planning'),
    startsOn: z.iso.date().optional(),
    endsOn: z.iso.date().optional(),
  })
  .refine((c) => !c.startsOn || !c.endsOn || c.startsOn <= c.endsOn, {
    message: 'A data final deve ser posterior à inicial.',
    path: ['endsOn'],
  });

/** Agendamento: uma publicação por rede, cada uma com seu próprio horário. */
export const schedulePublicationsSchema = z.object({
  contentId: z.uuid(),
  targets: z
    .array(
      z.object({
        socialAccountId: z.uuid(),
        scheduledAt: z.iso.datetime({ offset: true }),
        caption: z.string().max(5000).optional(),
      }),
    )
    .min(1, 'Selecione ao menos uma conta.'),
});

export type CreateContentInput = z.infer<typeof createContentSchema>;
export type CreateCampaignInput = z.infer<typeof createCampaignSchema>;
export type SchedulePublicationsInput = z.infer<typeof schedulePublicationsSchema>;
