import { expect, test } from '@playwright/test'

const baseline = process.env.RED_CLIFFS_CAPTURE_BASELINE === '1'
const lastDeck = /\/command-deck(?:-[\w-]+)?\.webp(?:\?.*)?$/

test('shows partial fleet loading and enters the title only after the last deck loads', async ({page}, info) => {
  let resume!: () => void
  const release = new Promise<void>(resolve => { resume = resolve })
  await page.route(lastDeck, async route => {
    // In development Vite also fetches the URL module as a script.
    if (route.request().resourceType() !== 'xhr') { await route.continue(); return }
    await release
    await route.continue()
  })
  try {
    await page.goto('/', {waitUntil:'domcontentloaded'})
    await expect(page.getByRole('heading', {name:/Loading Red Cliffs/})).toBeVisible()
    if (!baseline) {
      const progress = page.getByRole('progressbar', {name:'Fleet artwork'})
      await expect.poll(() => progress.evaluate((bar: HTMLProgressElement) => bar.value / bar.max)).toBeGreaterThan(.5)
      expect(await progress.evaluate((bar: HTMLProgressElement) => bar.value < bar.max)).toBe(true)
      await expect(page.locator('#fleet-load-count')).toHaveText(/\d+ \/ \d+ images loaded/)
    }
    await page.locator('.stage').screenshot({path:info.outputPath('loading.png')})
  } finally { resume() }
  await expect(page.getByRole('button', {name:/Enter the Fleet/})).toBeVisible()
})

test('explains a missing deck and reloads into a playable title', async ({page}, info) => {
  test.setTimeout(40_000)
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  const unavailable = async (route: import('@playwright/test').Route) => {
    if (route.request().resourceType() !== 'xhr') { await route.continue(); return }
    await route.fulfill({status:404,body:'not found'})
  }
  await page.route(lastDeck, unavailable)
  await page.goto('/')
  const error = page.getByRole('heading', {name:'The fleet could not load'})
  await expect(error).toBeVisible({timeout:baseline ? 16000 : 6000})
  if (!baseline) await expect(page.locator('#panel')).toContainText('Command Deck artwork')
  await page.locator('.stage').screenshot({path:info.outputPath('failed-deck.png')})
  await page.unroute(lastDeck, unavailable)
  await page.getByRole('button', {name:'Reload'}).click()
  await expect(page.getByRole('button', {name:/Enter the Fleet/})).toBeVisible()
  expect(errors).toEqual([])
})

test('starts Web Audio after interaction and stops scheduling notes while muted', async ({page}) => {
  await page.addInitScript(() => {
    const audio = {contexts:0, notes:0, state:''}
    Object.assign(window,{fleetAudio:audio})
    const Base = window.AudioContext
    window.AudioContext = class extends Base {
      constructor(options?: AudioContextOptions) {
        super(options)
        audio.contexts++
        audio.state = this.state
        this.addEventListener('statechange', () => { audio.state = this.state })
      }
      override createOscillator() {
        audio.notes++
        return super.createOscillator()
      }
    }
  })
  const read = () => page.evaluate(() => (window as unknown as {fleetAudio:{contexts:number;notes:number;state:string}}).fleetAudio)
  await page.goto('/')
  const enter = page.getByRole('button', {name:/Enter the Fleet/})
  await expect(enter).toBeVisible()
  expect(await read()).toEqual({contexts:0,notes:0,state:''})
  await enter.click()
  await page.getByRole('button', {name:/Start Arcade/}).click()
  await expect.poll(async () => (await read()).state).toBe('running')
  await expect.poll(async () => (await read()).notes).toBeGreaterThan(1)
  await page.keyboard.press('m')
  const muted = await read()
  await expect(page.getByRole('button', {name:/Sound off/})).toHaveAttribute('aria-pressed','true')
  await page.waitForTimeout(680) // more than one stage music beat
  expect(await read()).toEqual(muted)
  await page.keyboard.press('m')
  await expect.poll(async () => (await read()).notes).toBeGreaterThan(muted.notes)
})
