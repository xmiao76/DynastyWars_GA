import type { Mode } from './fleet'

export const MEDALS = {
  line: { name: 'Line Breaker', detail: 'Hit two other enemies with one thrown soldier.' },
  deck: { name: 'Deck Tactician', detail: 'Defeat two enemies with one oil barrel.' },
  nerve: { name: 'Steady Nerve', detail: 'Defeat Yu Jin without taking damage on the command deck.' },
} as const
export type Medal = keyof typeof MEDALS
export type Stats = {
  defeats: number; throws: number; barrels: number; punishes: number; combo: number;
  medals: Record<Medal, boolean>; ticks: number;
}
export function newStats(): Stats {
  return { defeats: 0, throws: 0, barrels: 0, punishes: 0, combo: 0, medals: { line: false, deck: false, nerve: false }, ticks: 0 }
}
export const scoreParts = (s: Stats) => ({ 'Defeats': s.defeats, 'Throw-through': s.throws, 'Barrels': s.barrels, 'Boss punishes': s.punishes })
export const score = (s: Stats) => s.defeats + s.throws + s.barrels + s.punishes
const RANKS = [['C', 0], ['B', 5500], ['A', 6450], ['S', 7450]] as const
export function rank(s: Stats) {
  const total = score(s)
  const index = RANKS.findIndex(([, target]) => target > total)
  return index < 0 ? { name: 'S', next: null } : { name: RANKS[index - 1]?.[0] ?? 'C', next: RANKS[index] ?? null }
}

type Store = Pick<Storage, 'getItem' | 'setItem'>
const KEY = 'red-cliffs-ablaze:v1'
export class Records {
  muted = false
  readonly medals = { line: false, deck: false, nerve: false }
  private bests = new Map<string, number>()
  constructor(private store?: Store) {
    try {
      const value = JSON.parse(store?.getItem(KEY) ?? '{}')
      this.muted = value.muted === true
      for (const key of Object.keys(MEDALS) as Medal[]) this.medals[key] = value.medals?.[key] === true
      for (const [key, total] of Object.entries(value.bests ?? {})) {
        if (/^(arcade|remix:[0-9]+)$/.test(key) && Number.isSafeInteger(total) && Number(total) >= 0) this.bests.set(key, Number(total))
      }
    } catch { /* Unavailable or corrupt: keep defaults and play in memory. */ }
  }
  private persist() {
    try { this.store?.setItem(KEY, JSON.stringify({ muted: this.muted, medals: this.medals, bests: Object.fromEntries(this.bests) })) } catch { /* Quota or permissions. */ }
  }
  setMute(muted: boolean) { this.muted = muted; this.persist() }
  best(mode: Mode, seed: number) { return this.bests.get(mode === 'arcade' ? 'arcade' : `remix:${seed >>> 0}`) }
  finish(mode: Mode, seed: number, stats: Stats, continues: number) {
    for (const key of Object.keys(MEDALS) as Medal[]) this.medals[key] ||= stats.medals[key]
    if ((mode === 'remix' || continues === 0) && score(stats) > (this.best(mode, seed) ?? 0)) {
      this.bests.set(mode === 'arcade' ? 'arcade' : `remix:${seed >>> 0}`, score(stats))
    }
    this.persist()
  }
}
