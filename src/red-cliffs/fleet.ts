export type Role = 'sword' | 'spear' | 'archer' | 'brute' | 'boss'
export type Mode = 'arcade' | 'remix'
export type Entry = readonly [Role, number, number, number?] // role, x, ground depth, entry delay
export type PropKind = 'crate' | 'barrel' | 'bun' | 'chicken'
export type PropSpec = readonly [PropKind, number, number]
export type Deck = { name: string; chinese: string; cue: string; min: number; max: number; waves: readonly (readonly Entry[])[]; props: readonly PropSpec[] }

export const WIDTH = 960
export const HEIGHT = 540
export const TRAVEL_OVERLAP = 80
export const TRAVEL_SPAN = WIDTH - TRAVEL_OVERLAP
export const TRAVEL_TICKS = 66
export const ENTRY_X = 148
export const ENTRY_Y = 421
export const WALK_SPEED = 3.65

export function crossingPose(travel: { ticks: number; x: number; y: number; motion: number }) {
  const t = travel.ticks / TRAVEL_TICKS
  const pan = TRAVEL_SPAN * t * t * (3 - 2 * t)
  const distance = (TRAVEL_SPAN + ENTRY_X - travel.x) * t
  return { pan, x: travel.x + distance - pan, y: travel.y + (ENTRY_Y - travel.y) * t,
    motion: travel.motion + Math.round(distance / WALK_SPEED) }
}
export const DECKS: readonly Deck[] = [
  { name: 'Prow', chinese: '船首', cue: 'Close the distance. Land a hit, then press J again.', min: 365, max: 470, waves: [
    [['sword', 350, 419]], [['sword', 620, 419], ['sword', 675, 420, 28]],
    [['sword', 646, 417], ['sword', 697, 418, 17], ['sword', 756, 420, 33]],
  ], props: [['crate', 487, 450]] },
  { name: 'Gangplank', chinese: '跳板', cue: 'Step out of the spear’s lane. Throw back through the line.', min: 397, max: 463, waves: [
    [['spear', 677, 419], ['sword', 620, 420, 30], ['spear', 740, 422, 45]],
    [['sword', 316, 439], ['spear', 672, 431], ['sword', 708, 440, 25], ['spear', 761, 441, 52]],
  ], props: [['bun', 813, 454]] },
  { name: 'Archer Deck', chinese: '弓手甲板', cue: 'The oil barrel can take out a group. Keep your distance.', min: 359, max: 478, waves: [
    [['archer', 793, 399], ['sword', 568, 439, 12], ['sword', 626, 442, 17], ['spear', 683, 437, 28]],
    [['archer', 755, 405], ['sword', 288, 449], ['sword', 663, 454, 22], ['spear', 716, 437, 37]],
  ], props: [['barrel', 622, 447], ['bun', 843, 465]] },
  { name: 'Burning Deck', chinese: '火船', cue: 'Watch for the mast shadow before crossing the deck.', min: 367, max: 477, waves: [
    [['sword', 565, 428], ['spear', 660, 430], ['archer', 756, 400, 31]],
    [['brute', 688, 423], ['archer', 740, 385], ['sword', 266, 443, 28], ['spear', 770, 451, 31], ['sword', 727, 457, 58]],
  ], props: [['chicken', 767, 470]] },
  { name: 'Flagship Foredeck', chinese: '旗舰前甲板', cue: 'Bait the brutes. Strike during their long recovery.', min: 361, max: 478, waves: [
    [['brute', 687, 429], ['archer', 790, 376], ['spear', 710, 460, 25], ['sword', 560, 411, 38]],
    [['brute', 357, 429], ['archer', 774, 378], ['spear', 722, 453, 40], ['sword', 635, 415, 62]],
  ], props: [['chicken', 864, 466]] },
  { name: 'Command Deck', chinese: '帅台', cue: 'Yu Jin · 于禁 — sidestep the charge and punish the recovery.', min: 359, max: 480, waves: [[['boss', 705, 421]]], props: [] },
]

export function chooseDeck(index: number, mode: Mode, seed: number): Deck {
  const base = DECKS[index]
  if (!base) throw new RangeError('Unknown deck')
  if (mode === 'arcade' || index === 0 || index === 5) return base
  // The four middle decks each have two authored alternatives. Avoid a zero-seed lockup.
  let mix = (seed ^ Math.imul(index, 0x9e3779b9)) >>> 0
  mix = Math.imul(mix ^ (mix >>> 16), 0x7feb352d) >>> 0
  const variant = (mix ^ (mix >>> 15)) & 1
  const [offset, regroup, propShift] = (variant === 0
    ? [[0,0,0], [-26,9,-20], [-42,-9,-39], [32,10,0], [-22,12,0]]
    : [[0,0,0], [41,-11,18], [35,13,36], [-35,-12,0], [37,-15,0]])[index] ?? [0,0,0]
  return { ...base, waves: base.waves.map((wave, wi) => wave.map(([role,x,y,delay], slot) => [
    role,
    variant === 1 && wi === 1 && slot === 0 && role !== 'archer' ? (x < 470 ? 752 : 275) : x + (offset ?? 0),
    Math.max(base.min + 7, Math.min(base.max - 7, y + (regroup ?? 0) * (slot % 2 ? -1 : 1))),
    delay,
  ])), props: base.props.map(([kind,x,y]) => [kind, x + (propShift ?? 0), y]) }
}

export const ROLE_NAME: Record<Role, string> = {
  sword: 'Sword Soldier', spear: 'Spearman', archer: 'Archer', brute: 'Brute', boss: 'Yu Jin · 于禁',
}