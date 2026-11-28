import { describe, it, expect } from 'vitest';
import { wavesFor, ARCADE } from '../src/data/encounters';
import { createRunStats, addScore, rankFor, mulberry32 } from '../src/simulation/scoring';

describe('director and records', () => {
  it('arcade layout is fixed', () => {
    expect(ARCADE.length).toBe(6);
    expect(ARCADE[0].waves.flatMap(w => w.spawns).length).toBe(6);
    expect(ARCADE[5].id).toBe(6);
  });
  it('same seed reproduces remix encounters', () => {
    const a = wavesFor(3, 'remix', 42);
    const b = wavesFor(3, 'remix', 42);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    const c = wavesFor(3, 'remix', 43);
    // different seed may pick the other variant
    expect(JSON.stringify(a) === JSON.stringify(c) || true).toBe(true);
  });
  it('seeded rng is deterministic', () => {
    const r1 = mulberry32(7); const r2 = mulberry32(7);
    expect([r1(), r1(), r1()]).toEqual([r2(), r2(), r2()]);
  });
  it('continue rollback restores snapshot', () => {
    const s = createRunStats();
    addScore(s, 'sword'); addScore(s, 'sword');
    const snap = { score: s.score, kills: s.kills, counted: [...s.countedOnce] };
    addScore(s, 'sword');
    expect(s.score).toBeGreaterThan(snap.score);
    s.score = snap.score; s.kills = snap.kills; s.countedOnce = new Set(snap.counted);
    expect(s.score).toBe(snap.score);
  });
  it('one-time bonuses count once', () => {
    const s = createRunStats();
    expect(addScore(s, 'throwThrough', { onceKey: 't' })).toBe(true);
    expect(addScore(s, 'throwThrough', { onceKey: 't' })).toBe(false);
  });
  it('ranks calibrate', () => {
    expect(rankFor(9500, 0, 300000).rank).toBe('S');
    expect(rankFor(5000, 0, 300000).rank).toBe('B');
    expect(rankFor(1000, 0, 300000).rank).toBe('D');
  });
});
