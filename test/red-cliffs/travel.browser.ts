import { expect, test } from '@playwright/test'

test.use({ video: 'on' })

test('all five exits pan continuously, lock combat, and leave the camera reset on restart', async ({ page }, info) => {
  test.skip(info.project.name !== 'development', 'The cleared encounter setup uses the development bridge.')
  test.setTimeout(65_000)
  await page.addInitScript(() => {
    const pans: number[] = []
    Object.assign(window, { crossingPans: pans })
    const drawImage = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image: CanvasImageSource, ...args: number[]) {
      if (image instanceof HTMLCanvasElement && image.width === 1920 && image.height === 1080 &&
          args.length === 4 && args[0]! < 0 && args[2] === 960 && args[3] === 540) pans.push(-args[0]!)
      Reflect.apply(drawImage, this, [image, ...args])
    }
  })
  await page.goto('/?verify=1')
  await page.waitForFunction(() => !!window.__redCliffsVerify)
  await page.getByRole('button', {name: /Enter the Fleet/}).click()
  await page.getByRole('button', {name: /Start Arcade/}).click()
  const hud = page.locator('#hud')
  const stage = page.locator('.stage')
  for (let deck = 0; deck < 5; deck++) {
    await expect(hud).toHaveAttribute('data-phase', 'combat')
    await page.evaluate(() => {
      const r = window.__redCliffsVerify!.read()!
      r.enemies = []; r.arrows = []; r.go = true; r.hero.x = 885
    })
    if (deck === 0) await stage.screenshot({path: info.outputPath('01-exit.png')})
    await page.keyboard.press('ArrowRight', {delay: 120})
    await expect(hud).toHaveAttribute('data-phase', 'travel')
    if (deck === 0) {
      await page.waitForFunction(() => (window.__redCliffsVerify?.read()?.travel?.ticks ?? 0) >= 24)
      // Pause before taking evidence: a screenshot can consume the rest of the crossing.
      await page.keyboard.press('Escape')
      await expect(page.getByRole('heading', {name: 'Paused'})).toBeVisible()
      const held = await page.evaluate(() => window.__redCliffsVerify!.read()!.travel?.ticks)
      expect(held).toBeGreaterThanOrEqual(24)
      await stage.screenshot({path: info.outputPath('02-crossing-paused.png')})
      await page.waitForTimeout(120)
      expect(await page.evaluate(() => window.__redCliffsVerify!.read()!.travel?.ticks)).toBe(held)
      await page.keyboard.press('Escape')
    }
    await page.waitForFunction(next => window.__redCliffsVerify?.read()?.deckIndex === next, deck + 1)
    const pans = await page.evaluate(() => (window as unknown as { crossingPans: number[] }).crossingPans.splice(0))
    expect(new Set(pans).size).toBeGreaterThan(12)
    expect(pans[0]).toBeLessThan(24)
    expect(pans.at(-1)).toBeGreaterThan(860)
    expect(pans.every((pan, index) => index === 0 || pan >= pans[index - 1]!)).toBe(true)
    await expect(hud).toHaveAttribute('data-phase', 'intro')
    if (deck === 0) await stage.screenshot({path: info.outputPath('03-arrival.png')})
  }
  await expect(page.locator('.hud-mid')).toContainText('Command Deck')
  await page.keyboard.press('Escape')
  await page.getByRole('button', {name: 'Restart Run'}).click()
  await expect(page.locator('.hud-mid')).toContainText('Prow')
  expect(await page.evaluate(() => window.__redCliffsVerify!.read()!.travel)).toBeUndefined()
})
