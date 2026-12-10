import { expect, test } from '@playwright/test'

test('the grip releases a moving Soldier on the same tick in both facings', async ({ page }, info) => {
  test.skip(info.project.name !== 'development', 'The encounter setup uses the development verification bridge.')
  await page.addInitScript(() => {
    const reachPaints: number[] = []
    const guardPaints: number[] = []
    Object.assign(window, { reachPaints, guardPaints })
    const original = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image: CanvasImageSource, ...args: number[]) {
      if (image instanceof HTMLImageElement && image.naturalWidth === 410 && image.naturalHeight === 408 && args.length === 4) {
        reachPaints.push(Math.sign(this.getTransform().a))
      }
      if (image instanceof HTMLImageElement && image.naturalWidth === 2512 && image.naturalHeight === 864 &&
          args.length === 8 && args[0] === 0 && args[1] === 0) {
        guardPaints.push(Math.sign(this.getTransform().a))
      }
      Reflect.apply(original, this, [image, ...args])
    }
  })
  for (const face of [1, -1]) {
    await page.goto('/?verify=1')
    await page.waitForFunction(() => !!window.__redCliffsVerify)
    await page.getByRole('button', { name: /Enter the Fleet/ }).click()
    await page.getByRole('button', { name: /Start Arcade/ }).click()
    await expect(page.locator('#hud')).toHaveAttribute('data-phase', 'combat')
    await page.evaluate(dir => {
      const port = window.__redCliffsVerify!
      const run = port.read()!
      const soldier = run.enemies[0]!
      run.hero.x = 380
      soldier.x = run.hero.x + dir * 89
      soldier.y = run.hero.y
      soldier.cd = 600
      port.drive(r => ({ x: r.grip ? 0 : dir, y: 0 }), 1)
    }, face)
    await page.waitForFunction(() => !!window.__redCliffsVerify?.read()?.grip)
    await page.locator('.stage').screenshot({ path: info.outputPath(`held-${face}.png`) })
    const before = await page.evaluate(() => (window as unknown as {reachPaints: number[]}).reachPaints.length)
    const released = await page.evaluate(dir => {
      const run = window.__redCliffsVerify!.read()!
      const soldier = run.grip!
      run.step({ x: dir, y: 0, action: 'strike' })
      return { held: !!run.grip, direction: soldier.thrown?.dir, lift: soldier.z, velocity: soldier.vx, marker: run.hero.action?.release }
    }, face)
    expect(released).toEqual({ held: false, direction: face, lift: 18, velocity: face * 12, marker: true })
    await page.locator('.stage').screenshot({ path: info.outputPath(`released-${face}.png`) })
    const draws = await page.evaluate(() => (window as unknown as { reachPaints: number[] }).reachPaints)
    expect(before).toBeGreaterThan(0)
    expect(draws.slice(before)).toContain(face)
    expect(draws.every(direction => direction === face)).toBe(true)
    await page.waitForFunction(dir => {
      const action = window.__redCliffsVerify?.read()?.hero.action
      const paints = (window as unknown as { guardPaints: number[] }).guardPaints
      return action?.release === true && paints.at(-1) === dir
    }, face)
  }
})
