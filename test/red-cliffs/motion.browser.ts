import { expect, test } from '@playwright/test'

type Pose = { action?: 'slash' | 'rise' | 'heavy' | 'dash' | 'chop' | 'airSlash' | 'cleave'; moving?: boolean; dash?: number; down?: number; dead?: number; z?: number; stun?: number }
const poses: Array<[string, Pose]> = [
  ['guard', {}], ['dash-run', { moving: true, dash: 8 }],
  ['slash', { action: 'slash' }], ['rise', { action: 'rise' }], ['heavy', { action: 'heavy' }],
  ['dash-strike', { action: 'dash' }], ['air-chop', { action: 'chop', z: 52 }],
  ['air-slash', { action: 'airSlash', z: 44 }], ['cleave', { action: 'cleave' }],
  ['knockdown', { down: 29 }], ['get-up', { down: 4 }], ['defeat', { dead: 25 }],
  ['air-recoil', { z: 31, stun: 12 }],
]

test('Guan Yu uses realistic sprites for every previously uncovered state', async ({ page }, info) => {
  test.skip(info.project.name !== 'development', 'Pose fixtures use the development bridge, not the shipping build.')
  test.setTimeout(90_000)
  await page.addInitScript(() => {
    const heroDraws: Array<{ face: number; x: number; y: number; width: number }> = []
    Object.assign(window, { heroDraws })
    const original = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image: CanvasImageSource, ...args: number[]) {
      if (image instanceof HTMLImageElement && [2512, 1456, 410, 2280, 1368, 1536].includes(image.naturalWidth)) {
        const m = this.getTransform()
        heroDraws.push({ face: Math.sign(m.a), x: args[0] ?? 0, y: args[1] ?? 0, width: image.naturalWidth })
      }
      Reflect.apply(original, this, [image, ...args])
    }
  })
  await page.goto('/?verify=1')
  await page.waitForFunction(() => !!window.__redCliffsVerify)
  await page.getByRole('button', { name: /Enter the Fleet/ }).click()
  await page.getByRole('button', { name: /Start Arcade/ }).click()
  await expect(page.locator('#hud')).toHaveAttribute('data-phase', 'combat')
  for (const [label, pose] of poses) {
    const phases = pose.action ? ['windup','active','recovery'] as const : ['active'] as const
    for (const phase of phases) {
      // Keep the real renderer and HUD; only pin the simulation to the same pose in each revision.
      await page.evaluate(({ pose, phase }) => {
        const port = window.__redCliffsVerify!
        const r = port.read()!
        r.freeze = 900
        r.grip = undefined
        Object.assign(r.hero, { x: 418, y: 419, face: 1, z: 0, vz: 0, motion: 7, moving: false, dash: 0, dead: 0, down: 0, stun: 0, landPose: 0, ...pose, action: undefined })
        port.drive((r, moves) => {
          if (pose.action && !r.hero.action) {
            const spec = moves[pose.action]!
            const t = phase === 'windup' ? Math.ceil(spec.start * .8) : phase === 'active' ? spec.start : spec.start + spec.active + Math.floor(spec.end / 2)
            r.hero.action = { name: pose.action, t, x: r.hero.x, lane: r.hero.y, hits: new Set(), second: false, paid: false }
          }
          return { x: 0, y: 0 }
        }, 1)
      }, { pose, phase })
      await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))))
      if (phase === 'active') await page.locator('.stage').screenshot({ path: info.outputPath(`${label}.png`) })
      if (process.env.RED_CLIFFS_CAPTURE_BASELINE !== '1') {
        for (const face of [1,-1]) {
          const draws = await page.evaluate(async dir => {
            const r = window.__redCliffsVerify!.read()!
            const draws = (window as unknown as {heroDraws: Array<{face:number; x:number; y:number; width:number}>}).heroDraws
            r.hero.face = dir; draws.length = 0
            await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
            return draws.slice()
          }, face)
          expect(draws.length, `${label}/${phase}/${face}`).toBeGreaterThan(0)
          expect(draws.every(p => p.face === face), `${label}/${phase}/${face}`).toBe(true)
          if (label === 'heavy') {
            const cell = phase === 'windup' ? 6 : phase === 'active' ? 8 : 12
            expect(draws.every(p => p.width === 2280 && p.x === cell % 5 * 456 && p.y === Math.floor(cell / 5) * 436), `${label}/${phase}/${face}`).toBe(true)
          }
        }
      }
    }
  }
})
