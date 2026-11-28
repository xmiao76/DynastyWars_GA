/** Seeded RNG (mulberry32). Seed reproduces initial encounters. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export interface ScoreEvent { id: string; points: number; once?: boolean }
export const SCORE_TABLE: Record<string, number> = {
  sword: 100, spear: 140, archer: 160, brute: 300, yujin: 2000,
  throwThrough: 250, barrelDouble: 400, cleanPunish: 150, noHitClear: 500,
};
export interface RunStats {
  score: number; combo: number; bestCombo: number; kills: number;
  countedOnce: Set<string>; throwThroughDone: boolean; barrelDoubleDone: boolean;
  bossPunishes: number; continues: number; startTime: number;
}
export function createRunStats(): RunStats {
  return { score: 0, combo: 0, bestCombo: 0, kills: 0, countedOnce: new Set(), throwThroughDone: false, barrelDoubleDone: false, bossPunishes: 0, continues: 0, startTime: 0 };
}
export function addScore(stats: RunStats, key: string, opts: { onceKey?: string; countCombo?: boolean } = {}): boolean {
  if (opts.onceKey && stats.countedOnce.has(opts.onceKey)) return false;
  if (opts.onceKey) stats.countedOnce.add(opts.onceKey);
  stats.score += SCORE_TABLE[key] ?? 0;
  if (opts.countCombo !== false) { stats.combo += 1; stats.bestCombo = Math.max(stats.bestCombo, stats.combo); }
  if (key === 'sword' || key === 'spear' || key === 'archer' || key === 'brute') stats.kills += 1;
  return true;
}
export function rankFor(score: number, continues: number, clearMs: number): { rank: string; next: number } {
  // Calibrated with first-clear (~4500), practiced (~7500), fast-clear (~9000) runs.
  if (continues > 0 && score >= 9000) return { rank: 'A', next: 0 };
  if (score >= 9000) return { rank: 'S', next: 0 };
  if (score >= 7000) return { rank: 'A', next: 9000 };
  if (score >= 5000) return { rank: 'B', next: 7000 };
  if (score >= 3000) return { rank: 'C', next: 5000 };
  void clearMs;
  return { rank: 'D', next: 3000 };
}
export interface MedalState { lineBreaker: boolean; deckTactician: boolean; steadyNerve: boolean }
export function createMedals(): MedalState { return { lineBreaker: false, deckTactician: false, steadyNerve: false }; }
