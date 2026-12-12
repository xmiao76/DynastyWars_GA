import { expect, test } from '@playwright/test'

test('the next Prow soldier walks in before becoming targetable', async ({page}, info) => {
  test.skip(info.project.name !== 'development', 'The isolated second-wave setup uses the development bridge.')
  const baseline = process.env.RED_CLIFFS_CAPTURE_BASELINE === '1'
  await page.addInitScript(() => {
    const entrances: Array<{entry:number;x:number;face:number;opacity:number}> = []
    Object.assign(window,{entrances})
    const draw = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image:CanvasImageSource,...args:number[]) {
      if (image instanceof HTMLImageElement && image.naturalWidth === 2100 && image.naturalHeight === 832 && args.length === 8) {
        const f = window.__redCliffsVerify?.read()?.enemies.find(f => f.x === 675 && f.entry > 0)
        const m = this.getTransform()
        if (f && m.e/2 > 675) entrances.push({entry:f.entry,x:m.e/2,face:Math.sign(m.a),opacity:this.globalAlpha})
      }
      Reflect.apply(draw,this,[image,...args])
    }
  })
  await page.goto('/?verify=1')
  await page.waitForFunction(()=>!!window.__redCliffsVerify)
  await page.getByRole('button',{name:/Enter the Fleet/}).click()
  await page.getByRole('button',{name:/Start Arcade/}).click()
  const id = await page.evaluate(() => {
    const port = window.__redCliffsVerify!, r = port.read()!
    r.intro = 0; r.props = []; r.enemies[0]!.hp = 0
    while (r.wave < 1) r.step()
    Object.assign(r.hero,{x:575,y:420,face:1})
    Object.assign(r.enemies.find(f=>f.x===620)!,{x:560,y:470,cd:200})
    const entrant = r.enemies.find(f=>f.x===675)!
    port.drive(run => { run.freeze=2; return {x:0,y:0} },1)
    return entrant.id
  })
  const drive = (target: number, strike = false) => page.evaluate(({id,target,strike}) => {
    const port = window.__redCliffsVerify!, run = port.read()!
    run.freeze = 0
    let pending = strike
    port.drive(r => {
      if (r.enemies.find(f=>f.id===id)?.entry === target) r.freeze = 2
      const input = pending ? {x:0,y:0,action:'strike' as const} : {x:0,y:0}
      pending = false
      return input
    },1)
  },{id,target,strike})
  const read = () => page.evaluate(id => {
    const run = window.__redCliffsVerify!.read()!, soldier = run.enemies.find(f=>f.id===id)!
    return {entry:soldier.entry,hp:soldier.hp,x:soldier.x,attacking:!!soldier.action,heroAttack:run.hero.action?.t}
  },id)
  await drive(12)
  await expect.poll(async ()=>(await read()).entry).toBe(12)
  expect(await read()).toMatchObject({hp:43,x:675,attacking:false})
  await page.locator('.stage').screenshot({path:info.outputPath('entrance-pending.png')})
  if (!baseline) {
    const stride = await page.evaluate(() => (window as unknown as {entrances:Array<{entry:number;x:number;face:number;opacity:number}>}).entrances.find(p=>p.entry===12))
    expect(stride).toMatchObject({x:expect.closeTo(694.8,2),face:-1})
    expect(stride!.opacity).toBeGreaterThan(.4)
    expect(stride!.opacity).toBeLessThan(.8)
  }
  await drive(10)
  await expect.poll(async ()=>(await read()).entry).toBe(10)
  await drive(3,true)
  await expect.poll(async ()=>(await read()).entry).toBe(3)
  expect(await read()).toMatchObject({hp:43,x:675,attacking:false,heroAttack:6})
  await drive(0)
  await expect.poll(async ()=>(await read()).entry).toBe(0)
  expect(await read()).toMatchObject({hp:26,attacking:false,heroAttack:9})
  await page.locator('.stage').screenshot({path:info.outputPath('entrance-active.png')})
})
