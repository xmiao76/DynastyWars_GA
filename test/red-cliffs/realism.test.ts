import { expect, it } from 'vitest'
import { jabFrame, jumpFrame, swordSweepFrame, walkFrame } from '../../src/red-cliffs/realism'
import { MOVES } from '../../src/red-cliffs/run'

it('uses one registered contact frame throughout the jab active window', () => {
  const { start, active, end } = MOVES.jab
  const frames = Array.from({ length: start + active + end }, (_, tick) => jabFrame(tick))
  expect(frames[0]).toBe(0)
  expect(frames[start - 1]).toBeLessThan(7)
  expect(frames.slice(start, start + active)).toEqual(Array(active).fill(7))
  expect(frames.at(-1)).toBe(0)
  expect([...new Set(frames)].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
})

it('plays every video walk key in order and loops on the next simulation step', () => {
  const cycle = Array.from({length: 36}, (_, tick) => walkFrame(tick))
  expect([...new Set(cycle)]).toEqual(Array.from({length: 16}, (_, frame) => frame))
  expect(cycle[35]).toBe(15)
  expect(Array.from({length: 36}, (_, tick) => walkFrame(tick + 36))).toEqual(cycle)
})

it('maps neutral jump velocity to rising and falling keys, then clears landing', () => {
  const flight = Array.from({ length: 40 }, (_, tick) => jumpFrame(1, 9.2 - tick * .47))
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
