/**
 * Aceita apenas caminhos relativos internos para evitar open redirect
 * (ex.: ?next=https://site-malicioso.com ou //site-malicioso.com).
 */
export function safeNextPath(next: unknown, fallback = '/'): string {
  if (typeof next !== 'string' || next.length === 0 || next.length > 512) return fallback;
  if (!next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return fallback;
  try {
    const url = new URL(next, 'http://internal.local');
    if (url.origin !== 'http://internal.local') return fallback;
    return url.pathname + url.search;
  } catch {
    return fallback;
  }
}
