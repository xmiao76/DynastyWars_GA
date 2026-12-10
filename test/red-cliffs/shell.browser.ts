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
  const assets = new Set<string>()
  page.on('response', response => {
    // Phaser fetches image bytes through XHR before decoding a generated blob URL.
    if (response.ok() && response.headers()['content-type']?.startsWith('image/webp')) assets.add(new URL(response.url()).pathname)
  })
  await page.goto(info.project.name==='production'?'/?verify=1':'/')
  await expect(page.getByRole('heading', {name:/Red Cliffs Ablaze/i})).toBeVisible()
  if (info.project.name==='production') expect(await page.evaluate(()=>('__redCliffsVerify' in window))).toBe(false)
  await page.locator('canvas').waitFor()
  for (const name of ['guan-yu-jab', 'soldier', 'prow']) {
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
  await page.waitForTimeout(280)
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
