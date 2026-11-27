'use client';

import { createBrowserClient } from '@content-os/database/browser';
import { getPublicEnv } from '../env';

let client: ReturnType<typeof createBrowserClient> | undefined;

/** Cliente do navegador (chave publishable + sessão do usuário; RLS aplicado). */
export function getBrowserClient() {
  client ??= createBrowserClient(getPublicEnv());
  return client;
}
