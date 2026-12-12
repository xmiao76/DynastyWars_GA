import { expect, it } from 'vitest'
import { archerShotFrame, bossChargeFrame, bruteCrushFrame, heavyFrame, jumpFrame, openingSlashFrame, riseFrame, spearThrustFrame, swordSweepFrame, walkFrame, WALK_CYCLE_TICKS } from '../../src/red-cliffs/realism'
import { JUMP_SPEED, MOVES, Run } from '../../src/red-cliffs/run'

it('plays the opening cut through contact, follow-through and recovery in 18 ticks', () => {
  const { start, active, end } = MOVES.jab
  expect([start, active, end]).toEqual([5, 5, 8])
  const frames = Array.from({length: start + active + end}, (_, tick) => openingSlashFrame(tick))
  expect(frames).toEqual([0,0,1,1,1,2,2,3,3,3,4,4,4,4,5,5,5,5])
  for (const move of ['slash','dash','chop','airSlash','cleave'] as const) {
    expect(openingSlashFrame(MOVES[move].start,move)).toBe(2)
    expect(openingSlashFrame(MOVES[move].start+MOVES[move].active-1,move)).toBe(3)
  }
})

it('times the heavy downswing and low contact to the finisher without reversing recovery', () => {
  const { start, active, end } = MOVES.heavy
  const frames = Array.from({length: start + active + end}, (_, tick) => heavyFrame(tick))
  expect([...new Set(frames)]).toEqual(Array.from({length:15}, (_, frame) => frame))
  expect(frames[start - 1]).toBe(7)
  expect(frames[start]).toBe(8)
  expect(frames[start + active - 1]).toBe(9)
  expect(frames[start + active]).toBe(10)
  expect(frames.at(-1)).toBe(14)
})

it('uses the low-to-high blade arc on rise contact and returns to its opening pose', () => {
  const {start, active, end} = MOVES.rise
  expect(riseFrame(0)).toBe(4)
  expect(riseFrame(start - 1)).toBe(3)
  expect(riseFrame(start)).toBe(4)
  const arc = Array.from({length:active}, (_, tick) => riseFrame(start + tick))
  expect([...new Set(arc)]).toEqual([4,5,6,7,8])
  expect(riseFrame(start + active)).toBe(8)
  expect(riseFrame(start + active + end - 1)).toBe(4)
})

it('plays every video walk key in order and loops on the next simulation step', () => {
  expect(WALK_CYCLE_TICKS).toBe(30)
  const cycle = Array.from({length: WALK_CYCLE_TICKS}, (_, tick) => walkFrame(tick))
  expect([...new Set(cycle)]).toEqual(Array.from({length: 16}, (_, frame) => frame))
  expect(cycle.at(-1)).toBe(15)
  expect(Array.from({length: WALK_CYCLE_TICKS}, (_, tick) => walkFrame(tick + WALK_CYCLE_TICKS))).toEqual(cycle)
})

it('maps neutral jump velocity to rising and falling keys, then clears landing', () => {
  const run = new Run('arcade', 0, true)
  run.step({ x: 0, y: 0, action: 'jump' })
  expect(run.hero.vz).toBe(JUMP_SPEED)
  const flight: Array<number | undefined> = []
  let peak = 0
  for (let i = 0; i < 50 && run.hero.z > 0; i++) {
    peak = Math.max(peak, run.hero.z)
    flight.push(jumpFrame(run.hero.z, run.hero.vz))
    run.step()
  }
  expect(flight.length).toBeLessThan(38)
  expect(peak).toBeGreaterThan(88)
  expect([...new Set(flight)]).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8])
  expect([9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map(tick => jumpFrame(0, 0, tick)))
    .toEqual([9, 9, 9, 10, 10, 10, 11, 11, 11, undefined])
})

it('keeps the Soldier in windup until its active tick and recovers to neutral', () => {
  const { start, active, end } = MOVES.sword
  expect(swordSweepFrame(0)).toBe(0)
  expect(swordSweepFrame(start - 1)).toBe(3)
  expect(swordSweepFrame(start)).toBe(4)
  expect(swordSweepFrame(start + active - 1)).toBe(5)
  expect(swordSweepFrame(start + active)).toBe(6)
  expect(swordSweepFrame(start + active + end - 1)).toBe(7)
})

it('uses the planted, fully extended spear only during the active window', () => {
  const { start, active, end } = MOVES.thrust
  const frames = Array.from({ length: start + active + end }, (_, tick) => spearThrustFrame(tick))
  expect([...new Set(frames)]).toEqual([0,1,2,3,4,5,6,7,8,9,10,11])
  expect(frames[start - 1]).toBe(6)
  expect(frames.slice(start, start + active)).toEqual(Array(active).fill(7))
  expect(frames[start + active]).toBe(8)
  expect(frames.at(-1)).toBe(11)
})

it('holds archer aim before the arrow tick, releases, and lowers the bow', () => {
  const { start, active, end } = MOVES.shot
  const frames = Array.from({ length: start + active + end }, (_, tick) => archerShotFrame(tick))
  expect([...new Set(frames)]).toEqual([0,1,2,3,4,5,6,7,8,9,10,11])
  expect(frames.slice(start - 12, start)).toEqual(Array(12).fill(7))
  expect(frames[start]).toBe(8)
  expect(frames.at(-1)).toBe(11)
})

it('uses the Brute contact pose at the active tick and progresses through recovery', () => {
  const { start, active, end } = MOVES.crush
  const frames = Array.from({ length: start + active + end }, (_, tick) => bruteCrushFrame(tick))
  expect([...new Set(frames)]).toEqual(Array.from({ length: 16 }, (_, index) => index))
  expect(frames[start - 1]).toBe(8)
  expect(frames[start]).toBe(9)
  expect(frames[start + active]).toBe(11)
  expect(frames.at(-1)).toBe(15)
})

it('shares charge contact keys across both passes while holding the return tell and recovery', () => {
  for (const [name, second] of [['charge', false], ['double', false], ['double', true]] as const) {
    const { start, active, end } = MOVES[name]
    const pose = (t: number) => bossChargeFrame({ name, second, t })
    expect(pose(0)).toBe(0)
    expect(pose(start - 1)).toBe(4)
    expect(pose(start)).toBe(5)
    expect(pose(start + active - 1)).toBe(8)
    expect(pose(start + active + end + (second ? 45 : 0) - 1)).toBe(11)
  }
  expect(bossChargeFrame({ name: 'double', second: true, t: 13 })).toBe(0)
  expect(bossChargeFrame({ name: 'double', second: false, t: 13 })).toBe(1)
  expect(bossChargeFrame({ name: 'double', second: true, t: 112 })).toBe(9)
})
