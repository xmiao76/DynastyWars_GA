import atlasUrl from './realism/guan-yu-jab.webp?url'
import walkUrl from './realism/guan-yu-walk.webp?url'
import walkText from './realism/guan-yu-walk.json?raw'
import reachUrl from './realism/guan-yu-reach.webp?url'
import jumpUrl from './realism/guan-yu-jump.webp?url'
import jumpText from './realism/guan-yu-jump.json?raw'
import soldierUrl from './realism/soldier.webp?url'
import swordSweepUrl from './realism/soldier-sweep.webp?url'
import spearUrl from './realism/spearman.webp?url'
import archerUrl from './realism/archer.webp?url'
import bruteUrl from './realism/brute.webp?url'
import bossUrl from './realism/yu-jin.webp?url'
import deckUrl from './realism/prow.webp?url'
import gangplankUrl from './realism/gangplank.webp?url'
import archerDeckUrl from './realism/archer-deck.webp?url'
import burningDeckUrl from './realism/burning-deck.webp?url'
import foredeckUrl from './realism/foredeck.webp?url'
import commandDeckUrl from './realism/command-deck.webp?url'
import { WIDTH, HEIGHT } from './fleet'
import atlasText from './realism/guan-yu-jab.json?raw'
import { MOVES } from './run'
import type { Fighter } from './run'

export const DECK_PLATES = [
  { url: deckUrl, top: 32, rail: 580, bottom: 832, floor: 342 },
  { url: gangplankUrl, top: 16, rail: 542, bottom: 788, floor: 368 },
  { url: archerDeckUrl, top: 0, rail: 582, bottom: 832, floor: 338 },
  { url: burningDeckUrl, top: 16, rail: 588, bottom: 832, floor: 344 },
  { url: foredeckUrl, top: 0, rail: 545, bottom: 832, floor: 341 },
  { url: commandDeckUrl, top: 0, rail: 603, bottom: 832, floor: 340 },
] as const
export const REALISM_FILES = { atlas: atlasUrl, walk: walkUrl, reach: reachUrl, jump: jumpUrl, sword: soldierUrl, swordSweep: swordSweepUrl,
  spear: spearUrl, archer: archerUrl, brute: bruteUrl, boss: bossUrl }
// Registered source rectangles: x/y origin relative to the feet, then display size.
const enemyRect = {
  sword: [-35, -128, 86, 129],
  spear: [-50, -134, 103, 137],
  archer: [-33, -129, 65, 132],
  brute: [-26, -154, 61, 157],
  boss: [-31, -151, 62, 154],
} as const
type Atlas = { cell: [number, number]; pivot: [number, number]; columns: number; scale: number }
const atlas = JSON.parse(atlasText) as Atlas
const walk = JSON.parse(walkText) as Atlas & { cycleTicks: number; sourceFrames: number[] }
const jump = JSON.parse(jumpText) as Atlas

/** The deterministic movement counter stops on pauses and hit-stop. */
export function walkFrame(motion: number) {
  return Math.floor((motion % walk.cycleTicks) * walk.sourceFrames.length / walk.cycleTicks)
}

/** Contact at the first active tick; reverse the same uncut source span for recovery. */
export function jabFrame(tick: number) {
  const { start, active, end } = MOVES.jab
  if (tick < start) return Math.max(0, Math.min(6, Math.floor(tick * 7 / start)))
  if (tick < start + active) return 7
  return Math.max(0, 7 - Math.ceil((tick - start - active + 1) * 7 / end))
}

export function pilotHero(c: CanvasRenderingContext2D, jabImage: CanvasImageSource, walkImage: CanvasImageSource, f: Fighter) {
  if ((f.action && f.action.name !== 'jab' && !f.action.release) || f.down || f.dead || f.z || f.dash) return false
  const walking = f.moving && !f.action && !f.stun
  const pack = walking ? walk : atlas
  const frame = f.action?.name === 'jab' ? jabFrame(f.action.t) : walking ? walkFrame(f.motion) : 0
  const [w, h] = pack.cell
  const [px, py] = pack.pivot
  c.save(); c.translate(f.x, f.y); c.scale(f.face * pack.scale, pack.scale)
  if (f.stun) c.transform(1, 0, .095 * Math.min(1, f.stun / 12), 1, 0, 0)
  c.drawImage(walking ? walkImage : jabImage, (frame % pack.columns) * w, Math.floor(frame / pack.columns) * h, w, h, -px, -py, w, h)
  c.restore()
  return true
}

