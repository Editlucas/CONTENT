import { describe, expect, it } from 'vitest';
import { PERMISSIONS } from '@content-os/permissions';
import { ALL_NAV_ITEMS, NAVIGATION } from './navigation';

describe('navegação', () => {
  it('cobre os 12 módulos do produto (+ equipe)', () => {
    expect(ALL_NAV_ITEMS.map((i) => i.key)).toEqual([
      'dashboard', 'planner', 'ai', 'brands', 'media', 'campaigns', 'approvals',
      'publishing', 'social', 'analytics', 'team', 'settings', 'billing',
    ]);
  });
  it('toda permissão referenciada existe na matriz', () => {
    for (const item of ALL_NAV_ITEMS) expect(PERMISSIONS).toHaveProperty(item.permission);
  });
  it('chaves e segmentos são únicos', () => {
    const keys = ALL_NAV_ITEMS.map((i) => i.key);
    const segments = ALL_NAV_ITEMS.map((i) => i.segment);
    expect(new Set(keys).size).toBe(keys.length);
    expect(new Set(segments).size).toBe(segments.length);
    expect(NAVIGATION.length).toBeGreaterThan(0);
  });
});
