import { publicSupabaseEnv } from '@content-os/database';

/**
 * Variáveis públicas. Referenciadas literalmente para que o Next as injete no
 * bundle do cliente. Nunca adicione segredos com prefixo NEXT_PUBLIC_.
 */
export function getPublicEnv() {
  return publicSupabaseEnv.parse({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
}

export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
}

/** true quando o Supabase está configurado — permite mostrar uma tela de setup em vez de quebrar. */
export function isSupabaseConfigured(): boolean {
  return publicSupabaseEnv.safeParse({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  }).success;
}
