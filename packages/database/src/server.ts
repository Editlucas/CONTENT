import { createServerClient as createSsrServerClient, type CookieMethodsServer } from '@supabase/ssr';
import type { Database } from './generated/database.types';
import { publicSupabaseEnv, type PublicSupabaseEnv } from './env';

/**
 * Cliente de servidor com sessão do usuário (cookies httpOnly). RLS se aplica.
 * O app injeta o adaptador de cookies do framework (ex.: next/headers).
 */
export function createServerClient(env: PublicSupabaseEnv, cookies: CookieMethodsServer) {
  const { url, publishableKey } = publicSupabaseEnv.parse(env);
  return createSsrServerClient<Database>(url, publishableKey, { cookies });
}

export type { CookieMethodsServer };
