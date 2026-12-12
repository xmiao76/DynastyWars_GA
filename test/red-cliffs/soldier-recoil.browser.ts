import { expect, test } from '@playwright/test'

test('a landed jab plays the Sword Soldier recoil and returns to guard', async ({page}, info) => {
  test.skip(info.project.name !== 'development', 'The fixed recoil samples use the development bridge.')
  const baseline = process.env.RED_CLIFFS_CAPTURE_BASELINE === '1'
  await page.addInitScript(() => {
    const frames: Array<{stun:number;face:number;cell:string}> = []
    Object.assign(window,{recoilFrames:frames})
    const draw = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image:CanvasImageSource,...args:number[]) {
      if (image instanceof HTMLImageElement && image.naturalWidth === 978 && image.naturalHeight === 848 && args.length === 8) {
        const f = window.__redCliffsVerify?.read()?.enemies[0]
        if (f) frames.push({stun:f.stun,face:Math.sign(this.getTransform().a),cell:`${args[0]},${args[1]}`})
      }
      Reflect.apply(draw,this,[image,...args])
    }
  })
  for (const dir of [1,-1]) {
    await page.goto('/?verify=1')
    await page.waitForFunction(()=>!!window.__redCliffsVerify)
    await page.getByRole('button',{name:/Enter the Fleet/}).click()
    await page.getByRole('button',{name:/Start Arcade/}).click()
    for (const [pose,stun,hp] of [['contact',20,26],['recoil',14,26],['settling',5,26],['guard',0,26]] as const) {
      await page.evaluate(({first,dir,stun})=>{
        const port=window.__redCliffsVerify!, r=port.read()!
        if (first) {
          r.intro=0; r.props=[]
          Object.assign(r.hero,{x:480-dir*64,y:420,face:dir})
          Object.assign(r.enemies[0]!,{x:480,y:420,face:-dir,cd:180})
        }
        let strike=first
        r.freeze=0
        port.drive(run=>{
          if (run.enemies[0]!.stun===stun) run.freeze=2
          const input=strike ? {x:0,y:0,action:'strike' as const} : {x:0,y:0}
          strike=false
          return input
        },1)
      },{first:pose==='contact',dir,stun})
      await page.waitForFunction(expected=>window.__redCliffsVerify?.read()?.enemies[0]?.stun===expected,stun)
      expect(await page.evaluate(()=>{
        const f=window.__redCliffsVerify!.read()!.enemies[0]!
        return {hp:f.hp,down:f.down,attacking:!!f.action}
      })).toEqual({hp,down:0,attacking:false})
      await page.locator('.stage').screenshot({path:info.outputPath(`soldier-${pose}-${dir}.png`)})
    }
    if (!baseline) {
      const frames=await page.evaluate(()=>(window as unknown as {recoilFrames:Array<{stun:number;face:number;cell:string}>}).recoilFrames)
      const cells=[20,14,5].map(stun=>frames.find(f=>f.stun===stun)?.cell)
      expect(cells.every(cell=>cell!==undefined)).toBe(true)
      expect(new Set(cells).size).toBe(3)
      expect(frames.every(f=>f.stun>0&&f.face===-dir)).toBe(true)
    }
  }
})
