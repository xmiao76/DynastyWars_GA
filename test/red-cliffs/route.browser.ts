import { expect, test } from '@playwright/test'
import type { VerifyPort } from '../../src/red-cliffs/dev-bridge'
import { plan } from './planner'

declare global { interface Window { __redCliffsVerify?: VerifyPort } }

test('input-driven Arcade clear, continue rollback, and retry from results', async({page},info)=>{
  test.skip(info.project.name!=='development','The accelerated input driver is explicitly not shipped.')
  test.setTimeout(70_000)
  const faults:string[]=[];page.on('pageerror',e=>faults.push(e.message))
  await page.goto('/?verify=1')
  await page.waitForFunction(()=>!!window.__redCliffsVerify)
  await page.evaluate(source=>{
    const planner=Function(`return (${source})`)() as Parameters<VerifyPort['drive']>[0]
    window.__redCliffsVerify!.drive(planner,100)
  },plan.toString())
  await page.getByRole('button',{name:/Enter the Fleet/}).click()
  await page.getByRole('button',{name:/Start Arcade/}).click()
  const lost=page.getByRole('heading',{name:'Guan Yu has fallen'})
  const won=page.getByRole('heading',{name:/Yu Jin defeated/})
  let continues=0
  while(continues<6) {
    await expect(lost.or(won)).toBeVisible({timeout:25000})
    if(await won.isVisible()) break
    const n=await page.evaluate(()=>{const r=window.__redCliffsVerify!.read()!;return {deck:r.deckIndex, score:r.stats.defeats+r.stats.throws+r.stats.barrels+r.stats.punishes}})
    if(continues===0) await page.locator('.stage').screenshot({path:info.outputPath('07-defeat.png')})
    // Freeze ticks across the button activation so this proves the immediate checkpoint state.
    const restored=await page.evaluate(()=>{
      document.querySelector<HTMLButtonElement>('.buttons button')!.click()
      const r=window.__redCliffsVerify!.read()!
      return {deck:r.deckIndex, hp:r.hero.hp, max:r.hero.maxHp, continues:r.continues, score:r.stats.defeats+r.stats.throws+r.stats.barrels+r.stats.punishes}
    })
    continues++
    expect(restored.deck).toBe(n.deck);expect(restored.hp).toBe(restored.max);expect(restored.continues).toBe(continues);expect(restored.score).toBeLessThanOrEqual(n.score)
  }
  await expect(won).toBeVisible()
  expect(continues).toBeGreaterThan(0)
  await expect(page.locator('.card')).toContainText('continued run not eligible')
  await expect(page.locator('.card')).toContainText('Deck Tactician')
  await page.locator('.stage').screenshot({path:info.outputPath('08-results.png')})
  const r=await page.evaluate(()=>{const run=window.__redCliffsVerify!.read()!;return {phase:run.phase,ticks:run.stats.ticks}})
  expect(r.phase).toBe(3);expect(r.ticks).toBeGreaterThan(6000)
  await page.evaluate(()=>window.__redCliffsVerify!.drive(()=>({x:0,y:0}),1))
  await page.getByRole('button',{name:/Retry Arcade/}).click()
  await expect(page.locator('.hud-mid')).toContainText('Prow')
  await expect(page.locator('.hud-left')).toContainText('HP 150 / 150')
  expect(faults).toEqual([])
})
