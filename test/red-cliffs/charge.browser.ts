import { expect, test } from '@playwright/test'
import { MOVES } from '../../src/red-cliffs/run'

test('Yu Jin commits to the marked lane and turns for the second pass', async ({page}, info) => {
  test.skip(info.project.name !== 'development', 'Isolating phase three uses the development bridge.')
  const baseline = process.env.RED_CLIFFS_CAPTURE_BASELINE === '1'
  await page.addInitScript(() => {
    const cells: Array<{frame:number; face:number}> = []
    Object.assign(window, {chargeCells: cells})
    const paint = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image: CanvasImageSource, ...args: number[]) {
      if (image instanceof HTMLImageElement && image.naturalWidth === 1312 && image.naturalHeight === 672 && args.length === 8) {
        cells.push({frame: args[0]! / 328 + args[1]! / 224 * 4, face: Math.sign(this.getTransform().a)})
      }
      Reflect.apply(paint, this, [image, ...args])
    }
  })
  await page.goto('/?verify=1')
  await page.waitForFunction(() => !!window.__redCliffsVerify)
  await page.getByRole('button', {name: /Enter the Fleet/}).click()
  await page.getByRole('button', {name: /Start Arcade/}).click()
  await page.evaluate(() => {
    const r = window.__redCliffsVerify!.read()!
    while (r.deckIndex < 5) {
      r.intro = 0; r.go = true; r.hero.x = 904; r.step()
      while (r.travel) r.step()
    }
    const boss = r.enemies[0]!
    Object.assign(boss, {x: 636, y: 421, cd: 1, entry: 0, hp: 100})
    Object.assign(r.hero, {x: 350, y: 421, inv: 0})
    r.phase = 3; r.intro = 0
  })
  const {start, active} = MOVES.double
  const samples = [
    {name:'tell', t:start-5, second:false, frame:3, face:-1},
    {name:'first-pass', t:start+7, second:false, frame:6, face:-1},
    {name:'turn', t:5, second:true, frame:0, face:1},
    {name:'second-pass', t:start+7, second:true, frame:6, face:1},
    {name:'recovery', t:start+active+49, second:true, frame:9, face:1},
  ] as const
  for (const [index, sample] of samples.entries()) {
    await page.evaluate(({t, second, index}) => {
      const port = window.__redCliffsVerify!, r = port.read()!
      r.freeze = 0
      // After the boss commits to the lane, step the hero to safety via input.
      port.drive(run => {
        const a = run.enemies[0]?.action
        if (a?.name === 'double' && a.second === second && a.t === t) run.freeze = 2
        return {x:0, y:index === 1 && run.hero.y < 461 ? 1 : 0}
      }, 1)
      ;(window as unknown as {chargeCells: unknown[]}).chargeCells.length = 0
    }, {...sample, index})
    await page.waitForFunction(({t,second}) => {
      const a = window.__redCliffsVerify?.read()?.enemies[0]?.action
      return a?.name === 'double' && a.second === second && a.t === t
    }, sample)
    if (!baseline) await page.waitForFunction(({frame,face}) => (window as unknown as {
      chargeCells: Array<{frame:number;face:number}>
    }).chargeCells.some(k => k.frame === frame && k.face === face), sample)
    const state = await page.evaluate(() => {
      const run = window.__redCliffsVerify!.read()!, boss = run.enemies[0]!
      return {x:boss.x, lane:boss.action!.lane, hp:run.hero.hp}
    })
    expect(state.lane).toBe(421)
    if (sample.name === 'first-pass') expect(state.x).toBeLessThan(600)
    if (sample.name === 'second-pass') expect(state.x).toBeGreaterThan(370)
    expect(state.hp).toBe(150)
    await page.locator('.stage').screenshot({path: info.outputPath(`charge-${sample.name}.png`)})
  }
})
