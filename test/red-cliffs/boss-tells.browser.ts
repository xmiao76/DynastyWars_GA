import { expect, test } from '@playwright/test'

const patterns = ['sabre', 'backhand', 'volley', 'leap', 'guard'] as const

test('Yu Jin has different windup, contact, and recovery poses for the non-charge patterns', async ({page}, info) => {
  test.skip(info.project.name !== 'development', 'Pattern fixtures use the development bridge.')
  test.setTimeout(60_000)
  await page.addInitScript(() => {
    const keys: string[] = []
    Object.assign(window, { bossPoseKeys: keys })
    const draw = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image: CanvasImageSource, ...args: number[]) {
      if (image instanceof HTMLImageElement && image.naturalWidth === 1312 && image.naturalHeight === 672 && args.length === 8) {
        const m = this.getTransform()
        keys.push([args[0]! / 328 + args[1]! / 224 * 4, m.a.toFixed(2), m.b.toFixed(2), m.c.toFixed(2)].join('/'))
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
    while (run.deckIndex < 5) {
      run.intro = 0; run.go = true; run.hero.x = 904; run.step()
      while (run.travel) run.step()
    }
    run.intro = 0; run.freeze = 9999
    Object.assign(run.hero, { x: 414, y: 435 })
    Object.assign(run.enemies[0]!, { x: 536, y: 431, face: -1, entry: 0 })
  })
  const signatures = new Map<string, string[]>()
  for (const name of patterns) for (const phase of ['windup','contact','recovery'] as const) {
    const keys = await page.evaluate(async ({name,phase}) => {
      const port = window.__redCliffsVerify!
      const keys = (window as unknown as {bossPoseKeys: string[]}).bossPoseKeys
      keys.length = 0
      port.drive((run,moves) => {
        const f = run.enemies[0]!, s = moves[name]
        const t = phase === 'windup' ? Math.floor(s.start * .76) : phase === 'contact' ? s.start : s.start + s.active + Math.floor(s.end / 2)
        f.z = name === 'leap' && phase === 'windup' ? 60 : 0
        f.action = {name,t,lane:f.y,x:f.x,hits:new Set(),second:false,paid:false}
        return {x:0,y:0}
      }, 1)
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
      return [...new Set(keys)]
    }, {name,phase})
    await page.locator('.stage').screenshot({path:info.outputPath(`${name}-${phase}.png`)})
    signatures.set(`${name}/${phase}`,keys)
  }
  if (process.env.RED_CLIFFS_CAPTURE_BASELINE !== '1') {
    for (const [phase, keys] of signatures) expect(keys,phase).not.toEqual([])
    const atContact = patterns.map(name => signatures.get(`${name}/contact`)!.at(-1))
    expect(new Set(atContact).size).toBe(patterns.length)
  }
})
