import atlasUrl from './realism/guan-yu-jab.webp?url'
import walkUrl from './realism/guan-yu-walk.webp?url'
import walkText from './realism/guan-yu-walk.json?raw'
import reachUrl from './realism/guan-yu-reach.webp?url'
import jumpUrl from './realism/guan-yu-jump.webp?url'
import jumpText from './realism/guan-yu-jump.json?raw'
import soldierUrl from './realism/soldier.webp?url'
import soldierRecoilUrl from './realism/soldier-recoil.webp?url'
import swordSweepUrl from './realism/soldier-sweep.webp?url'
import spearUrl from './realism/spearman.webp?url'
import thrustUrl from './realism/spearman-thrust.webp?url'
import thrustText from './realism/spearman-thrust.json?raw'
import archerUrl from './realism/archer.webp?url'
import shotUrl from './realism/archer-shot.webp?url'
import shotText from './realism/archer-shot.json?raw'
import bruteUrl from './realism/brute.webp?url'
import crushUrl from './realism/brute-crush.webp?url'
import crushText from './realism/brute-crush.json?raw'
import bossUrl from './realism/yu-jin.webp?url'
import chargeUrl from './realism/yu-jin-charge.webp?url'
import chargeText from './realism/yu-jin-charge.json?raw'
import deckUrl from './realism/prow.webp?url'
import gangplankUrl from './realism/gangplank.webp?url'
import archerDeckUrl from './realism/archer-deck.webp?url'
import burningDeckUrl from './realism/burning-deck.webp?url'
import foredeckUrl from './realism/foredeck.webp?url'
import commandDeckUrl from './realism/command-deck.webp?url'
import propsUrl from './realism/fleet-props.webp?url'
import arrowUrl from './realism/fleet-arrow.svg?no-inline'
import deckFireUrl from './realism/deck-fire.webp?url'
import mastUrl from './realism/fallen-mast.webp?url'
import heavyUrl from './realism/guan-yu-heavy.webp?url'
import heavyText from './realism/guan-yu-heavy.json?raw'
import riseUrl from './realism/guan-yu-rise.webp?url'
import soldierWalkUrl from './realism/soldier-walk.webp?url'
import soldierWalkText from './realism/soldier-walk.json?raw'
import spearWalkUrl from './realism/spearman-walk.webp?url'
import spearWalkText from './realism/spearman-walk.json?raw'
import archerWalkUrl from './realism/archer-walk.webp?url'
import archerWalkText from './realism/archer-walk.json?raw'
import bruteWalkUrl from './realism/brute-walk.webp?url'
import bruteWalkText from './realism/brute-walk.json?raw'
import bossWalkUrl from './realism/yu-jin-walk.webp?url'
import bossWalkText from './realism/yu-jin-walk.json?raw'
import signalFlagUrl from './realism/signal-flag.webp?url'
import signalPoseUrl from './realism/yu-jin-signal.webp?url'
import { WIDTH, HEIGHT } from './fleet'
import type { PropKind } from './fleet'
import atlasText from './realism/guan-yu-jab.json?raw'
import { JUMP_SPEED, MOVES, PUMMEL_POSE_TICKS, THROW_LIFT, THROW_SPEED_Y } from './run'
import { oval } from './scenery'
import type { Arrow, Fighter } from './run'

export const DECK_PLATES = [
  { url: deckUrl, top: 32, rail: 580, bottom: 832, floor: 342 },
  { url: gangplankUrl, top: 16, rail: 542, bottom: 788, floor: 368 },
  { url: archerDeckUrl, top: 0, rail: 582, bottom: 832, floor: 338 },
  { url: burningDeckUrl, top: 16, rail: 588, bottom: 832, floor: 344 },
  { url: foredeckUrl, top: 0, rail: 545, bottom: 832, floor: 341 },
  { url: commandDeckUrl, top: 0, rail: 603, bottom: 832, floor: 340 },
] as const
export const REALISM_FILES = { atlas: atlasUrl, walk: walkUrl, reach: reachUrl, jump: jumpUrl, sword: soldierUrl, swordSweep: swordSweepUrl, soldierWalk: soldierWalkUrl, soldierRecoil: soldierRecoilUrl,
  spear: spearUrl, spearWalk: spearWalkUrl, thrust: thrustUrl, archer: archerUrl, archerWalk: archerWalkUrl, shot: shotUrl, brute: bruteUrl, bruteWalk: bruteWalkUrl, crush: crushUrl, boss: bossUrl, bossWalk: bossWalkUrl, charge: chargeUrl, props: propsUrl, arrow: arrowUrl, deckFire: deckFireUrl, mast: mastUrl, heavy: heavyUrl, rise: riseUrl, signalFlag: signalFlagUrl, signalPose: signalPoseUrl }

