import { expect, test } from '@playwright/test'

test('the Sword Soldier shows windup, contact and recovery in a real encounter', async ({ page }, info) => {
  await page.addInitScript(() => {
    const frames: number[] = []
    const sample = { frames, realisticRecoil: false }
    Object.assign(window, { swordSample: sample })
    const original = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image: CanvasImageSource, ...args: number[]) {
      if (image instanceof HTMLImageElement && image.naturalWidth === 1392 && image.naturalHeight === 860 && args.length === 8) {
        frames.push(Math.floor(args[0]! / 348) + Math.floor(args[1]! / 430) * 4)
      }
      const transform = this.getTransform()
      if (image instanceof HTMLImageElement && image.naturalWidth === 2512 && image.naturalHeight === 864 &&
          args.length === 8 && args[0] === 0 && args[1] === 0 && Math.abs(transform.c) > .02) {
        sample.realisticRecoil = true
      }
      Reflect.apply(original, this, [image, ...args])
    }
  })
  await page.goto('/')
  await page.getByRole('button', { name: /Enter the Fleet/ }).click()
  await page.getByRole('button', { name: /Start Arcade/ }).click()
  await expect(page.locator('#hud')).toHaveAttribute('data-phase', 'combat')
  await page.waitForFunction(() => (window as unknown as { swordSample: { frames: number[] } }).swordSample.frames.includes(1))
  await page.locator('.stage').screenshot({ path: info.outputPath('soldier-windup.png') })
  await expect(page.locator('.hud-left [role=meter]')).toHaveAttribute('aria-valuenow', '141')
  await page.locator('.stage').screenshot({ path: info.outputPath('soldier-contact.png') })
  await expect.poll(() => page.evaluate(() => (window as unknown as { swordSample: { frames: number[] } }).swordSample.frames.includes(7))).toBe(true)
  const { frames, realisticRecoil } = await page.evaluate(() => (window as unknown as {
    swordSample: { frames: number[]; realisticRecoil: boolean }
  }).swordSample)
  // The 1-tick contact key may not get a browser paint on a slow frame.
  const contact = frames.findIndex(frame => frame === 4 || frame === 5)
  expect(frames).toContain(2)
  expect(frames).toContain(6)
  expect(contact).toBeGreaterThan(frames.indexOf(2))
  expect(contact).toBeLessThan(frames.indexOf(7))
  expect(realisticRecoil).toBe(true)
})
