import { z } from 'zod';

/** Variáveis públicas (podem ir ao navegador/app): URL e chave publishable. */
export const publicSupabaseEnv = z.object({
  url: z.url({ message: 'URL do Supabase inválida.' }),
  publishableKey: z.string().min(20, 'Chave publishable do Supabase ausente.'),
});
export type PublicSupabaseEnv = z.infer<typeof publicSupabaseEnv>;

/** Variáveis secretas — somente servidor/worker. */
export const secretSupabaseEnv = publicSupabaseEnv.extend({
  secretKey: z.string().min(20, 'SUPABASE_SECRET_KEY ausente.'),
});
export type SecretSupabaseEnv = z.infer<typeof secretSupabaseEnv>;