export function paintArrow(c: CanvasRenderingContext2D, image: CanvasImageSource, arrow: Arrow) {
  // Draw at bow height above the unchanged ground lane. The release offset
  // clears the bow on the first painted tick and decays during flight.
  const x = arrow.x + arrow.dir * Math.max(0, (arrow.life - 76) * 4.5)
  c.save(); c.translate(x, arrow.y - 103); c.scale(arrow.dir, 1)
  c.drawImage(image, -34, -3.5, 42, 7)
  c.restore()
}

export function paintDeckFire(c: CanvasRenderingContext2D, image: CanvasImageSource, x: number, y: number, age: number, phase: number) {
  const frame = (Math.floor(age / 5) + phase) % 5
  c.save(); c.translate(x,y)
  // The warm footprint stays on the deck, under the moving flame and fighters.
  c.save(); c.scale(43,15)
  const glow = c.createRadialGradient(0,0,0,0,0,1)
  glow.addColorStop(0,'#ef77205c'); glow.addColorStop(.65,'#9e3a2053'); glow.addColorStop(1,'#80281800')
  oval(c,glow,0,0,1,1)
  c.restore()
  c.drawImage(image,frame*128,0,128,112,-43,-51,86,57)
  c.restore()
}

const propSlot: Record<PropKind, number> = {crate:0, barrel:1, bun:2, chicken:3}
export function paintProp(c: CanvasRenderingContext2D, image: CanvasImageSource, kind: PropKind, x: number, y: number, age: number) {
  const slot = propSlot[kind]
  oval(c,'#0c1219aa',x,y,kind==='crate'?27:23,5)
  if (kind === 'bun' || kind === 'chicken') oval(c,'#e2b07545',x,y-1,24+Math.sin(age*.07)*2,6)
  c.drawImage(image,slot%2*128,Math.floor(slot/2)*112,128,112,x-32,y-53,64,56)
}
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
const thrust = JSON.parse(thrustText) as Atlas
const shot = JSON.parse(shotText) as Atlas
const crush = JSON.parse(crushText) as Atlas
const charge = JSON.parse(chargeText) as Atlas
const heavy = JSON.parse(heavyText) as Atlas
type WalkAtlas = Atlas & { cycleTicks: number; sourceFrames: number[] }
const enemyWalk = {
  sword: JSON.parse(soldierWalkText) as WalkAtlas,
  spear: JSON.parse(spearWalkText) as WalkAtlas,
  archer: JSON.parse(archerWalkText) as WalkAtlas,
  brute: JSON.parse(bruteWalkText) as WalkAtlas,
  boss: JSON.parse(bossWalkText) as WalkAtlas,
}

/** The deterministic movement counter stops on pauses and hit-stop. */
export const WALK_CYCLE_TICKS = walk.cycleTicks
export function walkFrame(motion: number) {
  return Math.floor((motion % WALK_CYCLE_TICKS) * walk.sourceFrames.length / WALK_CYCLE_TICKS)
}

/** Contact at the first active tick; reverse the same uncut source span for recovery. */
export function jabFrame(tick: number) {
  const { start, active, end } = MOVES.jab
  if (tick < start) return Math.max(0, Math.min(6, Math.floor(tick * 7 / start)))
  if (tick < start + active) return 7
  return Math.max(0, 7 - Math.ceil((tick - start - active + 1) * 7 / end))
}

// Contact styling for moves without dedicated footage. Keep the original
// textured silhouette and two-handed prop; never switch to drawn characters.
const heroContact = {
  slash: [.18, .14], dash: [.13, .23],
  chop: [.27, .14], airSlash: [.15, .19], cleave: [.25, .22],
} as const

