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

/**
 * Endereço do Supabase usado PELO SERVIDOR. Quando SUPABASE_INTERNAL_URL está
 * definido (ex.: Codespaces), o servidor fala com o Supabase pela rede interna,
 * enquanto o navegador usa NEXT_PUBLIC_SUPABASE_URL (proxy em /supabase).
 */
export function getServerSupabaseEnv() {
  const env = getPublicEnv();
  const internal = process.env.SUPABASE_INTERNAL_URL;
  return internal ? publicSupabaseEnv.parse({ ...env, url: internal }) : env;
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
