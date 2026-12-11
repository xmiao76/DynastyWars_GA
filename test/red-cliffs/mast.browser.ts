import { expect, test } from '@playwright/test'
import { MAST } from '../../src/red-cliffs/run'

test('the mast telegraphs, hits its marked lane once and remains on deck', async ({page}, info) => {
  test.skip(info.project.name !== 'development', 'The isolated hazard setup uses the development bridge.')
  await page.addInitScript(() => {
    const mastHeights: number[] = []
    Object.assign(window, {mastHeights})
    const draw = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image: CanvasImageSource, ...args: number[]) {
      if (image instanceof HTMLImageElement && image.naturalWidth === 440 && image.naturalHeight === 94) mastHeights.push(this.getTransform().f / 2)
      Reflect.apply(draw, this, [image, ...args])
    }
  })
  await page.goto('/?verify=1')
  await page.waitForFunction(() => !!window.__redCliffsVerify)
  await page.getByRole('button', {name:/Enter the Fleet/}).click()
  await page.getByRole('button', {name:/Start Arcade/}).click()
  await page.evaluate(({x,y,age}) => {
    const port = window.__redCliffsVerify!, r = port.read()!
    while (r.deckIndex < 3) {
      r.intro = 0; r.go = true; r.hero.x = 904; r.step()
      while (r.travel) r.step()
    }
    r.intro = 0; r.age = age
    Object.assign(r.hero, {x,y,inv:0})
    for (const e of r.enemies) { e.x = 872; e.y = 470; e.cd = 900 }
  }, {x:MAST.x,y:MAST.y,age:MAST.warn-1})
  const heights: Array<number|undefined> = []
  for (const [name, tick, hp] of [['warning', MAST.warn+48, 150], ['falling', MAST.fall-6, 150], ['impact', MAST.fall, 126], ['settled', MAST.end+6, 126]] as const) {
    await page.evaluate(target => {
      const port = window.__redCliffsVerify!
      const heights = (window as unknown as {mastHeights: number[]}).mastHeights
      heights.length = 0
      port.read()!.freeze = 0
      port.drive(r => {
        if (r.age === target) r.freeze = 2
        return {x:0,y:0}
      }, 1)
    }, tick)
    await page.waitForFunction(target => window.__redCliffsVerify?.read()?.age === target, tick)
    await expect(page.locator('.hud-left [role=meter]')).toHaveAttribute('aria-valuenow',String(hp))
    await page.locator('.stage').screenshot({path:info.outputPath(`mast-${name}.png`)})
    heights.push(await page.evaluate(() => (window as unknown as {mastHeights: number[]}).mastHeights.at(-1)))
  }
  if (process.env.RED_CLIFFS_CAPTURE_BASELINE !== '1') {
    expect(heights[0]).toBeUndefined()
    expect(heights[1]).toBeLessThan(heights[2]!)
    expect(heights[3]).toBeCloseTo(MAST.y-8, 0)
  }
})
