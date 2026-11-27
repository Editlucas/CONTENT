import 'server-only';
import { cookies } from 'next/headers';
import { createServerClient } from '@content-os/database/server';
import { getServerSupabaseEnv } from '../env';

/** Cliente Supabase por requisição, com a sessão do usuário (RLS aplicado). */
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(getServerSupabaseEnv(), {
    getAll: () => cookieStore.getAll(),
    setAll: (toSet) => {
      try {
        for (const { name, value, options } of toSet) cookieStore.set(name, value, options);
      } catch {
        // Chamado a partir de um Server Component: cookies são somente leitura.
        // O proxy.ts renova a sessão, então pode ser ignorado com segurança.
      }
    },
  });
}
