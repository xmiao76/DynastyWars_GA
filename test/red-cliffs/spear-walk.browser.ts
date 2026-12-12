import { expect, test } from '@playwright/test'

const baseline = process.env.RED_CLIFFS_CAPTURE_BASELINE === '1'

test('the Spearman walks into thrust range in both facings on the Gangplank', async ({page}, info) => {
  test.skip(info.project.name !== 'development', 'The mirrored encounter setup uses the development bridge.')
  await page.addInitScript(() => {
    const walks: Array<{face:number; cell:number}> = []
    Object.assign(window, {spearWalks: walks})
    const draw = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image: CanvasImageSource, ...args: number[]) {
      if (image instanceof HTMLImageElement && image.naturalWidth === 2380 && image.naturalHeight === 764 && args.length === 8) {
        walks.push({face: Math.sign(this.getTransform().a), cell: args[0]! / 340 + 7 * args[1]! / 382})
      }
      Reflect.apply(draw, this, [image, ...args])
    }
  })
  for (const face of [1,-1]) {
    await page.goto('/?verify=1')
    await page.waitForFunction(() => !!window.__redCliffsVerify)
    await page.getByRole('button',{name:/Enter the Fleet/}).click()
    await page.getByRole('button',{name:/Start Arcade/}).click()
    await page.evaluate(dir => {
      const port = window.__redCliffsVerify!, r = port.read()!
      r.intro = 0; r.go = true; r.hero.x = 904; r.step()
      while (r.travel) r.step()
      const spear = r.enemies.find(f => f.role === 'spear')!
      r.enemies = [spear]; r.intro = 0
      Object.assign(r.hero,{x:480,y:421})
      Object.assign(spear,{x:480-dir*350,y:421,cd:0,face:dir,motion:0})
      port.drive(run => {
        if (spear.motion === 18 || spear.action) run.freeze = 2
        return {x:0,y:0}
      })
    },face)
    await page.waitForFunction(() => window.__redCliffsVerify?.read()?.enemies[0]?.motion === 18)
    await page.locator('.stage').screenshot({path:info.outputPath(`spearman-walk-${face}.png`)})
    await page.evaluate(() => window.__redCliffsVerify!.drive(r => {
      if (r.enemies[0]?.action) r.freeze = 2
      return {x:0,y:0}
    }))
    await page.waitForFunction(() => window.__redCliffsVerify?.read()?.enemies[0]?.action?.name === 'thrust')
    const read = () => page.evaluate(() => (window as unknown as {spearWalks:Array<{face:number;cell:number}>}).spearWalks)
    await page.locator('.stage').screenshot({path:info.outputPath(`spearman-thrust-${face}.png`)})
    if (!baseline) {
      const approach = await read()
      expect(new Set(approach.map(p => p.cell))).toEqual(new Set(Array.from({length:14},(_,i)=>i)))
      expect(approach.every(p => p.face === face)).toBe(true)
      await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
      expect((await read()).length).toBe(approach.length)
    }
  }
})
