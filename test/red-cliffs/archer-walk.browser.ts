import { expect, test } from '@playwright/test'

test('the Archer walks and retreats without turning the bow away, then plants to aim', async ({page}, info) => {
  test.skip(info.project.name !== 'development', 'The isolated spacing setup uses the development bridge.')
  const baseline = process.env.RED_CLIFFS_CAPTURE_BASELINE === '1'
  await page.addInitScript(() => {
    const draws: {face:number; cell:number; aiming:boolean}[] = []
    const aimFaces: number[] = []
    Object.assign(window,{archerStrides:draws, archerAimFaces:aimFaces})
    const draw = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image:CanvasImageSource, ...args:number[]) {
      if (image instanceof HTMLImageElement && image.naturalWidth === 1728 && image.naturalHeight === 696 && args.length === 8) {
        const aiming = window.__redCliffsVerify?.read()?.enemies[0]?.action?.name === 'shot'
        draws.push({face:Math.sign(this.getTransform().a),cell:args[0]! / 216 + 8 * args[1]! / 348, aiming})
      }
      if (image instanceof HTMLImageElement && image.naturalWidth === 640 && image.naturalHeight === 624 && args.length === 8) {
        aimFaces.push(Math.sign(this.getTransform().a))
      }
      Reflect.apply(draw,this,[image,...args])
    }
  })
  await page.goto('/?verify=1')
  await page.waitForFunction(() => !!window.__redCliffsVerify)
  await page.getByRole('button',{name:/Enter the Fleet/}).click()
  await page.getByRole('button',{name:/Start Arcade/}).click()
  for (const [pose, dir, initial, expected] of [['approach',1,142,3], ['retreat',-1,601,12]] as const) {
    await page.evaluate(({dir,initial}) => {
      const port = window.__redCliffsVerify!, r = port.read()!
      while (r.deckIndex < 2) {
        r.intro = 0; r.go = true; r.hero.x = 904; r.step()
        while (r.travel) r.step()
      }
      const archer = r.enemies.find(f=>f.role==='archer')!
      r.enemies = [archer]; r.intro = 0; r.freeze = 0
      Object.assign(r.hero,{x:480,y:421})
      Object.assign(archer,{x:initial,y:421,cd:120,face:dir,motion:0,action:undefined})
      const evidence = window as unknown as {archerStrides:unknown[]; archerAimFaces:number[]}
      evidence.archerStrides.length = 0
      evidence.archerAimFaces.length = 0
      port.drive(run=>{
        if (archer.motion >= 9) run.freeze = 2
        return {x:0,y:0}
      })
    },{dir,initial})
    await page.waitForFunction(() => window.__redCliffsVerify?.read()?.enemies[0]?.motion === 9)
    const x = await page.evaluate(() => window.__redCliffsVerify!.read()!.enemies[0]!.x)
    expect(x).toBeCloseTo(initial + 9 * 1.73, 3)
    await page.locator('.stage').screenshot({path:info.outputPath(`${pose}.png`)})
    const read = () => page.evaluate(() => (window as unknown as {archerStrides:{face:number;cell:number;aiming:boolean}[]}).archerStrides)
    const draws = await read()
    if (!baseline) {
      expect(draws.at(-1)).toEqual({face:dir,cell:expected,aiming:false})
      expect(new Set(draws.map(p=>p.cell)).size).toBeGreaterThan(1)
    }
    await page.evaluate(() => {
      const port=window.__redCliffsVerify!, r=port.read()!
      r.enemies[0]!.cd = 0; r.freeze = 0
      port.drive(run=>{ if(run.enemies[0]?.action) run.freeze=2; return {x:0,y:0} })
    })
    await page.waitForFunction(() => window.__redCliffsVerify?.read()?.enemies[0]?.action?.name === 'shot')
    await page.locator('.stage').screenshot({path:info.outputPath(`${pose}-aim.png`)})
    await page.waitForFunction(face => (window as unknown as {archerAimFaces:number[]}).archerAimFaces.includes(face),dir)
    expect((await read()).some(p => p.aiming)).toBe(false)
  }
})
