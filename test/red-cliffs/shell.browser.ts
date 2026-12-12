import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

async function shot(page: Page, name: string) { await page.locator('.stage').screenshot({ path:test.info().outputPath(`${name}.png`) }) }
function observe(page: Page, base: string) {
  const faults: string[] = []
  page.on('pageerror', e=>faults.push(e.message))
  page.on('console', e=>{ if(e.type()==='error') faults.push(e.text()) })
  page.on('requestfailed', r=>faults.push(`${r.url()} ${r.failure()?.errorText}`))
  page.on('response', r=>{ if(r.status()>=400) faults.push(`${r.status()} ${r.url()}`) })
  page.on('request', r=>{ if(!r.url().startsWith(`${base}/`) && !r.url().startsWith('data:') && !r.url().startsWith(`blob:${base}/`)) faults.push(`Unexpected network request ${r.url()}`) })
  return faults
}

test.describe.configure({ mode: 'serial' })
test.use({ video: 'on' })

test('title → ready → Arcade, real keyboard contact, pause/focus reset, and restart', async ({page,baseURL}, info) => {
  const faults = observe(page,baseURL!)
  // Observe actual painted positions, not wall time: a loaded browser may
  // have advanced fewer gameplay ticks by the time a timeout expires.
  await page.addInitScript(() => {
    const position = { hero: 0, soldier: 0 }
    Object.assign(window, { firstContactPosition: position })
    const original = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image: CanvasImageSource, ...args: number[]) {
      if (image instanceof HTMLImageElement) {
        const m = this.getTransform()
        if (image.naturalWidth === 2512 && args.length === 8) position.hero = m.e / 2
        const soldierIdle = image.naturalWidth === 274 && image.naturalHeight === 410 && args.length === 4
        const soldierMotion = (image.naturalWidth === 2100 || image.naturalWidth === 1392) && args.length === 8
        if (soldierIdle || soldierMotion) position.soldier = m.e / 2
      }
      Reflect.apply(original, this, [image, ...args])
    }
  })
  const assets = new Set<string>()
  page.on('response', response => {
    // Phaser fetches image bytes through XHR before decoding a generated blob URL.
    if (response.ok() && response.headers()['content-type']?.startsWith('image/webp')) assets.add(new URL(response.url()).pathname)
  })
  const production = info.project.name !== 'development'
  await page.goto(production?'/?verify=1':'/')
  await expect(page.getByRole('heading', {name:/Red Cliffs Ablaze/i})).toBeVisible()
  if (production) expect(await page.evaluate(()=>('__redCliffsVerify' in window))).toBe(false)
  await page.locator('canvas').waitFor()
  for (const name of ['guan-yu-jab', 'guan-yu-opening', 'guan-yu-walk', 'guan-yu-jump', 'guan-yu-reach', 'guan-yu-heavy', 'soldier', 'soldier-walk', 'soldier-sweep', 'spearman', 'spearman-thrust', 'archer', 'archer-shot', 'brute', 'brute-crush', 'yu-jin', 'yu-jin-charge', 'fleet-props', 'prow']) {
    expect([...assets].some(path => new RegExp(`/\\b${name}(?:-[^/]+)?\\.webp$`).test(path)), name).toBe(true)
  }
  await page.evaluate(async()=>{await document.fonts.load('19px "Cliffs CJK"','赤壁烽火');await document.fonts.ready})
  await shot(page,'01-title')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading',{name:'Guan Yu · 关羽'})).toBeVisible()
  await expect(page.getByRole('button',{name:'Practice',exact:true})).toHaveCount(info.project.name==='development'?1:0)
  await page.keyboard.press('Enter')
  await expect(page.locator('.hud-mid')).toContainText('Prow')
  await expect(page.getByRole('meter')).toHaveAttribute('aria-valuenow','150')
  await expect(page.locator('#hud')).toHaveAttribute('data-phase','combat')
  await shot(page,'02-prow-idle')
  await page.keyboard.down('ArrowRight')
  await page.waitForFunction(() => {
    const { hero, soldier } = (window as unknown as {
      firstContactPosition: { hero: number; soldier: number }
    }).firstContactPosition
    return soldier > hero && soldier - hero <= 95
  })
  await page.keyboard.up('ArrowRight')
  await page.keyboard.press('j')
  await expect(page.locator('.hud-right')).toContainText('Sword Soldier')
  await expect(page.locator('.hud-right [role=meter]')).toHaveAttribute('aria-valuenow','26')
  await shot(page,'04-prow-hit')
  await page.keyboard.press('p')
  await expect(page.getByRole('heading',{name:'Paused'})).toBeVisible()
  await shot(page,'05-pause')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('heading',{name:'Paused'})).toBeHidden()
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
  await expect(page.getByRole('heading',{name:'Paused'})).toBeVisible()
  await page.getByRole('button',{name:'Restart Run'}).click()
  await expect(page.locator('.hud-meta').first()).toContainText('COMBO 0')
  await expect(page.locator('.hud-right')).not.toContainText('Sword Soldier')
  expect(faults).toEqual([])
})

