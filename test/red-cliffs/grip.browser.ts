import { expect, test } from '@playwright/test'

test('the grip releases a moving Soldier on the same tick in both facings', async ({ page }, info) => {
  test.skip(info.project.name !== 'development', 'The encounter setup uses the development verification bridge.')
  await page.addInitScript(() => {
    const reachPaints: number[] = []
    const guardPaints: number[] = []
    const victimAngles: Array<{face:number; tilt:number}> = []
    Object.assign(window, { reachPaints, guardPaints, victimAngles })
    const original = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image: CanvasImageSource, ...args: number[]) {
      if (image instanceof HTMLImageElement && image.naturalWidth === 410 && image.naturalHeight === 408 && args.length === 4) {
        reachPaints.push(Math.sign(this.getTransform().a))
      }
      if (image instanceof HTMLImageElement && image.naturalWidth === 274 && image.naturalHeight === 410 && args.length === 4) {
        const m = this.getTransform()
        victimAngles.push({face: Math.sign(m.a), tilt: m.b / 2})
      }
      if (image instanceof HTMLImageElement && image.naturalWidth === 2512 && image.naturalHeight === 864 &&
          args.length === 8 && args[0] === 0 && args[1] === 0) {
        if (window.__redCliffsVerify?.read()?.hero.action?.release) guardPaints.push(Math.sign(this.getTransform().a))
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
    const pummeled = await page.evaluate(() => {
      const port = window.__redCliffsVerify!, run = port.read()!
      const soldier = run.grip!
      const before = soldier.hp
      run.step({ x: 0, y: 0, action: 'strike' })
      port.drive(r => { r.freeze = 2; return { x: 0, y: 0 } })
      return { damage: before - soldier.hp, held: run.grip === soldier, heroPose: run.hero.pummelPose, victimPose: soldier.pummelPose }
    })
    expect(pummeled).toEqual({ damage: 13, held: true, heroPose: 11, victimPose: 11 })
    await page.locator('.stage').screenshot({ path: info.outputPath(`pummel-${face}.png`) })
    const before = await page.evaluate(() => (window as unknown as {reachPaints: number[]}).reachPaints.length)
    const released = await page.evaluate(dir => {
      const port = window.__redCliffsVerify!, run = port.read()!
      const soldier = run.grip!
      run.freeze = 0
      run.step({ x: dir, y: 0, action: 'strike' })
      port.drive(r => {
        if (!soldier.thrown && soldier.z === 0 && soldier.down) r.freeze = 2
        return {x:0,y:0}
      })
      return { held: !!run.grip, direction: soldier.thrown?.dir, lift: soldier.z, velocity: soldier.vx, marker: run.hero.action?.release }
    }, face)
    expect(released).toEqual({ held: false, direction: face, lift: 18, velocity: face * 12, marker: true })
    await page.locator('.stage').screenshot({ path: info.outputPath(`released-${face}.png`) })
    await page.waitForFunction(dir => (window as unknown as { victimAngles: Array<{face:number; tilt:number}> }).victimAngles.some(p => p.face === -dir && p.tilt > .94), face)
    const launchAngles = await page.evaluate(() => (window as unknown as { victimAngles: Array<{face:number; tilt:number}> }).victimAngles.slice())
    expect(launchAngles.some(p => p.face === -face && p.tilt > .4 && p.tilt < .85)).toBe(true)
    const draws = await page.evaluate(() => (window as unknown as { reachPaints: number[] }).reachPaints)
    expect(before).toBeGreaterThan(0)
    expect(draws.slice(before)).toContain(face)
    expect(draws.every(direction => direction === face)).toBe(true)
    // The paint observer records the release marker at draw time, so a slow
    // screenshot cannot consume the entire recovery window before we check it.
    await page.waitForFunction(dir => (window as unknown as { guardPaints: number[] }).guardPaints.includes(dir), face)
    await page.waitForFunction(() => {
      const soldier = window.__redCliffsVerify?.read()?.enemies[0]
      return soldier?.z === 0 && !soldier.thrown && soldier.down > 15
    })
    await page.locator('.stage').screenshot({ path: info.outputPath(`landed-${face}.png`) })
  }
})
