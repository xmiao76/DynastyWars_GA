import { expect, test } from '@playwright/test'

test('the Brute strides into crush range on the Flagship Foredeck', async ({page}, info) => {
  test.skip(info.project.name !== 'development', 'The isolated encounter uses the development bridge.')
  const baseline = process.env.RED_CLIFFS_CAPTURE_BASELINE === '1'
  await page.addInitScript(() => {
    const keys: Array<{cell:number; face:number}> = []
    Object.assign(window, {bruteWalkKeys:keys})
    const draw = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image:CanvasImageSource, ...args:number[]) {
      if (image instanceof HTMLImageElement && image.naturalWidth === 1442 && image.naturalHeight === 550 && args.length === 8) {
        keys.push({face:Math.sign(this.getTransform().a),cell:args[0]! / 206 + args[1]! / 275 * 7})
      }
      Reflect.apply(draw,this,[image,...args])
    }
  })
  await page.goto('/?verify=1')
  await page.waitForFunction(() => !!window.__redCliffsVerify)
  await page.getByRole('button',{name:/Enter the Fleet/}).click()
  await page.getByRole('button',{name:/Start Arcade/}).click()
  for (const dir of [1,-1]) {
    await page.evaluate(dir => {
      const port = window.__redCliffsVerify!, r = port.read()!
      while (r.deckIndex < 4) {
        r.intro = 0; r.go = true; r.hero.x = 904; r.step()
        while (r.travel) r.step()
      }
      const brute = r.enemies.find(f=>f.role==='brute')!
      r.enemies = [brute]; r.intro = r.freeze = 0
      Object.assign(r.hero,{x:480,y:425})
      Object.assign(brute,{x:480-dir*220,y:425,cd:0,face:dir,motion:0,action:undefined})
      ;(window as unknown as {bruteWalkKeys:unknown[]}).bruteWalkKeys.length = 0
      port.drive(r=>{
        if (brute.motion >= 22) r.freeze = 2
        return {x:0,y:0}
      })
    },dir)
    await page.waitForFunction(() => window.__redCliffsVerify?.read()?.enemies[0]?.motion === 22)
    const x = await page.evaluate(() => window.__redCliffsVerify!.read()!.enemies[0]!.x)
    expect(x).toBeCloseTo(480-dir*(220-22*1.18),3)
    await page.locator('.stage').screenshot({path:info.outputPath(`stride-${dir}.png`)})
    await page.evaluate(() => window.__redCliffsVerify!.drive(r=>{
      if (r.enemies[0]?.action) r.freeze=2
      return {x:0,y:0}
    }))
    await page.waitForFunction(() => window.__redCliffsVerify?.read()?.enemies[0]?.action?.name === 'crush')
    await page.locator('.stage').screenshot({path:info.outputPath(`crush-${dir}.png`)})
    const read = () => page.evaluate(() => (window as unknown as {bruteWalkKeys:Array<{cell:number; face:number}>}).bruteWalkKeys)
    const keys = await read()
    if (!baseline) {
      expect(new Set(keys.map(k=>k.cell))).toEqual(new Set(Array.from({length:14},(_,i)=>i)))
      expect(keys.every(k=>k.face===dir)).toBe(true)
      await page.evaluate(() => new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
      expect((await read()).length).toBe(keys.length)
    }
  }
})
