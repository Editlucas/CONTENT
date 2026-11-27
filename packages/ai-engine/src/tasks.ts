import { z } from 'zod';
import { SOCIAL_PLATFORMS } from '@content-os/types';

/**
 * Tarefas suportadas pelo AI Studio. Cada uma tem entrada e saída validadas
 * com Zod — a saída do modelo NUNCA é usada sem passar pela validação.
 */

const platform = z.enum(SOCIAL_PLATFORMS);
const text = (max: number) => z.string().trim().min(1).max(max);

export const TASKS = {
  caption: {
    label: 'Legendas',
    description: 'Variações de legenda com CTA e hashtags.',
    input: z.object({
      brief: text(2000),
      platform: platform.optional(),
      objective: z.string().trim().max(300).optional(),
      variations: z.number().int().min(1).max(3).default(3),
    }),
    output: z.strictObject({
      variations: z
        .array(
          z.strictObject({
            caption: text(2200),
            hashtags: z.array(z.string().trim().min(2).max(60)).max(15),
            cta: text(200),
          }),
        )
        .min(1)
        .max(3),
    }),
    maxOutputTokens: 4096,
  },
  ideas: {
    label: 'Ideias',
    description: 'Pautas alinhadas aos pilares da marca.',
    input: z.object({
      theme: z.string().trim().max(500).optional(),
      count: z.number().int().min(3).max(10).default(6),
      platform: platform.optional(),
    }),
    output: z.strictObject({
      ideas: z
        .array(
          z.strictObject({
            title: text(160),
            angle: text(500),
            format: text(40),
            pillar: z.string().trim().max(80),
          }),
        )
        .min(1)
        .max(10),
    }),
    maxOutputTokens: 4096,
  },
  script: {
    label: 'Roteiro',
    description: 'Roteiro de vídeo curto com gancho, cenas e CTA.',
    input: z.object({
      topic: text(1000),
      durationSeconds: z.number().int().min(15).max(180).default(45),
      platform: platform.optional(),
    }),
    output: z.strictObject({
      title: text(160),
      hook: text(300),
      scenes: z
        .array(z.strictObject({ timestamp: text(20), visual: text(500), voiceover: text(800) }))
        .min(1)
        .max(15),
      cta: text(200),
    }),
    maxOutputTokens: 6144,
  },
  campaign: {
    label: 'Campanha',
    description: 'Conceito, mensagens-chave e fases de uma campanha.',
    input: z.object({
      goal: text(1000),
      period: z.string().trim().max(100).optional(),
    }),
    output: z.strictObject({
      name: text(120),
      concept: text(1000),
      keyMessages: z.array(text(300)).min(1).max(6),
      phases: z
        .array(z.strictObject({ name: text(80), objective: text(300), contentIdeas: z.array(text(200)).min(1).max(6) }))
        .min(1)
        .max(5),
    }),
    maxOutputTokens: 6144,
  },
} as const;

export type TaskId = keyof typeof TASKS;
export type TaskInput<T extends TaskId> = z.input<(typeof TASKS)[T]['input']>;
export type TaskOutput<T extends TaskId> = z.infer<(typeof TASKS)[T]['output']>;

export const TASK_IDS = Object.keys(TASKS) as TaskId[];
export const isTaskId = (v: unknown): v is TaskId => typeof v === 'string' && v in TASKS;
