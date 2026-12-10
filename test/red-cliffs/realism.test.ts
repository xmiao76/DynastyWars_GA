import { expect, it } from 'vitest'
import { jabFrame, swordSweepFrame, walkFrame } from '../../src/red-cliffs/realism'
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

it('keeps the Soldier in windup until its active tick and recovers to neutral', () => {
  const { start, active, end } = MOVES.sword
  expect(swordSweepFrame(0)).toBe(0)
  expect(swordSweepFrame(start - 1)).toBe(3)
  expect(swordSweepFrame(start)).toBe(4)
  expect(swordSweepFrame(start + active - 1)).toBe(5)
  expect(swordSweepFrame(start + active)).toBe(6)
  expect(swordSweepFrame(start + active + end - 1)).toBe(7)
})
