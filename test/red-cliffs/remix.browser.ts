import { expect, test } from '@playwright/test'
import type { VerifyPort } from '../../src/red-cliffs/dev-bridge'
import { plan } from './planner'

test('a Remix clear records the seed, retries its layouts, and offers a different run', async ({page}, info) => {
  test.skip(info.project.name !== 'development', 'The accelerated input driver is not in the production build.')
  test.setTimeout(90_000)
  const faults: string[] = []
  page.on('pageerror', e => faults.push(e.message))
  await page.goto('/?verify=1')
  await page.waitForFunction(() => !!window.__redCliffsVerify)
  await page.evaluate(source => {
    const planner = Function(`return (${source})`)() as Parameters<VerifyPort['drive']>[0]
    const entries: Record<number, string[]> = {}
    Object.assign(window, {remixEntries: entries})
    const port = window.__redCliffsVerify!
    port.drive((run, moves) => {
      const layout = entries[run.seed] ??= []
      layout[run.deckIndex] ??= JSON.stringify({waves:run.deck.waves,props:run.deck.props})
      // The second seed only needs to reach the last variable deck.
      if (run.seed === 456 && run.deckIndex === 4) run.freeze = 2
      return planner(run, moves)
    }, 100)
    // Supply reproducible random draws to the real Start Remix / New Seed UI.
    // Other calls still use the browser's generator.
    const random: Crypto['getRandomValues'] = crypto.getRandomValues.bind(crypto)
    const seeds = [123, 456]
    crypto.getRandomValues = function<T extends ArrayBufferView>(values: T): T {
      if (values instanceof Uint32Array && values.length === 1 && seeds.length) {
        values[0] = seeds.shift()!
        return values
      }
      return random(values)
    }
  }, plan.toString())
  await page.getByRole('button', {name:/Enter the Fleet/}).click()
  await page.getByRole('button', {name:/Start Remix/}).click()
  const victory = page.getByRole('heading', {name:/Yu Jin defeated/})
  const entries = (seed:number) => page.evaluate(seed => (window as unknown as {remixEntries:Record<number,string[]>}).remixEntries[seed] ?? [], seed)
  await expect(victory).toBeVisible({timeout:25_000})
  const result = page.locator('#panel .card')
  await expect(result).toContainText('REMIX · SEED 123')
  await expect(result).toContainText('Continues 0')
  await expect(result).toContainText('✓ Line Breaker')
  await expect(result).toContainText('○ Deck Tactician')
  const initial = await entries(123)
  expect(initial).toHaveLength(6)
  const stats = await page.evaluate(() => {
    const run = window.__redCliffsVerify!.read()!, s = run.stats
    const records = JSON.parse(localStorage.getItem('red-cliffs-ablaze:v1')!)
    return {score:s.defeats+s.throws+s.barrels+s.punishes,records}
  })
  expect(stats.records.bests).toEqual({'remix:123':stats.score})
  expect(stats.records.medals).toMatchObject({line:true,deck:false})
  await expect(result).toContainText(`Personal best: ${stats.score.toLocaleString('en-US')}`)
  await page.locator('.stage').screenshot({path:info.outputPath('remix-123-results.png')})

  await page.evaluate(() => delete (window as unknown as {remixEntries:Record<number,string[]>}).remixEntries[123])
  await page.getByRole('button', {name:/Retry This Seed/}).click()
  await expect(victory).toBeVisible({timeout:25_000})
  expect(await entries(123)).toEqual(initial)
  await expect(result).toContainText(`Personal best: ${stats.score.toLocaleString('en-US')}`)

  await page.getByRole('button', {name:'New Seed'}).click()
  await expect(page.locator('.hud-mid')).toContainText('REMIX · SEED 456')
  await expect.poll(() => entries(456), {timeout:25_000}).toHaveLength(5)
  const next = await entries(456)
  expect(next[0]).toBe(initial[0])
  expect(next[3]).not.toBe(initial[3])
  expect(next[4]).not.toBe(initial[4])
  expect(faults).toEqual([])
})
