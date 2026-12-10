import atlasUrl from './realism/guan-yu-jab.webp?url'
import soldierUrl from './realism/soldier.webp?url'
import deckUrl from './realism/prow.webp?url'
import atlasText from './realism/guan-yu-jab.json?raw'
import { MOVES } from './run'
import type { Fighter } from './run'

export const REALISM_FILES = { atlas: atlasUrl, soldier: soldierUrl, deck: deckUrl }
const atlas = JSON.parse(atlasText) as { cell: [number, number]; pivot: [number, number]; columns: number; scale: number }

/** Contact at the first active tick; reverse the same uncut source span for recovery. */
export function jabFrame(tick: number) {
  const { start, active, end } = MOVES.jab
  if (tick < start) return Math.max(0, Math.min(6, Math.floor(tick * 7 / start)))
  if (tick < start + active) return 7
  return Math.max(0, 7 - Math.ceil((tick - start - active + 1) * 7 / end))
}

export function pilotHero(c: CanvasRenderingContext2D, image: CanvasImageSource, f: Fighter) {
  if (f.action && f.action.name !== 'jab' || f.down || f.dead || f.stun || f.z || f.dash) return false
  const gait = (f.moving ? Math.sin(f.motion * .21) : 0)
  const frame = f.action ? jabFrame(f.action.t) : 0
  const [w = 628, h = 432] = atlas.cell
  const [px = 266, py = 427] = atlas.pivot
  c.save(); c.translate(f.x, f.y - Math.abs(gait) * 1.6); c.scale(f.face * atlas.scale, atlas.scale)
  if (f.moving) c.transform(1, 0, -.045 + gait * .025, 1, 0, 0)
  c.drawImage(image, (frame % atlas.columns) * w, Math.floor(frame / atlas.columns) * h, w, h, -px, -py, w, h)
  c.restore()
  return true
}

export function pilotSoldier(c: CanvasRenderingContext2D, image: CanvasImageSource, f: Fighter, held: boolean) {
  const tip = f.action ? Math.min(1, f.action.t / MOVES[f.action.name].start) : 0
  const shift = f.action ? (tip < 1 ? -4 * tip : 7 * Math.exp(-(f.action.t - MOVES[f.action.name].start) / 8)) : 0
  const walk = f.moving ? Math.sin(f.motion * .17) : 0
  c.save(); c.translate(f.x, f.y - f.z - Math.abs(walk) * 1.7); c.scale(f.face, 1)
  if (f.down || f.dead || f.thrown) { c.translate(0, -12); c.rotate(-Math.min(1.46, (f.dead || (f.down ? 40 : 13)) * .06)) }
  else c.transform(1, 0, -.01 * (shift + walk) + (held || f.stun ? .18 : 0), 1, 0, 0)
  c.globalAlpha = f.dead > 48 ? Math.max(0, (94 - f.dead) / 46) : 1
  c.drawImage(image, -35 + shift, -128, 86, 129)
  c.restore()
}

export function pilotDeck(c: CanvasRenderingContext2D, image: CanvasImageSource) {
  // Squeeze the sky, not the walkable timber strip. The feet of every legal lane remain on deck.
  c.drawImage(image, 0, 32, 1248, 548, 0, 0, 960, 342)
  c.drawImage(image, 0, 580, 1248, 252, 0, 342, 960, 198)
}
