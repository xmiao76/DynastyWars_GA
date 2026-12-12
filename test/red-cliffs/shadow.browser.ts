import { expect, test } from '@playwright/test'

test('the jump shadow stays on deck, softens in flight, and returns at landing', async ({page}, info) => {
  test.skip(info.project.name !== 'development', 'Matched floor, apex and landing captures pin the simulation through the development bridge.')
  const baseline = process.env.RED_CLIFFS_CAPTURE_BASELINE === '1'
  await page.addInitScript(() => {
    const draws: {x:number; y:number; width:number; opacity:number}[] = []
    Object.assign(window,{shadowDraws:draws})
    const radial = CanvasRenderingContext2D.prototype.createRadialGradient
    CanvasRenderingContext2D.prototype.createRadialGradient = function (...args: Parameters<typeof radial>) {
      if (args[0] === 0 && args[1] === 0 && args[2] === 0 && args[3] === 0 && args[4] === 0 && args[5] === 1) {
        const m = this.getTransform()
        draws.push({x:m.e/2,y:m.f/2,width:m.a/2,opacity:this.globalAlpha})
      }
      return Reflect.apply(radial,this,args)
    }
  })
  await page.goto('/?verify=1')
  await page.waitForFunction(()=>!!window.__redCliffsVerify)
  await page.getByRole('button',{name:/Enter the Fleet/}).click()
  await page.getByRole('button',{name:/Start Arcade/}).click()
  await page.evaluate(()=>{
    const port=window.__redCliffsVerify!, r=port.read()!
    r.intro=0; r.hero.x=465; r.hero.y=421; r.enemies=[]; r.freeze=2
    port.drive(run=>{run.freeze=2; return {x:0,y:0}},1)
  })
  const snapshots = []
  for (const pose of ['ground','apex','landing'] as const) {
    if (pose !== 'ground') await page.evaluate(pose=>{
      const port=window.__redCliffsVerify!, r=port.read()!
      r.freeze=0
      let launch = pose==='apex'
      port.drive(run=>{
        if (launch) {launch=false; return {x:0,y:0,action:'jump'}}
        if (pose==='apex' ? run.hero.vz <= 0 : run.hero.z===0) run.freeze=2
        return {x:0,y:0}
      },1)
    },pose)
    await page.waitForFunction(pose=>{
      const run=window.__redCliffsVerify?.read(), h=run?.hero
      return !!run?.freeze && !!h && (pose==='apex' ? h.z>80 && h.vz<=0 : h.z===0 && (pose==='ground'||!!h.landPose))
    },pose)
    await page.locator('.stage').screenshot({path:info.outputPath(`shadow-${pose}.png`)})
    const shadow = await page.evaluate(()=>(window as unknown as {shadowDraws:{x:number;y:number;width:number;opacity:number}[]}).shadowDraws.at(-1))
    snapshots.push(shadow)
  }
  if (!baseline) {
    const [ground,apex,landing]=snapshots
    expect(ground).toMatchObject({x:465,y:422.5})
    expect(apex).toMatchObject({x:465,y:422.5})
    expect(apex!.opacity).toBeLessThan(ground!.opacity*.65)
    expect(apex!.width).toBeGreaterThan(ground!.width)
    expect(landing).toEqual(ground)
  }
})
