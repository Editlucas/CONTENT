/** Converte textarea (uma entrada por linha) em lista limpa e sem duplicatas. */
export function linesToList(value: unknown, { max = 50, maxLength = 200 } = {}): string[] {
  if (typeof value !== 'string') return [];
  const items = value
    .split(/\r?\n|,(?=\s*#)/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => s.slice(0, maxLength));
  return Array.from(new Set(items)).slice(0, max);
}