export function paintHero(c: CanvasRenderingContext2D, jabImage: CanvasImageSource, walkImage: CanvasImageSource, f: Fighter) {
  const fallen = !!(f.down || f.dead)
  const action = fallen || f.stun || f.action?.release ? undefined : f.action
  const walking = f.moving && !action && !f.action?.release && !f.stun && !fallen && !f.z
  const pack = walking ? walk : atlas
  const frame = action ? jabFrame(action.name === 'jab' ? action.t : retimeJab(action)) : walking ? walkFrame(f.dash ? Math.floor(f.motion * 1.5) : f.motion) : 0
  const [w, h] = pack.cell
  const [px, py] = pack.pivot
  c.save(); c.translate(f.x, f.y - f.z); c.scale(f.face, 1)
  if (fallen) {
    const fall = f.dead ? Math.min(1, f.dead / 9) : Math.min(1, f.down / 10)
    c.translate(0, -12 * fall); c.rotate(-1.46 * fall)
  } else if (f.stun || f.dash) {
    c.transform(1, 0, f.stun ? .095 * Math.min(1, f.stun / 12) : -.16, 1, 0, 0)
  } else if (action && Object.hasOwn(heroContact, action.name)) {
    const [angle, lean] = heroContact[action.name as keyof typeof heroContact]
    const { start, active, end } = MOVES[action.name]
    const weight = action.t < start ? -.32 * action.t / start : Math.max(0, 1 - Math.max(0, action.t - start - active) / end)
    c.translate(0, -29); c.rotate(angle * weight); c.translate(0, 29)
    c.transform(1, 0, -lean * weight, 1, 0, 0)
  }
  c.scale(pack.scale, pack.scale)
  c.drawImage(walking ? walkImage : jabImage, (frame % pack.columns) * w, Math.floor(frame / pack.columns) * h, w, h, -px, -py, w, h)
  c.restore()
}

export function heavyFrame(tick: number) {
  const { start, active, end } = MOVES.heavy
  const windup = [0, 1, 2, 3, 3, 4, 4, 4, 5, 5, 6, 7] as const
  if (tick < start) return windup[Math.max(0, Math.min(windup.length - 1, Math.floor(tick * windup.length / start)))]!
  if (tick < start + active) return 8 + Math.min(1, Math.floor((tick - start) * 2 / active))
  return 10 + Math.min(4, Math.floor((tick - start - active) * 5 / end))
}

export function riseFrame(tick: number) {
  const { start, active, end } = MOVES.rise
  // Lower from guard, then cross the contact plane on the first active tick.
  const windup = [4, 3, 2, 1, 0, 0, 0, 1, 2, 3]
  if (tick < start) return windup[Math.max(0, Math.floor(tick * windup.length / start))]!
  if (tick < start + active) return 4 + Math.floor((tick - start) * 5 / active)
  return 8 - Math.min(4, Math.floor((tick - start - active) * 4 / (end - 1)))
}

export function paintRise(c: CanvasRenderingContext2D, image: CanvasImageSource, f: Fighter) {
  if (f.action?.name !== 'rise' || f.down || f.dead || f.stun) return false
  const key = riseFrame(f.action.t)
  const { cell: [w, h], pivot: [x, y], scale } = heavy
  c.save(); c.translate(f.x, f.y - f.z); c.scale(f.face * scale, scale)
  c.drawImage(image, key % 3 * w, Math.floor(key / 3) * h, w, h, -x, -y, w, h)
  c.restore()
  return true
}

export function paintHeavy(c: CanvasRenderingContext2D, image: CanvasImageSource, f: Fighter) {
  if (f.action?.name !== 'heavy' || f.action.release || f.down || f.dead || f.stun) return false
  const frame = heavyFrame(f.action.t)
  const { cell: [w, h], pivot: [x, y], columns, scale } = heavy
  c.save(); c.translate(f.x, f.y - f.z); c.scale(f.face * scale, scale)
  c.drawImage(image, frame % columns * w, Math.floor(frame / columns) * h, w, h, -x, -y, w, h)
  c.restore()
  return true
}

function retimeJab(action: NonNullable<Fighter['action']>) {
  const { start, active, end } = MOVES[action.name]
  const jab = MOVES.jab
  if (action.t < start) return action.t / start * jab.start
  if (action.t < start + active) return jab.start
  return jab.start + jab.active + (action.t - start - active) / end * jab.end
}

