import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

type JumpPaint = { key: number; face: number; y: number }
const readPaints = (page: Page) => page.evaluate(() => (window as unknown as { jumpPaints: JumpPaint[] }).jumpPaints)

test('a keyboard jump paints the rise, fall and landing without switching art styles', async ({ page }, info) => {
  await page.addInitScript(() => {
    const jumpPaints: JumpPaint[] = []
    Object.assign(window, { jumpPaints })
    const original = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image: CanvasImageSource, ...args: number[]) {
      if (image instanceof HTMLImageElement && image.naturalWidth === 1456 && image.naturalHeight === 1164 && args.length === 8) {
        const m = this.getTransform()
        jumpPaints.push({ key: Math.floor(args[0]! / 364) + Math.floor(args[1]! / 388) * 4, face: Math.sign(m.a), y: m.f / 2 })
      }
      Reflect.apply(original, this, [image, ...args])
    }
  })
  for (const [direction, face] of [['ArrowRight', 1], ['ArrowLeft', -1]] as const) {
    await page.goto('/')
    await page.getByRole('button', { name: /Enter the Fleet/ }).click()
    await page.getByRole('button', { name: /Start Arcade/ }).click()
    await expect(page.locator('#hud')).toHaveAttribute('data-phase', 'combat')
    await page.keyboard.press(direction, { delay: 55 })
    await page.keyboard.press('k')
    await page.waitForFunction(() => (window as unknown as { jumpPaints: JumpPaint[] }).jumpPaints.some(p => p.key === 4 || p.key === 5), undefined, { timeout: 4_000 })
    await page.locator('.stage').screenshot({ path: info.outputPath(`jump-${direction}.png`) })
    await expect.poll(async () => (await readPaints(page)).some(p => p.key >= 9)).toBe(true)
    const paints = await readPaints(page)
    expect(paints.every(p => p.face === face)).toBe(true)
    expect(new Set(paints.filter(p => p.key < 9).map(p => p.key)).size).toBeGreaterThanOrEqual(5)
    const apex = paints.findIndex(p => p.key === 5)
    const landing = paints.findIndex(p => p.key >= 9)
    expect(apex).toBeGreaterThan(0)
    expect(paints[0]!.y - paints[apex]!.y).toBeGreaterThan(55)
    expect(paints[landing]!.y).toBe(421)
    expect(landing).toBeGreaterThan(apex)
  }
})
