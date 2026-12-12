import { expect, test } from '@playwright/test'
import { MOVES } from '../../src/red-cliffs/run'

const { start, active } = MOVES.jab
const samples = [['windup', start - 1, '512,0'], ['contact', start, '1024,0'], ['follow', start + active - 1, '0,512'], ['recover', start + active, '512,512']] as const

test('Guan Yu draws through contact and follows through in both facings', async ({page}, info) => {
  test.skip(info.project.name !== 'development', 'Matched pose samples use the development bridge.')
  const baseline = process.env.RED_CLIFFS_CAPTURE_BASELINE === '1'
  await page.addInitScript(() => {
    const draws: Array<{tick: number; face: number; cell: string}> = []
    Object.assign(window, { openingSlashDraws: draws })
    const draw = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (source: CanvasImageSource, ...args: number[]) {
      if (source instanceof HTMLImageElement && source.naturalWidth === 1536 && source.naturalHeight === 1024 && args[2] === 512 && args[3] === 512 && args.length === 8) {
        const a = window.__redCliffsVerify?.read()?.hero.action
        if (a?.name === 'jab') draws.push({tick: a.t, face: Math.sign(this.getTransform().a), cell: `${args[0]},${args[1]}`})
      }
      Reflect.apply(draw,this,[source,...args])
    }
  })
  for (const face of [1,-1]) {
    await page.goto('/?verify=1')
    await page.waitForFunction(() => !!window.__redCliffsVerify)
    await page.getByRole('button',{name:/Enter the Fleet/}).click()
    await page.getByRole('button',{name:/Start Arcade/}).click()
    for (const [pose,tick,cell] of samples) {
      await page.evaluate(({face,first,tick}) => {
        const port=window.__redCliffsVerify!, r=port.read()!
        if (first) {
          r.intro=0; r.props=[]
          Object.assign(r.hero,{x:480,y:420,face})
          Object.assign(r.enemies[0]!,{x:480+face*72,y:420,cd:900})
        }
        r.freeze=0
        let strike=first
        port.drive(run => {
          if (run.hero.action?.name==='jab' && run.hero.action.t===tick) run.freeze=2
          const input=strike ? {x:0,y:0,action:'strike' as const} : {x:0,y:0}
          strike=false; return input
        },1)
      },{face,first:pose==='windup',tick})
      await page.waitForFunction(t=>window.__redCliffsVerify?.read()?.hero.action?.t===t,tick)
      const hp = await page.evaluate(() => window.__redCliffsVerify!.read()!.enemies[0]!.hp)
      expect(hp).toBe(tick < MOVES.jab.start ? 43 : 43 - MOVES.jab.damage)
      if (!baseline) await page.waitForFunction(({tick,face,cell}) => (window as unknown as {openingSlashDraws: Array<{tick:number;face:number;cell:string}>}).openingSlashDraws.some(draw=>draw.tick===tick&&draw.face===face&&draw.cell===cell),{tick,face,cell})
      await page.locator('.stage').screenshot({path:info.outputPath(`opening-${pose}-${face}.png`)})
    }
  }
})
