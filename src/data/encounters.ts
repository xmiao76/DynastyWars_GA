/** Authored wave layouts. Balance changes are data-only. */
export type EnemyRole = 'sword' | 'spear' | 'archer' | 'brute';
export interface Spawn { role: EnemyRole; side: 'left' | 'right'; lane: number; delay: number }
export interface Wave { spawns: Spawn[]; props?: PropPlace[] }
export interface PropPlace { kind: 'crate' | 'barrel' | 'bun' | 'chicken' | 'heal' | 'fire'; x: number; y: number }
export interface DeckDef {
  id: number; name: string; cn: string; x0: number; x1: number;
  budget: string; intro: string;
  waves: Wave[];
  hazards?: { kind: 'fire' | 'mast'; x: number; y: number; w: number }[];
  healGuaranteed?: PropPlace[];
}
export const ARCADE: DeckDef[] = [
  { id: 1, name: 'Prow', cn: '船頭', x0: 0, x1: 640, budget: '6 soldiers · 40s',
    intro: 'A lone soldier guards the prow. Drive him back, then hold the rail.',
    waves: [
      { spawns: [{ role: 'sword', side: 'right', lane: 0.5, delay: 0.4 }], props: [{ kind: 'crate', x: 420, y: 520 }, { kind: 'bun', x: 460, y: 545 }] },
      { spawns: [{ role: 'sword', side: 'right', lane: 0.3, delay: 0.3 }, { role: 'sword', side: 'right', lane: 0.7, delay: 1.1 }, { role: 'sword', side: 'left', lane: 0.5, delay: 1.8 }] },
      { spawns: [{ role: 'sword', side: 'right', lane: 0.4, delay: 0.3 }, { role: 'sword', side: 'right', lane: 0.6, delay: 0.9 }] },
    ] },
  { id: 2, name: 'Gangplank', cn: '跳板', x0: 640, x1: 1280, budget: '7 · 50s',
    intro: 'A narrow bridge. Spears guard the far side — sidestep, then throw through the line.',
    waves: [
      { spawns: [{ role: 'sword', side: 'right', lane: 0.5, delay: 0.4 }, { role: 'spear', side: 'right', lane: 0.35, delay: 0.9 }] },
      { spawns: [{ role: 'spear', side: 'right', lane: 0.65, delay: 0.4 }, { role: 'sword', side: 'right', lane: 0.4, delay: 0.8 }, { role: 'spear', side: 'left', lane: 0.55, delay: 1.6 }] },
      { spawns: [{ role: 'sword', side: 'right', lane: 0.5, delay: 0.3 }, { role: 'spear', side: 'right', lane: 0.45, delay: 0.8 }] },
    ] },
  { id: 3, name: 'Archer Deck', cn: '弓兵甲板', x0: 1280, x1: 1920, budget: '8 · 60s',
    intro: 'Archers behind a shield of blades. Rush them, throw through, or crack the oil barrel.',
    waves: [
      { spawns: [{ role: 'sword', side: 'right', lane: 0.4, delay: 0.3 }, { role: 'sword', side: 'right', lane: 0.6, delay: 0.7 }, { role: 'archer', side: 'right', lane: 0.5, delay: 1.2 }], props: [{ kind: 'barrel', x: 1680, y: 540 }] },
      { spawns: [{ role: 'spear', side: 'right', lane: 0.4, delay: 0.4 }, { role: 'spear', side: 'right', lane: 0.6, delay: 0.8 }, { role: 'sword', side: 'left', lane: 0.5, delay: 1.2 }, { role: 'archer', side: 'right', lane: 0.3, delay: 1.6 }] },
      { spawns: [{ role: 'sword', side: 'right', lane: 0.5, delay: 0.4 }] },
    ] },
  { id: 4, name: 'Burning Deck', cn: '燃燒甲板', x0: 1920, x1: 2560, budget: '8 · 60s',
    intro: 'Fire on the planks. Watch the mast shadow — lure the brute underneath.',
    hazards: [{ kind: 'fire', x: 2120, y: 540, w: 120 }, { kind: 'fire', x: 2380, y: 560, w: 130 }, { kind: 'mast', x: 2280, y: 500, w: 150 }],
    waves: [
      { spawns: [{ role: 'sword', side: 'right', lane: 0.4, delay: 0.4 }, { role: 'spear', side: 'right', lane: 0.6, delay: 0.8 }], props: [{ kind: 'chicken', x: 2200, y: 560 }] },
      { spawns: [{ role: 'brute', side: 'right', lane: 0.5, delay: 0.8 }, { role: 'sword', side: 'right', lane: 0.3, delay: 1.2 }, { role: 'archer', side: 'right', lane: 0.6, delay: 1.6 }] },
      { spawns: [{ role: 'spear', side: 'right', lane: 0.4, delay: 0.4 }, { role: 'sword', side: 'left', lane: 0.6, delay: 0.9 }, { role: 'archer', side: 'right', lane: 0.5, delay: 1.3 }] },
    ] },
  { id: 5, name: 'Flagship Foredeck', cn: '旗艦前甲板', x0: 2560, x1: 3200, budget: '8 · 65s',
    intro: 'The flagship. Two brutes stalk the foredeck — pick your moment, save the heal.',
    waves: [
      { spawns: [{ role: 'brute', side: 'right', lane: 0.5, delay: 0.6 }, { role: 'spear', side: 'right', lane: 0.35, delay: 1.0 }, { role: 'archer', side: 'right', lane: 0.65, delay: 1.4 }] },
      { spawns: [{ role: 'brute', side: 'right', lane: 0.45, delay: 0.8 }, { role: 'sword', side: 'right', lane: 0.6, delay: 1.1 }, { role: 'sword', side: 'left', lane: 0.4, delay: 1.5 }, { role: 'archer', side: 'right', lane: 0.55, delay: 1.8 }], props: [{ kind: 'heal', x: 3050, y: 550 }] },
      { spawns: [{ role: 'spear', side: 'right', lane: 0.5, delay: 0.4 }] },
    ] },
  { id: 6, name: 'Command Deck', cn: '指揮台', x0: 3200, x1: 3840, budget: 'Boss + 2 · 85s',
    intro: 'YU JIN 于禁 waits on the command deck. Read his stance. Punish the charge.',
    waves: [ { spawns: [] } ],
  },
];
/** Remix variants for decks 2-5: change entry side, lane, formation, prop placement. */
export interface RemixVariant { deck: number; name: string; waves: Wave[]; propsMove?: PropPlace[] }
export const REMIX_VARIANTS: RemixVariant[] = [
  { deck: 2, name: 'B-left rush', waves: [
    { spawns: [{ role: 'spear', side: 'left', lane: 0.4, delay: 0.4 }, { role: 'sword', side: 'right', lane: 0.6, delay: 0.8 }] },
    { spawns: [{ role: 'sword', side: 'left', lane: 0.5, delay: 0.4 }, { role: 'spear', side: 'left', lane: 0.6, delay: 0.8 }, { role: 'spear', side: 'right', lane: 0.4, delay: 1.4 }] },
    { spawns: [{ role: 'sword', side: 'left', lane: 0.45, delay: 0.3 }, { role: 'spear', side: 'left', lane: 0.55, delay: 0.8 }] },
  ]},
  { deck: 2, name: 'B-pincer', waves: [
    { spawns: [{ role: 'sword', side: 'right', lane: 0.3, delay: 0.3 }, { role: 'sword', side: 'left', lane: 0.7, delay: 0.6 }, { role: 'spear', side: 'right', lane: 0.5, delay: 1.0 }] },
    { spawns: [{ role: 'spear', side: 'left', lane: 0.4, delay: 0.5 }, { role: 'spear', side: 'right', lane: 0.6, delay: 0.9 }] },
    { spawns: [{ role: 'sword', side: 'right', lane: 0.5, delay: 0.3 }, { role: 'spear', side: 'left', lane: 0.5, delay: 0.7 }] },
  ]},
  { deck: 3, name: 'C-split archers', waves: [
    { spawns: [{ role: 'archer', side: 'right', lane: 0.3, delay: 0.6 }, { role: 'sword', side: 'right', lane: 0.6, delay: 0.4 }, { role: 'sword', side: 'left', lane: 0.5, delay: 0.9 }], props: [{ kind: 'barrel', x: 1620, y: 560 }] },
    { spawns: [{ role: 'archer', side: 'right', lane: 0.7, delay: 0.6 }, { role: 'spear', side: 'right', lane: 0.4, delay: 0.4 }, { role: 'spear', side: 'left', lane: 0.6, delay: 1.0 }, { role: 'sword', side: 'right', lane: 0.5, delay: 1.3 }] },
    { spawns: [{ role: 'sword', side: 'left', lane: 0.5, delay: 0.4 }] },
  ]},
  { deck: 3, name: 'C-barrel high', waves: [
    { spawns: [{ role: 'sword', side: 'right', lane: 0.5, delay: 0.3 }, { role: 'archer', side: 'right', lane: 0.5, delay: 0.8 }, { role: 'sword', side: 'right', lane: 0.35, delay: 1.0 }], props: [{ kind: 'barrel', x: 1740, y: 500 }] },
    { spawns: [{ role: 'spear', side: 'left', lane: 0.45, delay: 0.5 }, { role: 'sword', side: 'right', lane: 0.55, delay: 0.7 }, { role: 'archer', side: 'right', lane: 0.6, delay: 1.1 }, { role: 'spear', side: 'right', lane: 0.4, delay: 1.4 }] },
    { spawns: [{ role: 'sword', side: 'right', lane: 0.5, delay: 0.4 }] },
  ]},
  { deck: 4, name: 'D-fire swap', waves: [
    { spawns: [{ role: 'spear', side: 'left', lane: 0.5, delay: 0.4 }, { role: 'sword', side: 'right', lane: 0.4, delay: 0.7 }], props: [{ kind: 'chicken', x: 2340, y: 540 }] },
    { spawns: [{ role: 'sword', side: 'left', lane: 0.4, delay: 0.5 }, { role: 'brute', side: 'right', lane: 0.6, delay: 0.9 }, { role: 'archer', side: 'right', lane: 0.4, delay: 1.3 }] },
    { spawns: [{ role: 'archer', side: 'left', lane: 0.5, delay: 0.5 }, { role: 'spear', side: 'right', lane: 0.5, delay: 0.7 }, { role: 'sword', side: 'right', lane: 0.6, delay: 1.0 }] },
  ]},
  { deck: 4, name: 'D-brute early', waves: [
    { spawns: [{ role: 'brute', side: 'right', lane: 0.5, delay: 0.4 }, { role: 'sword', side: 'left', lane: 0.4, delay: 0.8 }], props: [{ kind: 'chicken', x: 2100, y: 560 }] },
    { spawns: [{ role: 'spear', side: 'right', lane: 0.4, delay: 0.5 }, { role: 'spear', side: 'right', lane: 0.6, delay: 0.9 }, { role: 'archer', side: 'right', lane: 0.5, delay: 1.2 }] },
    { spawns: [{ role: 'sword', side: 'right', lane: 0.4, delay: 0.4 }, { role: 'archer', side: 'left', lane: 0.6, delay: 0.8 }] },
  ]},
  { deck: 5, name: 'E-archers first', waves: [
    { spawns: [{ role: 'archer', side: 'right', lane: 0.4, delay: 0.5 }, { role: 'archer', side: 'right', lane: 0.6, delay: 0.8 }, { role: 'spear', side: 'right', lane: 0.5, delay: 1.1 }] },
    { spawns: [{ role: 'brute', side: 'left', lane: 0.45, delay: 0.7 }, { role: 'brute', side: 'right', lane: 0.55, delay: 1.1 }, { role: 'sword', side: 'right', lane: 0.4, delay: 1.4 }, { role: 'sword', side: 'left', lane: 0.6, delay: 1.6 }], props: [{ kind: 'heal', x: 2990, y: 560 }] },
    { spawns: [{ role: 'spear', side: 'left', lane: 0.5, delay: 0.4 }] },
  ]},
  { deck: 5, name: 'E-brutes split', waves: [
    { spawns: [{ role: 'brute', side: 'left', lane: 0.4, delay: 0.6 }, { role: 'sword', side: 'right', lane: 0.6, delay: 0.8 }, { role: 'spear', side: 'right', lane: 0.5, delay: 1.1 }] },
    { spawns: [{ role: 'brute', side: 'right', lane: 0.6, delay: 0.7 }, { role: 'archer', side: 'right', lane: 0.4, delay: 1.0 }, { role: 'archer', side: 'left', lane: 0.55, delay: 1.3 }, { role: 'sword', side: 'right', lane: 0.5, delay: 1.5 }], props: [{ kind: 'heal', x: 3080, y: 540 }] },
    { spawns: [{ role: 'spear', side: 'right', lane: 0.5, delay: 0.4 }] },
  ]},
];
export function wavesFor(deckId: number, mode: 'arcade' | 'remix', seedNum: number): Wave[] {
  if (mode === 'arcade') return ARCADE.find(d => d.id === deckId)!.waves;
  const cands = REMIX_VARIANTS.filter(v => v.deck === deckId);
  if (cands.length === 0) return ARCADE.find(d => d.id === deckId)!.waves;
  return cands[seedNum % cands.length].waves;
}
