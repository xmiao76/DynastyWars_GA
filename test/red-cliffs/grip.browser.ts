import { expect, test } from '@playwright/test'
import { MOVES, PUMMEL_POSE_TICKS } from '../../src/red-cliffs/run'

test('the grip releases a moving Soldier on the same tick in both facings', async ({ page }, info) => {
  test.skip(info.project.name !== 'development', 'The encounter setup uses the development verification bridge.')
  const baseline = process.env.RED_CLIFFS_CAPTURE_BASELINE === '1'
  const launchTick = MOVES.heavy.start + MOVES.heavy.active
  await page.addInitScript(launchTick => {
    const reachPaints: number[] = []
    const guardPaints: number[] = []
    const victimAngles: Array<{face:number; tilt:number}> = []
    const gripPoints: Array<{actor:string; pose:string; tick:number; x:number; y:number}> = []
    Object.assign(window, { reachPaints, guardPaints, victimAngles, gripPoints })
    function point(c: CanvasRenderingContext2D, actor: string, x: number, y: number) {
      const r = window.__redCliffsVerify?.read()
      const release = r?.hero.action?.release
      const pose = r?.grip ? (r.hero.pummelPose ? 'pummel' : 'held') : release && r.hero.action?.t === launchTick ? 'released' : undefined
      if (!r || !pose) return
      const m = c.getTransform()
      gripPoints.push({actor,pose,tick:r.tick,x:(m.a*x+m.c*y+m.e)/2,y:(m.b*x+m.d*y+m.f)/2})
    }
    const original = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image: CanvasImageSource, ...args: number[]) {
      if (image instanceof HTMLImageElement && image.naturalWidth === 410 && image.naturalHeight === 408 && args.length === 4) {
        reachPaints.push(Math.sign(this.getTransform().a))
        point(this,'palm',args[0]! + args[2]! * 231 / 410,args[1]! + args[3]! * 104 / 408)
      }
      if (image instanceof HTMLImageElement && image.naturalWidth === 274 && image.naturalHeight === 410 && args.length === 4) {
        const m = this.getTransform()
        victimAngles.push({face: Math.sign(m.a), tilt: m.b / 2})
        point(this,'collar',args[0]! + args[2]! * 118 / 274,args[1]! + args[3]! * 92 / 410)
      }
      if (image instanceof HTMLImageElement && image.naturalWidth === 2512 && image.naturalHeight === 864 &&
          args.length === 8 && args[0] === 0 && args[1] === 0) {
        if (window.__redCliffsVerify?.read()?.hero.action?.release) guardPaints.push(Math.sign(this.getTransform().a))
      }
      Reflect.apply(original, this, [image, ...args])
    }
  }, launchTick)
  for (const face of [1, -1]) {
    await page.goto('/?verify=1')
    await page.waitForFunction(() => !!window.__redCliffsVerify)
    await page.getByRole('button', { name: /Enter the Fleet/ }).click()
    await page.getByRole('button', { name: /Start Arcade/ }).click()
    await expect(page.locator('#hud')).toHaveAttribute('data-phase', 'combat')
    await page.evaluate(dir => {
      const port = window.__redCliffsVerify!
      const run = port.read()!
      const soldier = run.enemies[0]!
      run.hero.x = 380
      soldier.x = run.hero.x + dir * 89
      soldier.y = run.hero.y
      soldier.cd = 600
      port.drive(r => {
        if (r.grip) r.freeze = 2
        return { x: r.grip ? 0 : dir, y: 0 }
      }, 1)
    }, face)
    await page.waitForFunction(() => !!window.__redCliffsVerify?.read()?.grip)
    await page.locator('.stage').screenshot({ path: info.outputPath(`held-${face}.png`) })
    const pummeled = await page.evaluate(() => {
      const port = window.__redCliffsVerify!, run = port.read()!
      const soldier = run.grip!
      const before = soldier.hp
      run.freeze = 0
      run.step({ x: 0, y: 0, action: 'strike' })
      port.drive(r => { r.freeze = 2; return { x: 0, y: 0 } })
      return { damage: before - soldier.hp, held: run.grip === soldier, heroPose: run.hero.pummelPose, victimPose: soldier.pummelPose }
    })
    expect(pummeled).toEqual({ damage: 13, held: true, heroPose: PUMMEL_POSE_TICKS, victimPose: PUMMEL_POSE_TICKS })
    await page.locator('.stage').screenshot({ path: info.outputPath(`pummel-${face}.png`) })
    const before = await page.evaluate(() => (window as unknown as {reachPaints: number[]}).reachPaints.length)
    const released = await page.evaluate(dir => {
      const port = window.__redCliffsVerify!, run = port.read()!
      const soldier = run.grip!
      run.freeze = 0
      run.step({ x: dir, y: 0, action: 'strike' })
      port.drive(r => { r.freeze = 2; return {x:0,y:0} }, 1)
      const release = run.hero.action?.release
      return { held: !!run.grip, direction: soldier.thrown?.dir, lift: soldier.z, velocity: soldier.vx,
        registered: !!release && release.victimId === soldier.id && release.x === soldier.x && release.y === soldier.y }
    }, face)
    expect(released).toMatchObject({ held: false, direction: face, lift: 18, velocity: face * 12 })
    if (!baseline) expect(released.registered).toBe(true)
    await page.locator('.stage').screenshot({ path: info.outputPath(`released-${face}.png`) })
    const joints = await page.evaluate(() => (window as unknown as {gripPoints: Array<{actor:string; pose:string; tick:number; x:number; y:number}>}).gripPoints)
    for (const pose of ['held', 'pummel', 'released']) {
      const palm = joints.find(p => p.pose === pose && p.actor === 'palm')
      const collar = joints.find(p => p.pose === pose && p.actor === 'collar' && p.tick === palm?.tick)
      expect(palm, pose).toBeDefined(); expect(collar, pose).toBeDefined()
      const distance = Math.hypot(palm!.x - collar!.x, palm!.y - collar!.y)
      if (!baseline) expect(distance, `${pose} / ${face}: palm to collar`).toBeLessThan(1)
    }
    await page.evaluate(() => {
      const port = window.__redCliffsVerify!, run = port.read()!, soldier = run.enemies[0]!
      run.freeze = 0
      port.drive(r => {
        if (!soldier.thrown && soldier.z === 0 && soldier.down) r.freeze = 2
        return {x:0,y:0}
      }, 1)
    })
    await page.waitForFunction(dir => (window as unknown as { victimAngles: Array<{face:number; tilt:number}> }).victimAngles.some(p => p.face === -dir && p.tilt > .94), face)
    const launchAngles = await page.evaluate(() => (window as unknown as { victimAngles: Array<{face:number; tilt:number}> }).victimAngles.slice())
    expect(launchAngles.some(p => p.face === -face && p.tilt > .4 && p.tilt < .85)).toBe(true)
    const draws = await page.evaluate(() => (window as unknown as { reachPaints: number[] }).reachPaints)
    expect(before).toBeGreaterThan(0)
    expect(draws.slice(before)).toContain(face)
    expect(draws.every(direction => direction === face)).toBe(true)
    // The paint observer records the release marker at draw time, so a slow
    // screenshot cannot consume the entire recovery window before we check it.
    await page.waitForFunction(dir => (window as unknown as { guardPaints: number[] }).guardPaints.includes(dir), face)
    await page.waitForFunction(() => {
      const soldier = window.__redCliffsVerify?.read()?.enemies[0]
      return soldier?.z === 0 && !soldier.thrown && soldier.down > 15
    })
    await page.locator('.stage').screenshot({ path: info.outputPath(`landed-${face}.png`) })
  }
})
