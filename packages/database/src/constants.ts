/**
 * Nome fixo do cookie de sessão. Por padrão o Supabase deriva o nome do host da
 * URL; fixá-lo permite que navegador e servidor usem URLs diferentes para o
 * mesmo projeto (ex.: navegador via proxy do app, servidor via rede interna).
 */
export const AUTH_COOKIE_NAME = 'sb-contentos-auth-token';