/** Map existing jump velocity to the pose sequence. Physics owns all vertical travel. */
export function jumpFrame(z: number, vz: number, landPose = 0) {
  if (z <= 0) return landPose > 0 ? 9 + Math.min(2, Math.floor((9 - landPose) / 3)) : undefined
  return Math.min(8, Math.max(0, Math.floor((9.2 - vz) / 2.05)))
}

export function paintJump(c: CanvasRenderingContext2D, image: CanvasImageSource, f: Fighter) {
  if (f.action || f.down || f.dead || f.stun) return false
  const frame = jumpFrame(f.z, f.vz, f.moving ? 0 : f.landPose)
  if (frame === undefined) return false
  const [w, h] = jump.cell
  const [x, y] = jump.pivot
  c.save(); c.translate(f.x, f.y - f.z); c.scale(f.face * jump.scale, jump.scale)
  c.drawImage(image, frame % jump.columns * w, Math.floor(frame / jump.columns) * h, w, h, -x, -y, w, h)
  c.restore()
  return true
}

// Source hand/foot registration: palm (231, 104), stance origin (155, 400).
const reachScale = .366
const reachHandY = (104 - 400) * reachScale
export function paintGrapple(c: CanvasRenderingContext2D, image: CanvasImageSource, hero: Fighter, victim?: Fighter) {
  const release = hero.action?.release ? hero.action.t - MOVES.heavy.start - MOVES.heavy.active : undefined
  if ((!victim && (release === undefined || release >= 13)) || hero.dead || hero.down) return false
  // Register the palm to the held fighter's upper collar without moving
  // either ground anchor or gameplay position.
  const target = victim ? (victim.x - hero.x) * hero.face + 6 : 34 + (release ?? 0) * .28
  const lean = Math.max(-.10, Math.min(.10, (target - (231 - 155) * reachScale) / reachHandY))
  c.save(); c.translate(hero.x, hero.y - hero.z); c.scale(hero.face, 1)
  c.transform(1, 0, lean, 1, 0, 0)
  c.drawImage(image, -155 * reachScale, -400 * reachScale, 410 * reachScale, 408 * reachScale)
  c.restore()
  return true
}

export function swordSweepFrame(tick: number) {
  const { start, active, end } = MOVES.sword
  if (tick < start) return tick < start * .4 ? 0 : tick < start * .7 ? 1 : tick < start - 3 ? 2 : 3
  if (tick < start + active) return tick === start ? 4 : 5
  return tick < start + active + end * .5 ? 6 : 7
}

export function paintSwordSweep(c: CanvasRenderingContext2D, image: CanvasImageSource, f: Fighter) {
  if (f.role !== 'sword' || f.action?.name !== 'sword' || f.down || f.dead || f.thrown) return false
  const frame = swordSweepFrame(f.action.t)
  c.save(); c.translate(f.x, f.y - f.z); c.scale(f.face, 1)
  c.drawImage(image, frame % 4 * 348, Math.floor(frame / 4) * 430, 348, 430, -38.3, -129.9, 109.2, 135.3)
  c.restore()
  return true
}

export function paintEnemy(c: CanvasRenderingContext2D, image: CanvasImageSource, f: Fighter, role: keyof typeof enemyRect, held: boolean) {
  const [x, y, w, h] = enemyRect[role]
  const tip = f.action ? Math.min(1, f.action.t / MOVES[f.action.name].start) : 0
  const shift = f.action ? (tip < 1 ? -4 * tip : 7 * Math.exp(-(f.action.t - MOVES[f.action.name].start) / 8)) : 0
  const walk = f.moving ? Math.sin(f.motion * .17) : 0
  c.save(); c.translate(f.x, f.y - f.z - Math.abs(walk) * 1.7); c.scale(f.face, 1)
  if (f.down || f.dead || f.thrown) { c.translate(0, -12); c.rotate(-Math.min(1.46, (f.dead || (f.down ? 40 : 13)) * .06)) }
  else c.transform(1, 0, -.01 * (shift + walk) + (held || f.stun ? .18 : 0), 1, 0, 0)
  c.globalAlpha = f.dead > 48 ? Math.max(0, (94 - f.dead) / 46) : 1
  c.drawImage(image, x + shift, y, w, h)
  c.restore()
}

export function paintDeck(c: CanvasRenderingContext2D, image: CanvasImageSource, plate: typeof DECK_PLATES[number]) {
  // Register the photographed back rail to the authored walkable lane.
  const { top, rail, bottom, floor } = plate
  c.drawImage(image, 0, top, 1248, rail - top, 0, 0, WIDTH, floor)
  c.drawImage(image, 0, rail, 1248, bottom - rail, 0, floor, WIDTH, HEIGHT - floor)
}
