import { expect, test } from '@playwright/test'

test('a live Gangplank thrust paints planted windup, contact and recovery', async ({ page }, info) => {
  test.skip(info.project.name !== 'development', 'The isolated encounter setup uses the development bridge.')
  const baseline = process.env.RED_CLIFFS_CAPTURE_BASELINE === '1'
  await page.addInitScript(() => {
    const frames: number[] = []
    Object.assign(window, { thrustFrames: frames })
    const draw = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image: CanvasImageSource, ...args: number[]) {
      if (image instanceof HTMLImageElement && image.naturalWidth === 1408 && image.naturalHeight === 558 && args.length === 8) {
        frames.push(Math.floor(args[0]! / 352) + Math.floor(args[1]! / 186) * 4)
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
    run.intro = 0; run.go = true; run.hero.x = 904; run.step()
    while (run.travel) run.step()
    const spear = run.enemies.find(f => f.role === 'spear')!
    run.enemies = [spear]
    Object.assign(spear, {x:578,y:425,cd:6,entry:0})
    Object.assign(run.hero, {x:446,y:425,inv:0})
    run.intro = 0
  })
  // Freeze at a real sim tick for matched before/after captures. The game
  // still advances the attack, tests the lane and resolves contact itself.
  for (const [name, target] of [['windup', 28], ['contact', 36], ['recovery', 54]] as const) {
    await page.evaluate(tick => {
      const port = window.__redCliffsVerify!, run = port.read()!
      run.freeze = 0
      port.drive(r => {
        if (r.enemies[0]?.action?.t === tick) r.freeze = 2
        return { x:0,y:0 }
      }, 1)
    }, target)
    await page.waitForFunction(tick => window.__redCliffsVerify?.read()?.enemies[0]?.action?.t === tick, target)
    await page.locator('.stage').screenshot({ path:info.outputPath(`spear-${name}.png`) })
    if (name === 'windup') await expect(page.locator('.hud-left [role=meter]')).toHaveAttribute('aria-valuenow','150')
    else await expect(page.locator('.hud-left [role=meter]')).toHaveAttribute('aria-valuenow','138')
  }
  if (!baseline) {
    const frames = await page.evaluate(() => (window as unknown as { thrustFrames: number[] }).thrustFrames)
    expect(frames).toEqual(expect.arrayContaining([0,3,5,7,8]))
    expect(frames.indexOf(5)).toBeLessThan(frames.indexOf(7))
    expect(frames.indexOf(7)).toBeLessThan(frames.indexOf(8))
  }
})
