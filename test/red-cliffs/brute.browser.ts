import { expect, test } from '@playwright/test'
import { MOVES } from '../../src/red-cliffs/run'

const { start, active } = MOVES.crush
const samples = [['windup', start - 4, 8], ['contact', start, 9], ['recovery', start + active + 28, 14]] as const

test('Brute winds up, lands the crush, and recovers on the Burning Deck', async ({ page }, info) => {
  test.skip(info.project.name !== 'development', 'The isolated encounter setup uses the development bridge.')
  const baseline = process.env.RED_CLIFFS_CAPTURE_BASELINE === '1'
  await page.addInitScript(() => {
    const keys: number[] = []
    Object.assign(window, { crushKeys: keys })
    const draw = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image: CanvasImageSource, ...args: number[]) {
      if (image instanceof HTMLImageElement && image.naturalWidth === 1024 && image.naturalHeight === 800 && args.length === 8) {
        keys.push(args[0]! / 256 + args[1]! / 200 * 4)
      }
      Reflect.apply(draw, this, [image, ...args])
    }
  })
  await page.goto('/?verify=1')
  await page.waitForFunction(() => !!window.__redCliffsVerify)
  await page.getByRole('button', {name: /Enter the Fleet/}).click()
  await page.getByRole('button', {name: /Start Arcade/}).click()
  await page.evaluate(() => {
    const run = window.__redCliffsVerify!.read()!
    while (run.deckIndex < 3) {
      run.intro = 0; run.go = true; run.hero.x = 904; run.step()
      while (run.travel) run.step()
    }
    const brute = {...run.enemies[0]!, role: 'brute' as const, hp: 105, maxHp: 105, x: 548, y: 443, cd: 5, entry: 0}
    run.enemies = [brute]
    Object.assign(run.hero, {x: 457, y: 443, inv: 0})
    run.intro = 0
  })
  for (const [name, tick, frame] of samples) {
    await page.evaluate(target => {
      const port = window.__redCliffsVerify!
      port.read()!.freeze = 0
      port.drive(run => {
        if (run.enemies[0]?.action?.t === target) run.freeze = 2
        return { x: 0, y: 0 }
      }, 1)
    }, tick)
    await page.waitForFunction(t => window.__redCliffsVerify?.read()?.enemies[0]?.action?.t === t, tick)
    if (!baseline) await page.waitForFunction(frame => (window as unknown as {crushKeys: number[]}).crushKeys.includes(frame), frame)
    await expect(page.locator('.hud-left [role=meter]')).toHaveAttribute('aria-valuenow', name === 'windup' ? '150' : '130')
    await page.locator('.stage').screenshot({path: info.outputPath(`brute-${name}.png`)})
  }
})
