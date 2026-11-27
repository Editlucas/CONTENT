import type { NextConfig } from 'next';

/** Cabeçalhos de segurança aplicados a todas as rotas. */
const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
];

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
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;
