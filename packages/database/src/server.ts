import { createServerClient as createSsrServerClient, type CookieMethodsServer } from '@supabase/ssr';
import type { Database } from './generated/database.types';
import { AUTH_COOKIE_NAME } from './constants';
import { publicSupabaseEnv, type PublicSupabaseEnv } from './env';

/**
 * Cliente de servidor com sessão do usuário (cookies httpOnly). RLS se aplica.
 * O app injeta o adaptador de cookies do framework (ex.: next/headers).
 * `env.url` pode ser um endereço interno (ex.: http://127.0.0.1:54321) diferente
 * do usado pelo navegador — o nome do cookie é fixo para manter a sessão.
 */
export function createServerClient(env: PublicSupabaseEnv, cookies: CookieMethodsServer) {
  const { url, publishableKey } = publicSupabaseEnv.parse(env);
  return createSsrServerClient<Database>(url, publishableKey, {
    cookies,
    cookieOptions: { name: AUTH_COOKIE_NAME },
  });
}

export type { CookieMethodsServer };