test('the actual walk atlas advances in both facings and stops on release', async ({page}) => {
  await page.addInitScript(() => {
    const samples: Array<{ frame: number; face: number }> = []
    Object.assign(window, { gaitSamples: samples })
    const original = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image: CanvasImageSource, ...args: number[]) {
      if (image instanceof HTMLImageElement && image.naturalWidth === 2512 && image.naturalHeight === 1760 && args.length === 8) {
        samples.push({ frame: Math.floor(args[0]! / 628) + Math.floor(args[1]! / 440) * 4, face: Math.sign(this.getTransform().a) })
      }
      Reflect.apply(original, this, [image, ...args])
    }
  })
  await page.goto('/')
  await page.getByRole('button',{name:/Enter the Fleet/}).click()
  await page.getByRole('button',{name:/Start Arcade/}).click()
  await expect(page.locator('#hud')).toHaveAttribute('data-phase','combat')
  for (const [key, face, name] of [['ArrowRight',1,'right'], ['ArrowLeft',-1,'left']] as const) {
    // Use the first active deck at the same location and pace for each capture.
    if (face < 0) {
      await page.keyboard.press('Escape')
      await page.getByRole('button',{name:'Restart Run'}).click()
      await expect(page.locator('#hud')).toHaveAttribute('data-phase','combat')
    }
    await page.evaluate(() => { (window as unknown as { gaitSamples: unknown[] }).gaitSamples.length = 0 })
    await page.keyboard.down(key)
    await expect.poll(async () => page.evaluate(f => {
      const samples = (window as unknown as {gaitSamples: Array<{frame:number;face:number}>}).gaitSamples
      return new Set(samples.filter(s => s.face === f).map(s => s.frame)).size
    }, face)).toBeGreaterThanOrEqual(4)
    await shot(page,`03-walk-${name}`)
    await page.keyboard.up(key)
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
    const sampleCount = () => page.evaluate(() => (window as unknown as { gaitSamples: unknown[] }).gaitSamples.length)
    const atStop = await sampleCount()
    expect(await sampleCount()).toBe(atStop)
  }
})

test('1024×768 Remix and mute persist on the static site', async({page,baseURL})=>{
  await page.setViewportSize({width:1024,height:768})
  const faults = observe(page,baseURL!)
  await page.goto('/')
  await expect(page.getByRole('heading',{name:/Red Cliffs Ablaze/i})).toBeVisible()
  await page.getByRole('button',{name:/Enter the Fleet/}).click()
  await page.getByRole('button',{name:'Start Remix'}).click()
  await expect(page.locator('.hud-mid')).toContainText(/REMIX · SEED \d+/)
  const bounds = await page.locator('.stage').boundingBox()
  expect(bounds!.width).toBeGreaterThan(970)
  expect(bounds!.x+bounds!.width).toBeLessThan(1024)
  await shot(page,'06-remix-small')
  await page.keyboard.press('m')
  await expect(page.getByRole('button',{name:/Sound off/})).toHaveAttribute('aria-pressed','true')
  await page.reload()
  await expect(page.getByRole('button',{name:/Sound off/})).toHaveAttribute('aria-pressed','true')
  expect(faults).toEqual([])
})
