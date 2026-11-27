import { describe, expect, it } from 'vitest';
import { ACCEPTED_MIME, extensionFor, formatBytes } from './media';

describe('media', () => {
  it('formata tamanhos em pt-BR', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1536)).toBe('1,5 KB');
    expect(formatBytes(25 * 1024 * 1024)).toBe('25 MB');
  });
  it('não aceita executáveis ou SVG (risco de XSS)', () => {
    expect(ACCEPTED_MIME['image/svg+xml']).toBeUndefined();
    expect(ACCEPTED_MIME['application/x-msdownload']).toBeUndefined();
  });
  it('extensão derivada do tipo, nunca do nome enviado', () => {
    expect(extensionFor('video/quicktime')).toBe('mov');
    expect(extensionFor('text/html')).toBe('bin');
  });
});
