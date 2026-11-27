import 'server-only';
import { secretSupabaseEnv } from '@content-os/database';

/** Variáveis secretas: só podem ser importadas em código de servidor. */
export function getSecretEnv() {
  return secretSupabaseEnv.parse({
    url: process.env.SUPABASE_INTERNAL_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    secretKey: process.env.SUPABASE_SECRET_KEY,
  });
}
