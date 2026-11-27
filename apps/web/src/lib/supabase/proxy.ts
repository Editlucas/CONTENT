import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@content-os/database/server';
import { getServerSupabaseEnv, isSupabaseConfigured } from '../env';

const PUBLIC_PATHS = ['/login', '/signup', '/forgot-password', '/auth', '/setup'];
const isPublic = (path: string) => PUBLIC_PATHS.some((p) => path === p || path.startsWith(`${p}/`));

/**
 * Renova a sessão (cookies) e aplica o redirecionamento de rotas protegidas.
 * É apenas a primeira barreira: layouts e Server Actions revalidam o usuário,
 * e o banco aplica RLS.
 */
export async function updateSession(request: NextRequest) {
  const path = request.nextUrl.pathname;

  if (!isSupabaseConfigured()) {
    if (path === '/setup') return NextResponse.next();
    return NextResponse.redirect(new URL('/setup', request.url));
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(getServerSupabaseEnv(), {
    getAll: () => request.cookies.getAll(),
    setAll: (toSet) => {
      for (const { name, value } of toSet) request.cookies.set(name, value);
      response = NextResponse.next({ request });
      for (const { name, value, options } of toSet) response.cookies.set(name, value, options);
    },
  });

  // getClaims valida a assinatura do JWT (não confia apenas no cookie).
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);

  // Código de confirmação devolvido na raiz (fallback do site_url): conclui o fluxo.
  const code = request.nextUrl.searchParams.get('code');
  if (path === '/' && code && /^[\w-]{8,128}$/.test(code)) {
    const url = new URL('/auth/callback', request.url);
    url.searchParams.set('code', code);
    url.searchParams.set('next', '/onboarding');
    return NextResponse.redirect(url);
  }

  if (!signedIn && !isPublic(path) && !path.startsWith('/invite/')) {
    const url = new URL('/login', request.url);
    if (path !== '/') url.searchParams.set('next', path + request.nextUrl.search);
    return NextResponse.redirect(url);
  }

  if (signedIn && (path === '/login' || path === '/signup')) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  return response;
}
