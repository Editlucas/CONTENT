import type { NextConfig } from 'next';

/** Cabeçalhos de segurança aplicados a todas as rotas. */
const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
];

/**
 * Atrás de proxies (ex.: GitHub Codespaces), o Next compara a origem das Server
 * Actions com X-Forwarded-Host. Liberamos apenas o domínio do próprio Codespace.
 */
const codespaceOrigin = process.env.CODESPACE_NAME
  ? `${process.env.CODESPACE_NAME}-3000.${process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN ?? 'app.github.dev'}`
  : undefined;

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  typedRoutes: true,
  // Pacotes internos são publicados como TypeScript fonte (just-in-time).
  transpilePackages: [
    '@content-os/ai-engine',
    '@content-os/content-engine',
    '@content-os/database',
    '@content-os/permissions',
    '@content-os/schemas',
    '@content-os/social-integrations',
    '@content-os/types',
    '@content-os/ui',
  ],
  ...(codespaceOrigin && {
    experimental: { serverActions: { allowedOrigins: [codespaceOrigin, 'localhost:3000'] } },
  }),
  /**
   * Proxy reverso opcional para o Supabase (usado no Codespaces): o navegador
   * acessa /supabase/* na mesma origem do app e o Next repassa para a rede
   * interna. Assim nenhuma porta do Supabase precisa ser pública.
   */
  async rewrites() {
    const internal = process.env.SUPABASE_INTERNAL_URL;
    return internal ? [{ source: '/supabase/:path*', destination: `${internal.replace(/\/$/, '')}/:path*` }] : [];
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;
