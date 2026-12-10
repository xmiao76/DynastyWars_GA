export type Input = { x: number; y: number; action?: 'strike' | 'jump' | 'cleave'; dash?: boolean }
const STEP = 1000 / 60
export class Clock {
  private ms = 0
  clear() { this.ms = 0 }
  advance(delta: number, tick: () => void) {
    this.ms += Math.max(0, Math.min(delta, 100))
    while (this.ms + 0.00001 >= STEP) { this.ms -= STEP; tick() }
  }
}
const direction = (code: string) => ({ KeyA: -1, ArrowLeft: -1, KeyD: 1, ArrowRight: 1 })[code]
export class Controls {
  private keys = new Set<string>()
  private j = -Infinity
  private k = -Infinity
  private previousDirection = 0
  private previousTap = -Infinity
  private pendingDash = false
  private age = 0
  down(code: string) {
    if (this.keys.has(code)) return
    this.keys.add(code)
    if (code === 'KeyJ') this.j = this.age
    if (code === 'KeyK') this.k = this.age
    const side = direction(code)
    if (side) {
      if (side === this.previousDirection && this.age - this.previousTap <= 15) this.pendingDash = true
      this.previousDirection = side
      this.previousTap = this.age
    }
  }
  up(code: string) { this.keys.delete(code) }
  clear() {
    this.keys.clear(); this.pendingDash = false; this.previousTap = this.j = this.k = -Infinity
  }
  sample(): Input {
    this.age++
    const held = (...codes: string[]) => Number(codes.some(code => this.keys.has(code)))
    const input: Input = { x: held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft'), y: held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp'), dash: this.pendingDash }
    this.pendingDash = false
    if (Number.isFinite(this.j) && Number.isFinite(this.k) && Math.abs(this.j - this.k) <= 3) {
      input.action = 'cleave'; this.j = this.k = -Infinity
    } else if (this.age - this.j > 3 && Number.isFinite(this.j)) {
      input.action = 'strike'; this.j = -Infinity
    } else if (this.age - this.k > 3 && Number.isFinite(this.k)) {
      input.action = 'jump'; this.k = -Infinity
    }
    return input
  }
}
