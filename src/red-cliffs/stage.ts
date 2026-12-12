import Phaser from 'phaser'
import { chooseDeck, crossingPose, DECKS, HEIGHT, TRAVEL_OVERLAP, TRAVEL_SPAN, TRAVEL_TICKS, WIDTH } from './fleet'
import { DECK_PLATES, entrancePose, paintArcherShot, paintArrow, paintBossAction, paintBossSignal, paintBruteCrush, paintDeck, paintDeckFire, paintEnemy, paintEnemyWalk, paintGrapple, paintHeavy, paintHero, paintJump, paintProp, paintRise, paintSoldierRecoil, paintSpearThrust, paintSwordSweep, REALISM_FILES, shadow } from './realism'
import { FIRE, MAST, MOVES } from './run'
import type { Event, Run } from './run'
import { line, oval, path, random, TAU } from './scenery'

export type StagePort = {
  current: () => Run | undefined; update: (ms: number) => void; ready: () => void;
  loading: (loaded: number, total: number) => void; failed: (asset: string) => void;
}
type Particle = { x: number; y: number; d: number; s: number }
type FX = Event & { time: number }
const walkArt = { sword:'soldierWalk', spear:'spearWalk', archer:'archerWalk', brute:'bruteWalk', boss:'bossWalk' } as const
export function launch(parent: HTMLElement, port: StagePort) {
  class FleetScene extends Phaser.Scene {
    private texture!: Phaser.Textures.CanvasTexture
    private back = document.createElement('canvas')
    private approach = document.createElement('canvas')
    private seam = document.createElement('canvas')
    private deck = -1
    private approachDeck = -1
    private last?: Run
    private tick = -1
    private fx: FX[] = []
    private embers: Particle[]
    constructor() {
      super('fleet')
      const r = random(303)
      this.embers = Array.from({ length: 73 }, () => ({ x: r()*WIDTH, y: r()*HEIGHT, d: r(), s: r() }))
    }
    private readonly assets = [
      ...Object.entries(REALISM_FILES).map(([name, url]) => ({ key: `realism:${name}`, url, label: 'character or prop artwork' })),
      ...DECK_PLATES.map(({url}, i) => ({ key: `deck:${i}`, url, label: `${DECKS[i]!.name} artwork` })),
    ]
    preload() {
      const total = this.assets.length
      let loaded = 0
      port.loading(0,total)
      this.load.on(Phaser.Loader.Events.FILE_COMPLETE, () => port.loading(++loaded,total))
      this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
        port.failed(this.assets.find(asset => asset.key === file.key)?.label ?? 'fleet artwork')
      })
      for (const {key,url} of this.assets) this.load.image(key,url)
    }
    create() {
      const missing = this.assets.find(asset => !this.textures.exists(asset.key))
      if (missing) { port.failed(missing.label); return }
      for (const plate of [this.back, this.approach]) { plate.width=WIDTH*2; plate.height=HEIGHT*2 }
      this.seam.width=TRAVEL_OVERLAP*2; this.seam.height=HEIGHT*2
      this.texture = this.textures.createCanvas('fleet-art', WIDTH*2, HEIGHT*2)!
      this.add.image(0,0,this.texture.key).setOrigin(0)
      this.draw(0); port.ready()
    }
    override update(time: number, ms: number) {
      if (!this.texture) return
      port.update(ms); this.draw(time)
    }
    private photo(name: keyof typeof REALISM_FILES) {
      return this.textures.get(`realism:${name}`).getSourceImage() as CanvasImageSource
    }
    private paintPlate(target: HTMLCanvasElement, deck: number) {
      const plate = DECK_PLATES[deck]
      if (!plate) throw new RangeError(`Unknown deck plate: ${deck}`)
      const ctx = target.getContext('2d')!
      ctx.setTransform(2,0,0,2,0,0)
      paintDeck(ctx,this.textures.get(`deck:${deck}`).getSourceImage() as CanvasImageSource,plate)
    }
    private joinPlates(deck: number) {
      this.paintPlate(this.approach,deck)
      const ctx = this.seam.getContext('2d')!
      const w = this.seam.width, h = this.seam.height
      ctx.clearRect(0,0,w,h)
      ctx.drawImage(this.approach,0,0,w,h,0,0,w,h)
      const mask = ctx.createLinearGradient(0,0,w,0)
      mask.addColorStop(0,'#0000'); mask.addColorStop(1,'#000')
      ctx.globalCompositeOperation = 'destination-in'
      ctx.fillStyle = mask; ctx.fillRect(0,0,w,h)
      ctx.globalCompositeOperation = 'source-over'
      this.approachDeck = deck
    }
    private drawCrossing(c: CanvasRenderingContext2D, run: Run, travel: NonNullable<Run['travel']>, age: number) {
      const next = run.deckIndex + 1
      if (this.approachDeck !== next) this.joinPlates(next)
      const {pan,x,y,motion} = crossingPose(travel)
      const t = travel.ticks / TRAVEL_TICKS
      c.drawImage(this.back,-pan,0,WIDTH,HEIGHT)
      // The new deck scrolls in behind a feathered join instead of replacing
      // the arena at the trigger. Ease out the join before locking the camera.
      c.drawImage(this.approach,TRAVEL_OVERLAP*2,0,(WIDTH-TRAVEL_OVERLAP)*2,HEIGHT*2,
        WIDTH-pan,0,WIDTH-TRAVEL_OVERLAP,HEIGHT)
      c.globalAlpha = Math.min(1,pan / 55)
      c.drawImage(this.seam,TRAVEL_SPAN-pan,0,TRAVEL_OVERLAP,HEIGHT)
      c.globalAlpha = Math.max(0,(t-.82)/.18)
      c.drawImage(this.approach,0,0,TRAVEL_OVERLAP*2,HEIGHT*2,TRAVEL_SPAN-pan,0,TRAVEL_OVERLAP,HEIGHT)
      c.globalAlpha = 1
      this.drawEmbers(c,age,pan)
      const incoming = chooseDeck(next,run.mode,run.seed)
      const hero = {...run.hero,x,y,motion,moving:true,face:1,dash:0,stun:0}
      const items = [
        ...run.props.filter(p=>!p.gone).map(p=>({y:p.y,paint:()=>paintProp(c,this.photo('props'),p.kind,p.x-pan,p.y,age)})),
        ...incoming.props.map(([kind,px,py])=>({y:py,paint:()=>paintProp(c,this.photo('props'),kind,px+TRAVEL_SPAN-pan,py,age)})),
        {y,paint:()=>paintHero(c,this.photo('atlas'),this.photo('walk'),this.photo('opening'),hero)},
      ].sort((a,b)=>a.y-b.y)
      shadow(c,hero)
      for (const item of items) item.paint()
    }
    private drawMast(c: CanvasRenderingContext2D, y: number, angle: number) {
      c.save(); c.translate(MAST.x,y); c.rotate(angle)
      c.drawImage(this.photo('mast'),-MAST.w/2,-19,MAST.w,38)
      c.restore()
    }
    private drawEmbers(c: CanvasRenderingContext2D, age: number, pan = 0) {
      for (const e of this.embers) {
        const x = ((e.x + age*(.23+e.d*.27) + 12*Math.sin(age*.017+e.x) - pan*(.12+e.d*.23)) % WIDTH + WIDTH) % WIDTH
        const y = (e.y - age*(.28+e.d*.5) % 510+540) % 540
        if (y > 461) continue
        c.globalAlpha = (Math.sin(age*.04+e.x)+1)*.27+.13
        oval(c,e.d>.7?'#ffe4a2':'#ff9c59',x,y,.65+e.s*1.55,.45+e.s*.77)
      }
      c.globalAlpha=1
    }
    draw(time: number) {
      const run = port.current()
      if (run !== this.last) { this.last = run; this.fx = []; this.tick = -1 }
      const deck = run?.deckIndex ?? 0
      const c = this.texture.context
      if (this.deck !== deck) {
        this.deck = deck
        this.paintPlate(this.back,deck)
        this.fx = []
      }
      if (run && run.tick !== this.tick) {
        this.tick = run.tick
        for (const e of run.events) this.fx.push({ ...e, time: run.tick })
      }
      const age = run?.tick ?? time/17
      this.fx = this.fx.filter(e => age-e.time < (e.text ? 105 : 19))
      const shake = this.fx.some(e => (e.kind==='heavy'||e.kind==='hazard') && age-e.time<7)
      c.setTransform(2,0,0,2,0,0)
      if (run?.travel) {
        this.drawCrossing(c,run,run.travel,age)
        this.texture.refresh()
        return
      }
      c.drawImage(this.back,0,0,WIDTH,HEIGHT)
      if (shake) c.translate(Math.sin(age*3)*1.7,Math.sin(age*4)*.9)
      this.drawEmbers(c,age)
      if (!run) {
        // Use the same registered guard frame on the title and on the deck.
        c.save(); c.translate(-518,-324); c.scale(2.32,2.32)
        const titleFigure = newWindowHero(); shadow(c,titleFigure); paintHero(c,this.photo('atlas'),this.photo('walk'),this.photo('opening'),titleFigure)
        c.restore(); this.texture.refresh(); return
      }
      if (deck===3) {
        FIRE.forEach(({x,y},i) => paintDeckFire(c,this.photo('deckFire'),x,y,run.age,2*i))
        if (run.age >= MAST.warn && run.age < MAST.fall) {
          const p = (run.age - MAST.warn) / (MAST.fall - MAST.warn)
          const left = MAST.x - MAST.w / 2, top = MAST.y - MAST.lane
          c.fillStyle = '#241517d9'; c.fillRect(left,top,MAST.w,MAST.lane*2)
          oval(c,`rgba(3,4,8,${.22+.69*p})`,left+MAST.w*(.32+.18*p),MAST.y,30+62*p,7+10*p)
          c.strokeStyle = '#ffb270'; c.lineWidth = 1.75; c.strokeRect(left,top,MAST.w,MAST.lane*2)
          line(c,'#ffd39a',2,left,top+MAST.lane*2,left+MAST.w*p,top+MAST.lane*2)
        } else if (run.age >= MAST.fall) oval(c,'#120c1199',MAST.x,MAST.y,MAST.w/2,13)
      }
      for (const f of run.enemies) {
        if (f.entry || !f.action) continue
        const a=f.action, move=MOVES[a.name]
        if (a.t>=move.start) continue
        const y=a.lane, broad=a.name==='volley', ranged=!!move.ranged || a.name==='charge' || a.name==='double'
        const x = a.name==='leap'?a.x:f.x
        const color = a.second || a.name === 'guard' ? '#ffce7c' : a.name === 'volley' ? '#ffd0ad' : '#ff8868'
        const end = x + f.face * (ranged ? WIDTH : move.reach)
        c.globalAlpha=.4+.3*Math.sin(a.t*.14)
        if(broad) {
          c.fillStyle='#f6565048'; c.fillRect(43,y-move.lane,874,move.lane*2)
          line(c,color,1.7,43,y-move.lane,917,y-move.lane); line(c,color,1.7,43,y+move.lane,917,y+move.lane)
        } else if (a.name==='leap'||a.name==='guard') {
          oval(c,'#ee5b4b55',x,y,move.reach,move.lane)
          c.strokeStyle=color;c.lineWidth=2;c.stroke()
        } else {
          c.fillStyle='#f6565033'; c.fillRect(Math.min(x,end),y-move.lane,Math.abs(end-x),move.lane*2)
          line(c,color,a.name==='shot'?1.6:2,x,y,end,y)
        }
        c.globalAlpha=1
        const tell = a.name==='double'&&a.second?'SECOND PASS':a.name==='shot'?'AIM':a.name==='guard'?'GUARD BURST':a.name==='volley'?'ARROW VOLLEY':a.name==='leap'?'LEAPING CLEAVE':a.name==='sabre'?'SABRE':a.name==='backhand'?'BACKHAND':'!'
        label(c,tell,Math.max(76,Math.min(WIDTH-76,f.x)),f.y-f.z-166,color,12)
      }
      const actors = [run.hero,...run.enemies].filter(f=>f.dead<94).sort((a,b)=>a.y-b.y || a.id-b.id)
      const launch = run.hero.action?.release
      const launched = launch && run.enemies.find(f=>f.id===launch.victimId)
      const arriving = new Map(actors.filter(f=>f.entry>0).map(f=>[f,entrancePose(f)]))
      for (const f of actors) {
        if (!f.entry) shadow(c,f)
        else {
          const entry = arriving.get(f)
          if (!entry) continue
          c.save(); c.globalAlpha *= entry.opacity; shadow(c,entry.figure); c.restore()
        }
      }
      const items = [...actors.map(f=>({ y:f.y, paint:()=>{
        if (f.entry) {
          const entry = arriving.get(f)
          if (!entry || f.role === 'hero') return
          c.save(); c.globalAlpha *= entry.opacity
          paintEnemyWalk(c,this.photo(walkArt[f.role]),entry.figure)
          c.restore(); return
        }
        if (f.role === 'hero') {
          if (!paintGrapple(c,this.photo('reach'),f,run.grip,launched) && !paintHeavy(c,this.photo('heavy'),f) && !paintRise(c,this.photo('rise'),f) && !paintJump(c,this.photo('jump'),f)) {
            paintHero(c,this.photo('atlas'),this.photo('walk'),this.photo('opening'),f)
          }
          return
        }
        const held = run.grip === f
        if (f.role === 'sword' && !held && (paintSoldierRecoil(c,this.photo('soldierRecoil'),f) || paintSwordSweep(c,this.photo('swordSweep'),f) || paintEnemyWalk(c,this.photo('soldierWalk'),f))) return
        if (f.role === 'spear' && !held && (paintSpearThrust(c,this.photo('thrust'),f) || paintEnemyWalk(c,this.photo('spearWalk'),f))) return
        if (f.role === 'archer' && !held && (paintArcherShot(c,this.photo('shot'),f) || paintEnemyWalk(c,this.photo('archerWalk'),f))) return
        if (f.role === 'brute' && (paintBruteCrush(c,this.photo('crush'),f) || paintEnemyWalk(c,this.photo('bruteWalk'),f))) return
        if (f.role === 'boss' && (paintBossAction(c,this.photo('charge'),f) || paintBossSignal(c,this.photo('signalPose'),this.photo('signalFlag'),f,run.age) || paintEnemyWalk(c,this.photo('bossWalk'),f))) return
        paintEnemy(c,this.photo(f.role),f,f.role,held ? run.hero : undefined)
      } })),
        ...run.props.filter(p=>!p.gone).map(p=>({y:p.y,paint:()=>paintProp(c,this.photo('props'),p.kind,p.x,p.y,age)}))].sort((a,b)=>a.y-b.y)
      if (deck === 3 && run.age >= MAST.fall) {
        const p = Math.min(1, (run.age - MAST.fall) / (MAST.end - MAST.fall))
        const bounce = Math.abs(Math.sin(p * TAU)) * (1 - p)
        items.push({y:MAST.y,paint:()=>this.drawMast(c,MAST.y-8-8*bounce,.1+.08*bounce)})
        items.sort((a,b)=>a.y-b.y)
      }
      for(const item of items) item.paint()
      if (deck === 3 && run.age >= MAST.fall - 22 && run.age < MAST.fall) {
        // Draw the falling timber over the actors before it reaches the deck.
        const p = (run.age - (MAST.fall - 22)) / 22
        c.save()
        c.globalAlpha = Math.min(1, p * 5)
        this.drawMast(c, MAST.y - 8 - 320 * (1 - p * p), .1 - .73 * (1 - p))
        c.restore()
      }
      for (const arrow of run.arrows) paintArrow(c,this.photo('arrow'),arrow)
      if(run.grip) label(c,'J PUMMEL   /   → + J THROW',run.hero.x,run.hero.y+25,'#ffe7b6',12)
      for(const e of this.fx) {
        const t=age-e.time
        if(t<16 && (e.kind==='heavy'||e.kind==='hit'||e.kind==='hazard')) {
          const y=e.y-(e.kind==='hazard'?18:72), radius=(e.kind==='hit'?17:35)+t*2
          c.globalAlpha = (1-t/16)*.88
          for(let i=0;i<10;i++) {
            const angle=(i/10)*TAU+.13
            line(c,i%2?'#ffd985':'#fff2c4',i%2?2:1,e.x+Math.cos(angle)*radius*.29,y+Math.sin(angle)*radius*.24,e.x+Math.cos(angle)*radius,y+Math.sin(angle)*radius*.72)
          }
          c.globalAlpha=1
        }
        if(e.text) label(c,e.text,Math.min(836,Math.max(123,e.x)),e.y-168-Math.min(t,30)*.56,e.kind==='heal'?'#a4e8b0':'#ffda91',14)
      }
      if(run.go) {
        const x=874+Math.sin(age*.13)*9
        path(c,'#fdd891',`M${x} 347 l22 0 v-7 l19 15 -19 15 v-7 h-22Z`,'#2a211e',2)
        label(c,'GO',x+18,331,'#ffdc8f',21)
      }
      if(run.intro>0) {
        c.fillStyle='#131b22eb'; c.fillRect(220,159,520,91)
        line(c,'#a16d486d',1,220,159,740,159); line(c,'#a16d486d',1,220,250,740,250)
        label(c,`${run.deck.name.toUpperCase()}  ·  ${run.deck.chinese}`,480,195,'#ffd39a',28)
        label(c,run.deck.cue,480,225,'#f0e0be',14)
      }
      this.texture.refresh()
    }
  }
  return new Phaser.Game({ type: Phaser.CANVAS, width:WIDTH*2,height:HEIGHT*2,parent,backgroundColor:'#151c24', scene:FleetScene,
    // Clock already bounds catch-up. Use raw elapsed time so a slower renderer
    // does not silently slow fixed-tick combat via Phaser's delta smoothing.
    fps:{ target:60, smoothStep:false }, banner:false, audio:{ noAudio:true }, render:{ antialias:true, transparent:false } })
}

function newWindowHero() {
  return { id:0, role:'hero' as const, x:535,y:357,z:0,vz:0,vx:0,face:-1,hp:1,maxHp:1,down:0,inv:0,stun:0,entry:0,dead:0,cd:0,moving:false,motion:0,dash:0 }
}
function label(c: CanvasRenderingContext2D, text: string,x:number,y:number,color:string,size:number) {
  c.font=`700 ${size}px system-ui, "Cliffs CJK", sans-serif`; c.textAlign='center'; c.lineJoin='round'
  c.lineWidth=3; c.strokeStyle='#111822'; c.strokeText(text,x,y); c.fillStyle=color; c.fillText(text,x,y)
}
