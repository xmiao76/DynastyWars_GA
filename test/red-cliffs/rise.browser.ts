import { expect, test } from '@playwright/test'
import { MOVES } from '../../src/red-cliffs/run'

test('the third confirmed strike raises the blade on its existing contact tick', async ({page}, info) => {
  test.skip(info.project.name !== 'development', 'The fixed combo samples use the development bridge.')
  const baseline = process.env.RED_CLIFFS_CAPTURE_BASELINE === '1'
  await page.addInitScript(() => {
    const frames: Array<{tick:number;face:number;key:number}> = []
    Object.assign(window,{riseDraws:frames})
    const draw = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image:CanvasImageSource,...args:number[]) {
      if (image instanceof HTMLImageElement && image.naturalWidth === 1368 && image.naturalHeight === 1308 && args.length === 8) {
        const a = window.__redCliffsVerify?.read()?.hero.action
        if (a?.name === 'rise') frames.push({tick:a.t,face:Math.sign(this.getTransform().a),key:args[0]!/456 + 3*args[1]!/436})
      }
      Reflect.apply(draw,this,[image,...args])
    }
  })
  for (const face of [1,-1]) {
    await page.goto('/?verify=1')
    await page.waitForFunction(()=>!!window.__redCliffsVerify)
    await page.getByRole('button',{name:/Enter the Fleet/}).click()
    await page.getByRole('button',{name:/Start Arcade/}).click()
    await page.evaluate(dir => {
      const port = window.__redCliffsVerify!, r = port.read()!
      r.intro = 0; r.props = []
      Object.assign(r.hero,{x:480,y:420,face:dir})
      Object.assign(r.enemies[0]!,{x:480+dir*65,y:420,hp:150,maxHp:150,cd:900})
      const strike = {x:0,y:0,action:'strike' as const}
      port.drive(run => {
        const a=run.hero.action
        if (a?.name === 'rise') {
          if (a.t === 7) run.freeze=2
          return {x:0,y:0}
        }
        return !a || a.hits.size ? strike : {x:0,y:0}
      },1)
    },face)
    for (const [pose,tick,hp,key] of [['windup',7,112,1],['contact',MOVES.rise.start,85,4],['follow',MOVES.rise.start+MOVES.rise.active-1,85,8],['recovery',26,85,6]] as const) {
      if (pose !== 'windup') await page.evaluate(tick => {
        const port=window.__redCliffsVerify!
        port.read()!.freeze=0
        port.drive(r => {
          if (r.hero.action?.name === 'rise' && r.hero.action.t === tick) r.freeze=2
          return {x:0,y:0}
        },1)
      },tick)
      await page.waitForFunction(tick=>{
        const a=window.__redCliffsVerify?.read()?.hero.action
        return a?.name === 'rise' && a.t === tick
      },tick)
      expect(await page.evaluate(()=>window.__redCliffsVerify!.read()!.enemies[0]!.hp)).toBe(hp)
      if (!baseline) await page.waitForFunction(({tick,key,face}) => (window as unknown as {riseDraws:Array<{tick:number;face:number;key:number}>}).riseDraws.some(p=>p.tick===tick&&p.key===key&&p.face===face),{tick,key,face})
      await page.locator('.stage').screenshot({path:info.outputPath(`rise-${pose}-${face}.png`)})
    }
  }
})
