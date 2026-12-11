import { expect, test } from '@playwright/test'
import { MOVES } from '../../src/red-cliffs/run'

const baseline = process.env.RED_CLIFFS_CAPTURE_BASELINE === '1'

test('Yu Jin raises a flag once at the reinforcement threshold', async ({page}, info) => {
  test.skip(info.project.name !== 'development', 'The isolated threshold setup uses the development bridge.')
  await page.addInitScript(() => {
    const signal = { flags:0 }
    Object.assign(window,{signal})
    const draw = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image:CanvasImageSource, ...args:number[]) {
      if (image instanceof HTMLImageElement && image.naturalWidth === 246 && image.naturalHeight === 294 && args.length === 4) signal.flags++
      Reflect.apply(draw,this,[image,...args])
    }
  })
  await page.goto('/?verify=1')
  await page.waitForFunction(() => !!window.__redCliffsVerify)
  await page.getByRole('button',{name:/Enter the Fleet/}).click()
  await page.getByRole('button',{name:/Start Arcade/}).click()
  const crossing = await page.evaluate(start => {
    const port = window.__redCliffsVerify!, r = port.read()!
    while (r.deckIndex < 5) {
      r.intro = 0; r.go = true; r.hero.x = 904; r.step()
      while (r.travel) r.step()
    }
    const boss = r.enemies[0]!
    r.intro = 0
    Object.assign(boss,{x:575,y:420,hp:260,cd:180})
    Object.assign(r.hero,{x:480,y:420,inv:0})
    r.step({x:0,y:0,action:'strike'})
    for (let i=0; i<start; i++) r.step()
    const result = {phase:r.phase, hp:boss.hp, reinforcements:r.enemies.slice(1).map(f=>f.role), entries:r.enemies.slice(1).map(f=>f.entry)}
    const target = r.age + 14
    port.drive(run => {if (run.age>=target) run.freeze=2; return {x:0,y:0}})
    return {...result,target}
  },MOVES.jab.start)
  expect(crossing).toMatchObject({phase:2,hp:243,reinforcements:['sword','spear'],entries:[44,64]})
  await page.waitForFunction(target => window.__redCliffsVerify?.read()?.age===target, crossing.target)
  await expect(page.locator('.hud-right')).toContainText('PHASE 2')
  await page.locator('.stage').screenshot({path:info.outputPath('reinforcement-signal.png')})
  const flagDraws = () => page.evaluate(() => (window as unknown as {signal:{flags:number}}).signal.flags)
  if (!baseline) expect(await flagDraws()).toBeGreaterThan(0)
  await page.evaluate(() => {
    const port = window.__redCliffsVerify!, r = port.read()!
    const target = r.age + 58
    port.drive(run => {if (run.age>=target) run.freeze=2; return {x:0,y:0}})
  })
  await page.waitForFunction(() => window.__redCliffsVerify?.read()?.enemies[2]?.entry === 0)
  const snapshot = await flagDraws()
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
  expect(await flagDraws()).toBe(snapshot)
  expect(await page.evaluate(() => window.__redCliffsVerify!.read()!.enemies.map(f=>f.role))).toEqual(['boss','sword','spear'])
})
