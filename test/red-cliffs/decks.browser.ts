import { expect, test } from '@playwright/test'
import type { VerifyPort } from '../../src/red-cliffs/dev-bridge'

declare global { interface Window { __redCliffsVerify?: VerifyPort } }

const names = ['Prow', 'Gangplank', 'Archer Deck', 'Burning Deck', 'Flagship Foredeck', 'Command Deck']
const keys = ['prow', 'gangplank', 'archer-deck', 'burning-deck', 'foredeck', 'command-deck']

test('all six deck plates display at their actual encounter positions', async ({ page }, info) => {
  test.skip(info.project.name !== 'development', 'The accelerated encounter setup is not shipped.')
  test.setTimeout(60_000)
  const images = new Set<string>()
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('response', response => {
    if (response.ok() && response.headers()['content-type']?.startsWith('image/webp')) {
      images.add(new URL(response.url()).pathname.split('/').at(-1) ?? '')
    }
  })
  await page.addInitScript(() => {
    const props: number[] = []
    Object.assign(window, { paintedProps: props })
    const draw = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image: CanvasImageSource, ...args: number[]) {
      if (image instanceof HTMLImageElement && image.naturalWidth === 256 && image.naturalHeight === 224 && args.length === 8) {
        props.push(args[0]! / 128 + 2 * args[1]! / 112)
      }
      Reflect.apply(draw, this, [image, ...args])
    }
  })
  await page.goto('/?verify=1')
  await page.waitForFunction(() => !!window.__redCliffsVerify)
  await page.getByRole('button', { name: /Enter the Fleet/ }).click()
  await page.getByRole('button', { name: /Start Arcade/ }).click()
  // Advance only the test setup, not the renderer. The normal draw loop must
  // select each plate, and its viewport, HUD and collision bounds are unchanged.
  const samples = new Set<string>()
  for (const [index, name] of names.entries()) {
    if (index) await page.evaluate(next => {
      const run = window.__redCliffsVerify!.read()!
      run.intro = 0; run.go = true; run.hero.x = 906
      run.step({ x: 1, y: 0 })
      for (let tick = 0; tick < 120 && run.travel; tick++) run.step()
      if (run.deckIndex !== next) throw new Error(`Unexpected deck: ${run.deckIndex}`)
    }, index)
    await page.keyboard.press('Escape')
    await page.evaluate(() => {
      const run = window.__redCliffsVerify!.read()!
      run.intro = 0
      if (run.deckIndex === 3) run.age = 300 // actual mast warning window
    })
    await page.keyboard.press('Escape')
    await expect(page.locator('.hud-mid')).toContainText(name)
    await expect(page.locator('#hud')).toHaveAttribute('data-phase', 'combat')
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
    const sample = await page.locator('canvas').evaluate(canvas => {
      const ctx = (canvas as HTMLCanvasElement).getContext('2d')!
      return Array.from(ctx.getImageData(800, 344, 4, 4).data).join(',')
    })
    samples.add(sample)
    await page.locator('.stage').screenshot({ path: info.outputPath(`deck-${index + 1}-${keys[index]}.png`) })
  }
  expect(samples.size).toBe(names.length)
  const slots = await page.evaluate(() => [...new Set((window as unknown as {paintedProps: number[]}).paintedProps)].sort())
  expect(slots).toEqual([0, 1, 2, 3])
  for (const key of [...keys, 'fleet-props']) expect(images.has(`${key}.webp`), key).toBe(true)
  expect(errors).toEqual([])
})