/** Map existing jump velocity to the pose sequence. Physics owns all vertical travel. */
export function jumpFrame(z: number, vz: number, landPose = 0) {
  if (z <= 0) return landPose > 0 ? 9 + Math.min(2, Math.floor((9 - landPose) / 3)) : undefined
  return Math.min(8, Math.max(0, Math.floor((1 - vz / JUMP_SPEED) * 4.5)))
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

// Collar markers on the three grabbable roles, in their source-image coordinates.
const collar = { sword: [118, 92, 274, 410], spear: [156, 86, 285, 380], archer: [106, 78, 183, 377] } as const
const reachScale = .366
const handX = (231 - 155) * reachScale
const handY = (104 - 400) * reachScale
const holdShape = (victim: Fighter) => {
  const pulse = ((victim.pummelPose ?? 0) / PUMMEL_POSE_TICKS) ** 2
  return { skew: .055 + .10 * pulse, height: 1 - .05 * pulse }
}
const airborneTilt = (vz: number) => .19 + Math.min(1.28, Math.max(0, THROW_SPEED_Y - vz) * .23)
function throwPivot(h: number, angle: number, z: number) {
  return { hip: -h * .44, settle: h * .30 * Math.sin(Math.abs(angle)) * Math.max(0, 1 - z / 32) }
}

function gripJoint(victim: Fighter, face: number, launch?: {x: number; y: number}) {
  if (victim.role !== 'sword' && victim.role !== 'spear' && victim.role !== 'archer') return undefined
  const [left, top, w, h] = enemyRect[victim.role]
  const [sx, sy, sw, sh] = collar[victim.role]
  const x = left + w * sx / sw, y = top + h * sy / sh
  if (launch) {
    const angle = airborneTilt(THROW_SPEED_Y)
    const { hip, settle } = throwPivot(h, angle, THROW_LIFT)
    return { x: launch.x - face * (x * Math.cos(angle) - (y - hip) * Math.sin(angle)),
      y: launch.y - THROW_LIFT + hip + settle + x * Math.sin(angle) + (y - hip) * Math.cos(angle) }
  }
  const { skew, height } = holdShape(victim)
  return { x: victim.x - face * (x + y * skew), y: victim.y - victim.z + y * height }
}

export function paintGrapple(c: CanvasRenderingContext2D, image: CanvasImageSource, hero: Fighter, victim?: Fighter, launched?: Fighter) {
  const launch = hero.action?.release
  const release = launch ? hero.action!.t - MOVES.heavy.start - MOVES.heavy.active : undefined
  const pulse = (hero.pummelPose ?? 0) / PUMMEL_POSE_TICKS
  const pummel = pulse > 0 && (victim || (!hero.moving && !hero.z && !hero.action))
  if ((!victim && !pummel && (release === undefined || release >= 13)) || hero.dead || hero.down || hero.stun) return false
  const joint = victim ? gripJoint(victim, hero.face) : launch && launched ? gripJoint(launched, hero.face, launch) : undefined
  // At launch the palm meets the same painted collar. Once detached, the hand
  // follows through toward guard rather than tracking the moving victim.
  const face = launch ? Math.sign(launch.x - hero.x) || hero.face : hero.face
  const follow = release === undefined ? 1 : Math.max(0, 1 - release / 9)
  const fromY = hero.y - hero.z
  const targetX = joint ? handX + ((joint.x - hero.x) * face - handX) * follow : handX + 12 * pulse * pulse
  const targetY = joint ? handY + (joint.y - fromY - handY) * follow : handY
  c.save(); c.translate(hero.x, fromY); c.scale(face, 1)
  c.transform(1, 0, (targetX - handX) / handY, targetY / handY, 0, 0)
  c.drawImage(image, -155 * reachScale, -400 * reachScale, 410 * reachScale, 408 * reachScale)
  c.restore()
  return true
}

const ENTRANCE_TICKS = 24

/** Presentation only: the fighter waits at its authored spawn until entry reaches zero. */
export function entrancePose(f: Fighter) {
  if (f.role === 'hero' || f.entry <= 0 || f.entry >= ENTRANCE_TICKS) return undefined
  const progress = 1 - f.entry / ENTRANCE_TICKS
  const face = f.x < WIDTH / 2 ? 1 : -1
  return {
    opacity: progress * progress * (3 - 2 * progress),
    figure: { ...f, x:f.x - face * f.entry * 1.65, face, moving:true, motion:ENTRANCE_TICKS - f.entry },
  }
}

export function paintEnemyWalk(c: CanvasRenderingContext2D, image: CanvasImageSource, f: Fighter) {
  if (f.role === 'hero' || !f.moving || f.action || f.stun || f.down || f.dead || f.thrown || f.z) return false
  const {cell:[w,h],pivot:[x,y],columns,scale,cycleTicks,sourceFrames} = enemyWalk[f.role]
  const key = Math.floor((Math.max(0, f.motion - 1) % cycleTicks) * sourceFrames.length / cycleTicks)
  const frame = f.role === 'archer' && f.backstep ? sourceFrames.length - 1 - key : key
  c.save(); c.translate(f.x,f.y); c.scale(f.face*scale,scale)
  c.drawImage(image,frame%columns*w,Math.floor(frame/columns)*h,w,h,-x,-y,w,h)
  c.restore()
  return true
}

export function swordSweepFrame(tick: number) {
  const { start, active, end } = MOVES.sword
  if (tick < start) return tick < start * .4 ? 0 : tick < start * .7 ? 1 : tick < start - 3 ? 2 : 3
  if (tick < start + active) return tick === start ? 4 : 5
  return tick < start + active + end * .5 ? 6 : 7
}

export function paintSoldierRecoil(c: CanvasRenderingContext2D, image: CanvasImageSource, f: Fighter) {
  if (f.role !== 'sword' || !f.stun || f.action || f.down || f.dead || f.thrown || f.z) return false
  // Use the existing stun clock. Hit-stop holds the contact key without a separate timer.
  const elapsed = 20 - f.stun
  const key = elapsed < 2 ? 0 : elapsed < 5 ? 1 : elapsed < 9 ? 2 : elapsed < 13 ? 3 : elapsed < 17 ? 4 : 5
  const w = 326, h = 424, sx = 86 / 274, sy = 129 / 410
  c.save(); c.translate(f.x,f.y); c.scale(f.face * sx,sy)
  // The base cutout starts at (38, 8) inside every cell; keep its guard registration.
  c.drawImage(image,key%3*w,Math.floor(key/3)*h,w,h,-35/sx-38,-128/sy-8,w,h)
  c.restore()
  return true
}

export function paintSwordSweep(c: CanvasRenderingContext2D, image: CanvasImageSource, f: Fighter) {
  if (f.role !== 'sword' || f.action?.name !== 'sword' || f.down || f.dead || f.thrown) return false
  const frame = swordSweepFrame(f.action.t)
  c.save(); c.translate(f.x, f.y - f.z); c.scale(f.face, 1)
  c.drawImage(image, frame % 4 * 348, Math.floor(frame / 4) * 430, 348, 430, -38.3, -129.9, 109.2, 135.3)
  c.restore()
  return true
}

/** Read the planted tell, then expose the full, level spear on the first active tick. */
export function spearThrustFrame(tick: number) {
  const { start, active, end } = MOVES.thrust
  if (tick < start) return Math.min(6, Math.floor(Math.max(0, tick) * 7 / start))
  if (tick < start + active) return 7
  return Math.min(11, 8 + Math.floor((tick - start - active) * 4 / end))
}

export function paintSpearThrust(c: CanvasRenderingContext2D, image: CanvasImageSource, f: Fighter) {
  if (f.role !== 'spear' || f.action?.name !== 'thrust' || f.down || f.dead || f.stun || f.thrown) return false
  const frame = spearThrustFrame(f.action.t)
  const { cell: [w, h], pivot: [x, y], columns, scale } = thrust
  c.save(); c.translate(f.x, f.y - f.z); c.scale(f.face * scale, scale)
  c.drawImage(image, frame % columns * w, Math.floor(frame / columns) * h, w, h, -x, -y, w, h)
  c.restore()
  return true
}

/** Draw into a sustained aim, then release on the tick that spawns the arrow. */
export function archerShotFrame(tick: number) {
  const { start, active, end } = MOVES.shot
  if (tick < start) return Math.min(7, Math.floor(Math.max(0, tick) * 8 / (start * .71)))
  if (tick < start + active) return 8
  return Math.min(11, 8 + Math.floor((tick - start - active) * 4 / end))
}

export function paintArcherShot(c: CanvasRenderingContext2D, image: CanvasImageSource, f: Fighter) {
  if (f.role !== 'archer' || f.action?.name !== 'shot' || f.down || f.dead || f.stun || f.thrown) return false
  const frame = archerShotFrame(f.action.t)
  const { cell: [w, h], pivot: [x, y], columns, scale } = shot
  c.save(); c.translate(f.x, f.y - f.z); c.scale(f.face * scale, scale)
  c.drawImage(image, frame % columns * w, Math.floor(frame / columns) * h, w, h, -x, -y, w, h)
  c.restore()
  return true
}

export function bruteCrushFrame(tick: number) {
  const { start, active, end } = MOVES.crush
  if (tick < start) return Math.min(8, Math.floor(Math.max(0, tick) * 9 / start))
  if (tick < start + active) return tick < start + 4 ? 9 : 10
  return Math.min(15, 11 + Math.floor((tick - start - active) * 5 / end))
}

export function paintBruteCrush(c: CanvasRenderingContext2D, image: CanvasImageSource, f: Fighter) {
  if (f.role !== 'brute' || f.action?.name !== 'crush' || f.down || f.dead || f.stun || f.thrown) return false
  const frame = bruteCrushFrame(f.action.t)
  const { cell: [w, h], pivot: [x, y], columns, scale } = crush
  c.save(); c.translate(f.x, f.y - f.z); c.scale(f.face * scale, scale)
  c.drawImage(image, frame % columns * w, Math.floor(frame / columns) * h, w, h, -x, -y, w, h)
  c.restore()
  return true
}

type ChargeAction = { name: 'charge' | 'double'; t: number; second: boolean }

export function bossChargeFrame({ name, t, second }: ChargeAction) {
  const { start, active, end } = MOVES[name]
  if (t < start) {
    // Settle into the new facing before winding up the return pass.
    const turn = name === 'double' && second ? 8 : 0
    const p = Math.max(0, (t - turn) / (start - turn))
    return p < .25 ? 0 : p < .48 ? 1 : p < .67 ? 2 : p < .91 ? 3 : 4
  }
  if (t < start + active) return 5 + Math.min(3, Math.floor((t - start) * 4 / active))
  const elapsed = t - start - active
  const recovery = end + (name === 'double' && second ? 45 : 0)
  // Cape settles early, then hold the exposed stance until the punish window closes.
  return elapsed < 4 ? 8 : elapsed < recovery * .69 ? 9 : elapsed < recovery * .86 ? 10 : 11
}

// Reuse registered Yu Jin keys, but give each pattern a different silhouette
// at windup and impact. These are staged poses, not additional source footage.
const bossPatterns = {
  sabre:    { tell: [0, 1, 2, 3], active: [5, 6], recover: [8], angle: .12 },
  backhand: { tell: [8, 7, 9, 10], active: [4, 1], recover: [10, 11], angle: -.13 },
  volley:   { tell: [0, 1, 2, 2], active: [3], recover: [2, 1, 11], angle: 0 },
  leap:     { tell: [0, 1, 3, 2], active: [8, 9], recover: [9, 10, 11], angle: .20 },
  guard:    { tell: [0, 10, 9, 9], active: [6, 7], recover: [8, 10, 11], angle: -.06 },
} as const

type BossPattern = keyof typeof bossPatterns

export function bossPatternPose(name: BossPattern, t: number) {
  const { start, active, end } = MOVES[name]
  const { tell, active: contact, recover, angle } = bossPatterns[name]
  const select = (keys: readonly number[], progress: number) =>
    keys[Math.max(0, Math.min(keys.length - 1, Math.floor(progress * keys.length)))]!
  if (t < start) return { frame: select(tell, t / start), tilt: -angle * .24 * Math.max(0, t / start) }
  if (t < start + active) return { frame: select(contact, (t - start) / active), tilt: angle }
  const recovery = (t - start - active) / end
  return { frame: select(recover, recovery), tilt: angle * Math.max(0, 1 - recovery * 2) }
}

export function paintBossSignal(c: CanvasRenderingContext2D, pose: CanvasImageSource, flag: CanvasImageSource, f: Fighter, age: number) {
  // The signal is cosmetic: a committed move always keeps its own legible pose.
  if (f.signalAge === undefined || f.action || f.dead || f.down || age - f.signalAge >= 38) return false
  const elapsed = age - f.signalAge
  const { cell: [w, h], pivot: [x, y], scale } = charge
  c.save(); c.translate(f.x, f.y - f.z); c.scale(f.face * scale, scale)
  c.drawImage(pose, -x, -y, w, h)
  c.translate(135 - x, 34 - y)
  c.rotate(.12 + .37 * Math.exp(-elapsed / 11) * Math.cos(elapsed * .24))
  c.drawImage(flag, -5.4, -78, 88, 105)
  c.restore()
  return true
}

export function paintBossAction(c: CanvasRenderingContext2D, image: CanvasImageSource, f: Fighter) {
  const a = f.action
  if (f.role !== 'boss' || !a || f.dead || f.down || f.thrown) return false
  const pose = a.name === 'charge' || a.name === 'double'
    ? { frame: bossChargeFrame({ name: a.name, t: a.t, second: a.second }), tilt: 0 }
    : Object.hasOwn(bossPatterns, a.name) ? bossPatternPose(a.name as BossPattern, a.t) : undefined
  if (!pose) return false
  const { cell: [w, h], pivot: [x, y], columns, scale } = charge
  c.save(); c.translate(f.x, f.y - f.z); c.scale(f.face * scale, scale); c.rotate(pose.tilt)
  c.drawImage(image, pose.frame % columns * w, Math.floor(pose.frame / columns) * h, w, h, -x, -y, w, h)
  c.restore()
  return true
}

const enemyCadence = { sword: .26, spear: .24, archer: .24, brute: .20, boss: .23 } as const

export function shadow(c: CanvasRenderingContext2D, f: Fighter) {
  const height = Math.min(1, Math.max(0, f.z / 110))
  const fade = Math.max(0, 1 - Math.max(0, f.dead - 48) / 46)
  const radius = f.role === 'brute' ? 43 : 36
  c.save()
  // Keep the penumbra on the fighter's ground lane; height only changes its
  // spread and density. A soft edge leaves the deck grain visible.
  c.translate(f.x, f.y + 1.5)
  c.scale(radius + height * 14, 9 + height * 4)
  c.globalAlpha *= (.94 - height * .70) * fade
  const softness = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  softness.addColorStop(0, '#07090cda')
  softness.addColorStop(.46, '#07090c9e')
  softness.addColorStop(.74, '#07090c43')
  softness.addColorStop(1, '#07090c00')
  oval(c, softness, 0, 0, 1, 1)
  c.restore()
}

export function enemyReaction(f: Fighter) {
  if (f.thrown) return { face: -f.thrown.dir, angle: airborneTilt(f.vz) }
  if (f.throwFacing && (f.down || f.dead)) {
    return { face: -f.throwFacing, angle: 1.47 * (f.dead ? 1 : Math.min(1, f.down / 10)) }
  }
  return { face: f.face, angle: -Math.min(1.46, f.dead ? f.dead * .16 : f.down * .146) }
}

export function paintEnemy(c: CanvasRenderingContext2D, image: CanvasImageSource, f: Fighter, role: keyof typeof enemyRect, holder?: Fighter) {
  const [x, y, w, h] = enemyRect[role]
  const a = f.action
  const move = a && MOVES[a.name]
  const walk = f.moving ? Math.sin(f.motion * enemyCadence[role]) : 0
  let lean = -.027 * walk
  if (a && move) {
    if (a.t < move.start) lean = .13 * Math.sin(Math.PI / 2 * a.t / move.start)
    else if (a.t < move.start + move.active) lean = role === 'archer' ? -.09 : -.19
    else lean = -.11 * Math.max(0, 1 - (a.t - move.start - move.active) / Math.min(move.end, 16))
  }
  const { face, angle } = enemyReaction(f)
  c.save(); c.translate(f.x, f.y - f.z - Math.abs(walk) * 2.1); c.scale(holder ? -holder.face : face, 1)
  if (angle) {
    // Rotate about the hips so a falling sprite does not pivot on its boots.
    const { hip, settle } = f.thrown || f.throwFacing ? throwPivot(h, angle, f.z) : { hip: 0, settle: -12 }
    c.translate(0, hip + settle); c.rotate(angle); c.translate(0, -hip)
  } else if (holder) {
    const { skew, height } = holdShape(f)
    c.transform(1, 0, skew, height, 0, 0)
  } else c.transform(1, 0, lean + (f.stun ? .18 : 0), 1, 0, 0)
  c.globalAlpha = f.dead > 48 ? Math.max(0, (94 - f.dead) / 46) : 1
  c.drawImage(image, x, y, w, h)
  c.restore()
}

export function paintDeck(c: CanvasRenderingContext2D, image: CanvasImageSource, plate: typeof DECK_PLATES[number]) {
  // Register the photographed back rail to the authored walkable lane.
  const { top, rail, bottom, floor } = plate
  c.drawImage(image, 0, top, 1248, rail - top, 0, 0, WIDTH, floor)
  c.drawImage(image, 0, rail, 1248, bottom - rail, 0, floor, WIDTH, HEIGHT - floor)
}
