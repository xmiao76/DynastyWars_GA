import type { Input } from './controls'
import type { MOVES, Run } from './run'

/** Loaded only from Vite dev when ?verify=1. Timed keyboard input is the default. */
export type VerifyPort = { read: () => Run | undefined; drive: (planner: (run: Run, moves: typeof MOVES) => Input, frames?: number) => void }
export function exposeVerifier(port: VerifyPort) {
  Object.defineProperty(window, '__redCliffsVerify', { value: port, configurable: true })
}
