import { describe, it, expect } from 'vitest';
describe('build sanity', () => {
  it('attack data covers all required moves', async () => {
    const { ATTACKS } = await import('../src/simulation/types');
    for (const k of ['g1_jab','g2_slash','g3_rising','g4_heavy','g_dash','g_jumpN','g_jumpM','g_special','sword_cut','spear_thrust','brute_swing','yujin_s1','yujin_charge','arrow','barrel','mast']) {
      expect(ATTACKS[k], k).toBeDefined();
    }
  });
});
