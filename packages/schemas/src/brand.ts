import { z } from 'zod';
import { hexColor, slug } from './common';

export const createBrandSchema = z.object({
  name: z.string().trim().min(2, 'Informe o nome da marca.').max(80),
  slug,
  description: z.string().trim().max(500).optional(),
  primaryColor: hexColor.optional(),
  website: z.url({ message: 'URL inválida.' }).optional().or(z.literal('')),
});

export const brandGuidelinesSchema = z.object({
  voiceTone: z.string().trim().max(2000).optional(),
  audience: z.string().trim().max(2000).optional(),
  pillars: z.array(z.string().trim().min(1).max(80)).max(12).default([]),
  doList: z.array(z.string().trim().min(1).max(200)).max(30).default([]),
  dontList: z.array(z.string().trim().min(1).max(200)).max(30).default([]),
  hashtags: z.array(z.string().trim().regex(/^#?[\p{L}\p{N}_]+$/u)).max(50).default([]),
});

export type CreateBrandInput = z.infer<typeof createBrandSchema>;
export type BrandGuidelinesInput = z.infer<typeof brandGuidelinesSchema>;
