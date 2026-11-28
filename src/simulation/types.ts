/** Global tuning constants. Fixed tick 60Hz. */
export const TICK = 1 / 60;
export const WORLD = {
  width: 3840,        // full fleet route length (px)
  laneTop: 430,       // shallow (far) ground depth y
  laneBottom: 620,    // near ground depth y
  gravity: 2600,      // px/s^2 for airborne height z
  beltFriction: 2200,
};
export const PLAYER = {
  walkSpeed: 230,
  dashSpeed: 520,
  dashTime: 0.22,
  jumpVel: 780,
  maxHP: 100,
  grabRangeX: 46,
  grabRangeY: 18,
  specialCostOnHit: 4,
};
export type Role = 'guanyu' | 'sword' | 'spear' | 'archer' | 'brute' | 'yujin';
export type FState =
  | 'idle' | 'walk' | 'dash' | 'jump' | 'attack' | 'hit' | 'knockdown'
  | 'down' | 'wakeup' | 'grabbed' | 'hold' | 'pummel' | 'thrown' | 'defeat'
  | 'special' | 'guard' | 'volley' | 'charge' | 'recover' | 'aim';
export interface AttackDef {
  id: string; reach: number; lane: number; startup: number; active: number; recover: number;
  damage: number; knockX: number; knockdown?: boolean; armor?: boolean; hitstop: number;
}
export const ATTACKS: Record<string, AttackDef> = {
  g1_jab:   { id:'g1_jab',   reach: 78,  lane: 26, startup: 0.09, active: 0.10, recover: 0.16, damage: 8,  knockX: 60,  hitstop: 0.05 },
  g2_slash: { id:'g2_slash', reach: 92,  lane: 30, startup: 0.10, active: 0.10, recover: 0.18, damage: 10, knockX: 110, hitstop: 0.06 },
  g3_rising:{ id:'g3_rising',reach: 88,  lane: 30, startup: 0.12, active: 0.12, recover: 0.22, damage: 12, knockX: 90,  hitstop: 0.07 },
  g4_heavy: { id:'g4_heavy', reach: 104, lane: 34, startup: 0.16, active: 0.12, recover: 0.34, damage: 18, knockX: 340, knockdown: true, hitstop: 0.11 },
  g_dash:   { id:'g_dash',   reach: 96,  lane: 30, startup: 0.08, active: 0.12, recover: 0.26, damage: 14, knockX: 300, knockdown: true, hitstop: 0.09 },
  g_jumpN:  { id:'g_jumpN',  reach: 84,  lane: 30, startup: 0.06, active: 0.16, recover: 0.18, damage: 13, knockX: 160, hitstop: 0.07 },
  g_jumpM:  { id:'g_jumpM',  reach: 92,  lane: 32, startup: 0.06, active: 0.18, recover: 0.18, damage: 14, knockX: 220, hitstop: 0.07 },
  g_pummel: { id:'g_pummel', reach: 50,  lane: 24, startup: 0.05, active: 0.08, recover: 0.14, damage: 6,  knockX: 20,  hitstop: 0.04 },
  g_throw:  { id:'g_throw',  reach: 130, lane: 40, startup: 0.10, active: 0.22, recover: 0.26, damage: 16, knockX: 560, knockdown: true, hitstop: 0.08 },
  g_special:{ id:'g_special', reach: 128, lane: 52, startup: 0.12, active: 0.18, recover: 0.38, damage: 22, knockX: 380, knockdown: true, hitstop: 0.13 },
  sword_cut:{ id:'sword_cut',reach: 62,  lane: 20, startup: 0.34, active: 0.12, recover: 0.42, damage: 7,  knockX: 120, hitstop: 0.06 },
  spear_thrust:{ id:'spear_thrust', reach: 118, lane: 14, startup: 0.52, active: 0.12, recover: 0.55, damage: 9, knockX: 170, hitstop: 0.06 },
  brute_swing:{ id:'brute_swing', reach: 96, lane: 34, startup: 0.62, active: 0.14, recover: 0.85, damage: 16, knockX: 360, knockdown: true, armor: true, hitstop: 0.10 },
  yujin_s1: { id:'yujin_s1', reach: 88,  lane: 26, startup: 0.30, active: 0.10, recover: 0.22, damage: 10, knockX: 180, hitstop: 0.07 },
  yujin_s2: { id:'yujin_s2', reach: 92,  lane: 26, startup: 0.22, active: 0.10, recover: 0.40, damage: 12, knockX: 300, knockdown: true, hitstop: 0.08 },
  yujin_leap:{ id:'yujin_leap', reach: 110, lane: 40, startup: 0.45, active: 0.14, recover: 0.55, damage: 16, knockX: 380, knockdown: true, hitstop: 0.10 },
  yujin_charge:{ id:'yujin_charge', reach: 70, lane: 26, startup: 0.30, active: 0.60, recover: 0.60, damage: 15, knockX: 420, knockdown: true, armor: true, hitstop: 0.09 },
  arrow:    { id:'arrow',    reach: 30,  lane: 12, startup: 0.00, active: 1.40, recover: 0.00, damage: 8,  knockX: 140, hitstop: 0.05 },
  barrel:   { id:'barrel',   reach: 110, lane: 70, startup: 0.00, active: 0.12, recover: 0.00, damage: 30, knockX: 420, knockdown: true, hitstop: 0.12 },
  mast:     { id:'mast',     reach: 120, lane: 90, startup: 0.90, active: 0.15, recover: 0.00, damage: 26, knockX: 380, knockdown: true, hitstop: 0.12 },
};
