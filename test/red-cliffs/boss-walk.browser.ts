import { expect, test } from '@playwright/test'

test('Yu Jin walks in both facings before committing to a charge', async ({page}, info) => {
  test.skip(info.project.name !== 'development', 'The mirrored Command Deck setup uses the development bridge.')
  const baseline = process.env.RED_CLIFFS_CAPTURE_BASELINE === '1'
  await page.addInitScript(() => {
    const strides: Array<{face:number; key:number; attacking:boolean}> = []
    const chargeFaces: number[] = []
    Object.assign(window, {bossMotion:{strides,chargeFaces}})
    const draw = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image:CanvasImageSource, ...args:number[]) {
      if (image instanceof HTMLImageElement && args.length === 8) {
        const face = Math.sign(this.getTransform().a)
        if (image.naturalWidth === 1708 && image.naturalHeight === 736) {
          strides.push({face,key:args[0]!/244+7*args[1]!/368,attacking:!!window.__redCliffsVerify?.read()?.enemies[0]?.action})
        } else if (image.naturalWidth === 1312 && image.naturalHeight === 672) chargeFaces.push(face)
      }
      Reflect.apply(draw,this,[image,...args])
    }
  })
  for (const dir of [1,-1]) {
    await page.goto('/?verify=1')
    await page.waitForFunction(()=>!!window.__redCliffsVerify)
    await page.getByRole('button',{name:/Enter the Fleet/}).click()
    await page.getByRole('button',{name:/Start Arcade/}).click()
    await page.evaluate(face => {
      const port = window.__redCliffsVerify!, r = port.read()!
      while (r.deckIndex < 5) {
        r.intro=0; r.go=true; r.hero.x=904; r.step()
        while (r.travel) r.step()
      }
      const boss=r.enemies[0]!
      r.intro=r.freeze=0
      Object.assign(r.hero,{x:480,y:422})
      Object.assign(boss,{x:480-face*280,y:422,cd:120,motion:0,face,action:undefined})
      const evidence=(window as unknown as {bossMotion:{strides:unknown[];chargeFaces:number[]}}).bossMotion
      evidence.strides.length=evidence.chargeFaces.length=0
      port.drive(run=>{
        if (boss.motion>=16) run.freeze=2
        return {x:0,y:0}
      })
    },dir)
    await page.waitForFunction(()=>window.__redCliffsVerify?.read()?.enemies[0]?.motion===16)
    const x=await page.evaluate(()=>window.__redCliffsVerify!.read()!.enemies[0]!.x)
    expect(x).toBeCloseTo(480-dir*(280-16*2.1),3)
    await page.locator('.stage').screenshot({path:info.outputPath(`boss-stride-${dir}.png`)})
    await page.evaluate(()=>{
      const port=window.__redCliffsVerify!, r=port.read()!, boss=r.enemies[0]!
      port.drive(run=>{
        if (boss.action) run.freeze=2
        else if (boss.motion>=70) { run.phase=3; boss.cd=0 }
        return {x:0,y:0}
      })
    })
    await page.waitForFunction(()=>window.__redCliffsVerify?.read()?.enemies[0]?.action?.name==='double')
    await page.waitForFunction(face=>(window as unknown as {bossMotion:{chargeFaces:number[]}}).bossMotion.chargeFaces.includes(face),dir)
    if (!baseline) {
      const keys=await page.evaluate(()=>(window as unknown as {bossMotion:{strides:{face:number;key:number;attacking:boolean}[]}}).bossMotion.strides)
      // One canvas draw can follow several simulation ticks. Verify the stride
      // advances and wraps without requiring a paint of every intermediate key.
      expect(new Set(keys.map(k=>k.key)).size).toBeGreaterThanOrEqual(8)
      expect(keys.some((k,i)=>i>0 && k.key<keys[i-1]!.key)).toBe(true)
      expect(keys.every(k=>k.face===dir&&!k.attacking)).toBe(true)
    }
  }
})
