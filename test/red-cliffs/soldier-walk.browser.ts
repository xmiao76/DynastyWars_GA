import { expect, test } from '@playwright/test'

const baseline = process.env.RED_CLIFFS_CAPTURE_BASELINE === '1'

test('the Sword Soldier steps toward Guan Yu in both facings and stops in attack range', async ({page}, info) => {
  test.skip(info.project.name !== 'development', 'The mirrored encounter setup uses the development bridge.')
  await page.addInitScript(() => {
    const walkCells: Array<{face:number; cell:number}> = []
    Object.assign(window,{walkCells})
    const draw = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image: CanvasImageSource, ...args: number[]) {
      if (image instanceof HTMLImageElement && image.naturalWidth === 2100 && image.naturalHeight === 832 && args.length === 8) {
        walkCells.push({face: Math.sign(this.getTransform().a), cell: args[0]! / 300 + 7 * args[1]! / 416})
      }
      Reflect.apply(draw,this,[image,...args])
    }
  })
  for (const face of [1,-1]) {
    await page.goto('/?verify=1')
    await page.waitForFunction(() => !!window.__redCliffsVerify)
    await page.getByRole('button',{name:/Enter the Fleet/}).click()
    await page.getByRole('button',{name:/Start Arcade/}).click()
    await page.evaluate(dir => {
      const port = window.__redCliffsVerify!, run = port.read()!, f = run.enemies[0]!
      run.intro = 0
      Object.assign(run.hero,{x:480,y:420})
      Object.assign(f,{x:480-dir*235,y:420,cd:0,face:dir,motion:0})
      port.drive(r => {
        const soldier = r.enemies[0]!
        if (soldier.motion === 12 || soldier.action) r.freeze = 2
        return {x:0,y:0}
      })
    },face)
    await page.waitForFunction(() => window.__redCliffsVerify?.read()?.enemies[0]?.motion === 12)
    await page.locator('.stage').screenshot({path:info.outputPath(`soldier-walk-${face}.png`)})
    await page.evaluate(() => {
      window.__redCliffsVerify!.drive(r => {
        if (r.enemies[0]?.action) r.freeze = 2
        return {x:0,y:0}
      })
    })
    await page.waitForFunction(() => window.__redCliffsVerify?.read()?.enemies[0]?.action?.name === 'sword')
    const read = () => page.evaluate(() => (window as unknown as {walkCells:Array<{face:number;cell:number}>}).walkCells)
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
    const approach = await read()
    if (!baseline) {
      expect(new Set(approach.map(p=>p.cell))).toEqual(new Set(Array.from({length:14},(_,i)=>i)))
      expect(approach.every(p => p.face === face)).toBe(true)
      await page.locator('.stage').screenshot({path:info.outputPath(`soldier-windup-${face}.png`)})
      expect((await read()).length).toBe(approach.length)
    }
  }
})
