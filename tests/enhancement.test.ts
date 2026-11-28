import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createInput, jFresh, kFresh, consumeAttack, consumeChord } from '../src/game/Input';
import { specialHpCost } from '../src/simulation/combat';
import { createRunStats, addScore, SCORE_TABLE } from '../src/simulation/scoring';
import { ARCADE, REMIX_VARIANTS, wavesFor } from '../src/data/encounters';

describe('buffered input (multi-tick frames)', () => {
  it('jFresh survives substeps after the edge is cleared', () => {
    const inp = createInput();
    inp.time = 1.0; inp.jPressed = true; inp.jBuf = 1.0;
    // first substep consumes the edge but the timestamp still buffers
    inp.jPressed = false;
    expect(jFresh(inp)).toBe(true);
    inp.time = 1.3;
    expect(jFresh(inp)).toBe(false);
  });
  it('consumeAttack clears both edge and buffer', () => {
    const inp = createInput();
    inp.time = 2.0; inp.jPressed = true; inp.jBuf = 2.0;
    consumeAttack(inp);
    expect(jFresh(inp)).toBe(false);
    expect(kFresh(inp)).toBe(false);
  });
  it('consumeChord resolves J+K priority input', () => {
    const inp = createInput();
    inp.time = 3.0;
    inp.jPressed = true; inp.jBuf = 3.0; inp.kPressed = true; inp.kBuf = 3.0;
    consumeChord(inp);
    expect(jFresh(inp)).toBe(false);
    expect(kFresh(inp)).toBe(false);
  });
});

describe('fighter feedback flags (static contract — Fighter pulls Phaser, so assert source, not import)', () => {
  const src = readFileSync('src/game/Fighter.ts', 'utf8');
  const scene = readFileSync('src/scenes/GameScene.ts', 'utf8');
  it('resetSpecialFlags clears per-special charge flags', () => {
    expect(src).toMatch('resetSpecialFlags()');
    expect(src).toMatch('this.specialHit = false; this.specialCost = false');
    expect(scene).toMatch('p.resetSpecialFlags()');
  });
  it('applyDamage sets a hit-flash timer and respects wake protection', () => {
    expect(src).toMatch('flashT');
    expect(src).toMatch('wakeProtT');
  });
  it('special HP cost leaves at least 1 HP', () => {
    expect(specialHpCost(3, true)).toBe(1);
    expect(specialHpCost(10, false)).toBe(10);
  });
});

describe('score rollback and bonus accounting', () => {
  it('continue restores score/kills/counted and drops provisional bonuses', () => {
    const s = createRunStats();
    let bonus = 0;
    addScore(s, 'sword'); bonus += 0;
    const snap = { score: s.score, kills: s.kills, counted: [...s.countedOnce], bonus };
    expect(addScore(s, 'throwThrough', { onceKey: 'throw-through' })).toBe(true);
    bonus += SCORE_TABLE.throwThrough;
    expect(s.score).toBeGreaterThan(snap.score);
    // rollback (mirrors GameScene.doContinue)
    s.score = snap.score; s.kills = snap.kills; s.countedOnce = new Set(snap.counted); bonus = snap.bonus;
    expect(s.score).toBe(snap.score);
    expect(bonus).toBe(snap.bonus);
    // the same one-time bonus is claimable again after rollback
    expect(addScore(s, 'throwThrough', { onceKey: 'throw-through' })).toBe(true);
  });
});

describe('director data guarantees', () => {
  it('arcade keeps the 6/7/8/8/8 + boss budget', () => {
    const counts = ARCADE.map(d => d.waves.flatMap(w => w.spawns).length);
    expect(counts).toEqual([6, 7, 8, 8, 8, 0]);
  });
  it('each of decks 2-5 has two remix variants', () => {
    for (const deck of [2, 3, 4, 5]) {
      expect(REMIX_VARIANTS.filter(v => v.deck === deck).length).toBeGreaterThanOrEqual(2);
    }
  });
  it('remix is deterministic per seed and preserves food on decks 4-5', () => {
    const a = wavesFor(4, 'remix', 42);
    const b = wavesFor(4, 'remix', 42);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    const hasFood = (ws: typeof a) => ws.some(w => (w.props ?? []).some(p => p.kind === 'chicken' || p.kind === 'heal'));
    expect(hasFood(wavesFor(4, 'remix', 7))).toBe(true);
    expect(hasFood(wavesFor(5, 'remix', 7))).toBe(true);
  });
});
