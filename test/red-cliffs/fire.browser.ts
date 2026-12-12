import { expect, test } from '@playwright/test'
import { FIRE } from '../../src/red-cliffs/run'

test('the Burning Deck marks both live fire patches and damages only the occupied lane', async ({page}, info) => {
  test.skip(info.project.name !== 'development', 'The pinned hazard samples use the development bridge.')
  const baseline = process.env.RED_CLIFFS_CAPTURE_BASELINE === '1'
  await page.addInitScript(() => {
    const fires: {x:number;y:number;frame:number}[] = []
    Object.assign(window,{fires})
    const draw = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image:CanvasImageSource,...args:number[]) {
      if (image instanceof HTMLImageElement && image.naturalWidth === 640 && image.naturalHeight === 112 && args.length === 8) {
        const m = this.getTransform()
        fires.push({x:m.e/2,y:m.f/2,frame:args[0]!/128})
      }
      Reflect.apply(draw,this,[image,...args])
    }
  })
  await page.goto('/?verify=1')
  await page.waitForFunction(()=>!!window.__redCliffsVerify)
  await page.getByRole('button',{name:/Enter the Fleet/}).click()
  await page.getByRole('button',{name:/Start Arcade/}).click()
  await page.evaluate(()=>{
    const port=window.__redCliffsVerify!, r=port.read()!
    while (r.deckIndex < 3) {
      r.intro=0; r.go=true; r.hero.x=904; r.step()
      while (r.travel) r.step()
    }
    r.intro=0
    r.enemies=[]
    port.drive(run=>{run.freeze=2; return {x:0,y:0}},1)
  })
  const tile = FIRE[0]!
  for (const [pose,tick,y,hp] of [['outside',100,tile.y+19,150], ['inside',125,tile.y,143]] as const) {
    await page.evaluate(({tick,x,y})=>{
      const port=window.__redCliffsVerify!, r=port.read()!
      Object.assign(r.hero,{x,y,inv:0})
      r.age=tick-1; r.freeze=0
      ;(window as unknown as {fires: unknown[]}).fires.length=0
      port.drive(run=>{if (run.age===tick) run.freeze=2; return {x:0,y:0}},1)
    },{tick,x:tile.x,y})
    await page.waitForFunction(target=>window.__redCliffsVerify?.read()?.age===target,tick)
    await expect(page.locator('.hud-left [role=meter]')).toHaveAttribute('aria-valuenow',String(hp))
    await page.locator('.stage').screenshot({path:info.outputPath(`fire-${pose}.png`)})
    if (!baseline) {
      const draws=await page.evaluate(()=>(window as unknown as {fires:{x:number;y:number;frame:number}[]}).fires)
      for (const [i,{x,y}] of FIRE.entries()) expect(draws).toContainEqual({x,y,frame:(Math.floor(tick/5)+2*i)%5})
    }
  }
})
