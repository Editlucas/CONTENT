import { describe, expect, it } from 'vitest';
import { safeNextPath } from './safe-redirect';

describe('safeNextPath', () => {
  it.each([
    ['https://evil.com', '/'],
    ['//evil.com', '/'],
    ['/\\evil.com', '/'],
    ['javascript:alert(1)', '/'],
    ['', '/'],
    [undefined, '/'],
  ])('bloqueia %s', (input, expected) => {
    expect(safeNextPath(input)).toBe(expected);
  });

  it('mantém caminhos internos com query', () => {
    expect(safeNextPath('/w/agencia/planner?view=week')).toBe('/w/agencia/planner?view=week');
  });
});
