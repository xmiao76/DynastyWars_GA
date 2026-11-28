import { describe, it, expect } from 'vitest';
import { beltHits, resolveChord, specialHpCost, BossPhases, nextBossPattern } from '../src/simulation/combat';
import { ATTACKS } from '../src/simulation/types';

describe('combat tick', () => {
  it('belt hit respects reach/lane/height', () => {
    expect(beltHits({ ax: 0, ay: 500, az: 0, facing: 1, attackId: 'g1_jab', tx: 60, ty: 505, tz: 0 })).toBe(true);
    expect(beltHits({ ax: 0, ay: 500, az: 0, facing: 1, attackId: 'g1_jab', tx: 200, ty: 505, tz: 0 })).toBe(false);
    expect(beltHits({ ax: 0, ay: 500, az: 0, facing: 1, attackId: 'spear_thrust', tx: 100, ty: 560, tz: 0 })).toBe(false);
    expect(beltHits({ ax: 0, ay: 500, az: 0, facing: 1, attackId: 'g1_jab', tx: 40, ty: 500, tz: 200 })).toBe(false);
  });
  it('one overlap = one intended hit (struck set semantics)', () => {
    const struck = new Set<number>();
    const id = 'g1_jab';
    let hits = 0;
    for (let f = 0; f < 6; f++) {
      if (!struck.has(7) && beltHits({ ax: 0, ay: 0, az: 0, facing: 1, attackId: id, tx: 40, ty: 0, tz: 0 })) { struck.add(7); hits++; }
    }
    expect(hits).toBe(1);
  });
  it('J+K chord resolves before either key', () => {
    expect(resolveChord(true, true, 0, 0, 1)).toBe('special');
    expect(resolveChord(true, false, -9, 0.9, 1)).toBe('special');
    expect(resolveChord(true, false, -9, -9, 1)).toBe('attack');
    expect(resolveChord(false, true, -9, -9, 1)).toBe('jump');
  });
  it('special costs HP once and leaves >=1', () => {
    expect(specialHpCost(10, true)).toBe(6);
    expect(specialHpCost(3, true)).toBe(1);
    expect(specialHpCost(10, false)).toBe(10);
  });
  it('boss thresholds latch once even when skipped', () => {
    const b = new BossPhases();
    expect(b.update(200, 220)).toEqual([]);
    expect(b.update(50, 220)).toEqual(['reinforce', 'double-charge']);
    expect(b.update(40, 220)).toEqual([]);
  });
  it('no three consecutive repeats', () => {
    expect(nextBossPattern(['charge', 'charge'], 'charge', ['charge', 'sabre'])).toBe('sabre');
    expect(nextBossPattern(['charge', 'sabre'], 'charge', ['charge', 'sabre'])).toBe('charge');
  });
  it('jump height vs ground depth: air attacks still need lane', () => {
    const air = beltHits({ ax: 0, ay: 500, az: 120, facing: 1, attackId: 'g_jumpM', tx: 60, ty: 560, tz: 0 });
    expect(air).toBe(false);
  });
});
