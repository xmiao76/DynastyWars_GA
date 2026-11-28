import { ATTACKS } from './types';

export interface BeltPos { x: number; y: number; z: number }
export interface HitQuery { ax: number; ay: number; az: number; facing: 1 | -1; attackId: string; tx: number; ty: number; tz: number }

/** Belt hit test: reach on x in facing dir, lane tolerance on y, height overlap on z. */
export function beltHits(q: HitQuery): boolean {
  const def = ATTACKS[q.attackId];
  if (!def) return false;
  const dx = (q.tx - q.ax) * q.facing;
  if (dx < -14 || dx > def.reach) return false;
  if (Math.abs(q.ty - q.ay) > def.lane) return false;
  // airborne tolerance: both grounded (z~0) or overlapping heights within 70px
  if (Math.abs(q.tz - q.az) > 78) return false;
  return true;
}

/** Input chord priority: J+K (special) resolves before either key alone. */
export function resolveChord(jDown: boolean, kDown: boolean, jBuf: number, kBuf: number, now: number): 'special' | 'attack' | 'jump' | null {
  const jFresh = jDown || (now - jBuf < 0.16);
  const kFresh = kDown || (now - kBuf < 0.16);
  if (jDown && kDown) return 'special';
  if (jFresh && kFresh) return 'special';
  if (jDown) return 'attack';
  if (kDown) return 'jump';
  return null;
}

/** Dragon Cleave HP cost: charge once if it connects, even vs group; leave at least 1 HP. */
export function specialHpCost(currentHP: number, didHit: boolean, cost = 4): number {
  if (!didHit) return currentHP;
  return Math.max(1, currentHP - cost);
}

/** Boss phase latches: crossing 60% and 30% fires once even if skipped in one hit. */
export class BossPhases {
  crossed60 = false; crossed30 = false;
  events: string[] = [];
  update(hp: number, max: number): string[] {
    const out: string[] = [];
    const frac = hp / max;
    if (!this.crossed60 && frac <= 0.60) { this.crossed60 = true; out.push('reinforce'); this.events.push('reinforce'); }
    if (!this.crossed30 && frac <= 0.30) { this.crossed30 = true; out.push('double-charge'); this.events.push('double-charge'); }
    return out;
  }
}

/** Prevent three consecutive repeats of one boss pattern. */
export function nextBossPattern(last: string[], candidate: string, pool: string[]): string {
  const n = last.length;
  if (n >= 2 && last[n-1] === candidate && last[n-2] === candidate) {
    const alt = pool.find(p => p !== candidate) ?? candidate;
    return alt;
  }
  return candidate;
}
