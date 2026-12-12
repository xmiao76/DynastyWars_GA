import { expect, test } from '@playwright/test'
import { MOVES } from '../../src/red-cliffs/run'

const phases = [['aim', MOVES.shot.start - 3, 7], ['release', MOVES.shot.start, 8], ['flight', MOVES.shot.start + 8, 9], ['lower', MOVES.shot.start + 17, 10]] as const

test('archer aims, fires along its locked lane, and lowers the bow on the Archer Deck', async ({page}, info) => {
  test.skip(info.project.name !== 'development', 'The isolated encounter setup uses the development bridge.')
  const baseline = process.env.RED_CLIFFS_CAPTURE_BASELINE === '1'
  await page.addInitScript(() => {
    const archerKeys: {face: number; frame: number}[] = []
    const arrowDraws: {x:number;y:number;dir:number;life:number}[] = []
    Object.assign(window, {archerKeys, arrowDraws})
    const draw = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image: CanvasImageSource, ...args: number[]) {
      if (image instanceof HTMLImageElement && image.naturalWidth === 640 && image.naturalHeight === 624 && args.length === 8) {
        archerKeys.push({face: Math.sign(this.getTransform().a), frame: args[0]! / 160 + args[1]! / 208 * 4})
      }
      if (image instanceof HTMLImageElement && image.naturalWidth === 96 && image.naturalHeight === 16 && args.length === 4) {
        const m = this.getTransform()
        const arrow = window.__redCliffsVerify?.read()?.arrows[0]
        arrowDraws.push({x:m.e/2,y:m.f/2,dir:Math.sign(m.a),life:arrow?.life ?? 0})
      }
      Reflect.apply(draw, this, [image, ...args])
    }
  })
  await page.goto('/?verify=1')
  await page.waitForFunction(() => !!window.__redCliffsVerify)
  await page.getByRole('button', {name: /Enter the Fleet/}).click()
  await page.getByRole('button', {name: /Start Arcade/}).click()
  await page.evaluate(() => {
    const run = window.__redCliffsVerify!.read()!
    while (run.deckIndex < 2) {
      run.intro = 0; run.go = true; run.hero.x = 904; run.step()
      while (run.travel) run.step()
    }
    const archer = run.enemies.find(f => f.role === 'archer')!
    run.enemies = [archer]
    Object.assign(archer, {x:595,y:421,cd:6,entry:0})
    Object.assign(run.hero, {x:401,y:421,inv:0})
    run.intro = 0
  })
  for (const [name, tick, frame] of phases) {
    await page.evaluate(target => {
      const port = window.__redCliffsVerify!, run = port.read()!
      run.freeze = 0
      port.drive(r => {
        if (r.enemies[0]?.action?.t === target) r.freeze = 2
        return {x:0,y:0}
      }, 1)
    }, tick)
    await page.waitForFunction(t => window.__redCliffsVerify?.read()?.enemies[0]?.action?.t === t, tick)
    if (!baseline) await page.waitForFunction(f => (window as unknown as {archerKeys: Array<{frame:number;face:number}>}).archerKeys.some(k => k.frame === f && k.face === -1), frame)
    const state = await page.evaluate(() => {
      const run = window.__redCliffsVerify!.read()!
      return {hp:run.hero.hp, arrows:run.arrows.map(({x,y,dir,life}) => ({x,y,dir,life}))}
    })
    if (name === 'aim') expect(state).toEqual({hp:150,arrows:[]})
    if (name === 'lower') expect(state).toEqual({hp:140,arrows:[]})
    if (name === 'release' || name === 'flight') {
      const arrow = state.arrows[0]!
      expect(state.hp).toBe(150)
      expect(state.arrows).toHaveLength(1)
      expect(arrow).toMatchObject({y:421,dir:-1,life:name === 'release' ? 84 : 76})
      if (!baseline) {
        await expect.poll(() => page.evaluate(life => {
          const draws = (window as unknown as {arrowDraws: {x:number;y:number;dir:number;life:number}[]}).arrowDraws
          return draws.find(p => p.life === life)
        }, arrow.life)).toMatchObject({x:expect.closeTo(arrow.x - (arrow.life - 76)*4.5, 3),y:318,dir:-1})
      }
    }
    await page.locator('.stage').screenshot({path: info.outputPath(`archer-${name}.png`)})
  }
})
