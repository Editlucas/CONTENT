import type { NextRequest } from 'next/server';
import { updateSession } from './lib/supabase/proxy';

export function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // /supabase/* é o proxy reverso para a API do Supabase (ver next.config.ts):
  // não passa pela verificação de sessão do app.
  matcher: ['/((?!_next/static|_next/image|supabase/|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?)$).*)'],
};
