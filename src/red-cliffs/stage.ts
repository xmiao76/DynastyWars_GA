import Phaser from 'phaser'
import { chooseDeck, crossingPose, HEIGHT, TRAVEL_OVERLAP, TRAVEL_SPAN, TRAVEL_TICKS, WIDTH } from './fleet'
import { DECK_PLATES, paintDeck, paintEnemy, paintGrapple, paintHero, paintJump, paintSwordSweep, REALISM_FILES, shadow } from './realism'
import { FIRE, MAST, MOVES } from './run'
import type { Event, Run } from './run'
import { flame, gradient, line, oval, path, random, TAU } from './scenery'

export type StagePort = { current: () => Run | undefined; update: (ms: number) => void; ready: () => void }
type Particle = { x: number; y: number; d: number; s: number }
type FX = Event & { time: number }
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
    preload() {
      for (const [name, url] of Object.entries(REALISM_FILES)) this.load.image(`realism:${name}`, url)
      DECK_PLATES.forEach(({url}, index) => this.load.image(`deck:${index}`, url))
    }
    create() {
      if (Object.keys(REALISM_FILES).some(name => !this.textures.exists(`realism:${name}`)) ||
          DECK_PLATES.some((_, index) => !this.textures.exists(`deck:${index}`))) return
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
        ...run.props.filter(p=>!p.gone).map(p=>({y:p.y,paint:()=>prop(c,p.kind,p.x-pan,p.y,age)})),
        ...incoming.props.map(([kind,px,py])=>({y:py,paint:()=>prop(c,kind,px+TRAVEL_SPAN-pan,py,age)})),
        {y,paint:()=>paintHero(c,this.photo('atlas'),this.photo('walk'),hero)},
      ].sort((a,b)=>a.y-b.y)
      shadow(c,hero)
      for (const item of items) item.paint()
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
        const titleFigure = newWindowHero(); shadow(c,titleFigure); paintHero(c,this.photo('atlas'),this.photo('walk'),titleFigure)
        c.restore(); this.texture.refresh(); return
      }
      if (deck===3) {
        for (const tile of FIRE) {
          oval(c,'#752d1d99',tile.x,tile.y,42,14)
          for (let i=0;i<7;i++) flame(c,tile.x-32+i*11,tile.y,16+8*Math.sin(i*2+age*.078),'#fda141',i+age*.065)
        }
        if(run.age>=MAST.warn && run.age<MAST.fall) {
          const progress=(run.age-MAST.warn)/(MAST.fall-MAST.warn)
          c.fillStyle='#2a151bd9'; c.fillRect(MAST.x-MAST.w/2,MAST.y-MAST.lane,MAST.w,MAST.lane*2)
          c.fillStyle='#ab372e94'; c.fillRect(MAST.x-MAST.w/2,MAST.y-MAST.lane,MAST.w*progress,MAST.lane*2)
          c.strokeStyle='#ffb270'; c.lineWidth=1.75;c.strokeRect(MAST.x-MAST.w/2,MAST.y-MAST.lane,MAST.w,MAST.lane*2)
        } else if (run.age>=MAST.fall) line(c,'#27212a',9,MAST.x-94,MAST.y-11,MAST.x+91,MAST.y+6)
      }
      for (const f of run.enemies) {
        if (f.entry || !f.action) continue
        const a=f.action, move=MOVES[a.name]
        if (a.t>=move.start) continue
        const y=a.lane, broad=a.name==='volley', ranged=!!move.ranged || a.name==='charge' || a.name==='double'
        const x = a.name==='leap'?a.x:f.x
        const color = a.second ? '#ffce7c' : '#ff8868'
        const end = x + f.face * (ranged ? WIDTH : move.reach)
        c.globalAlpha=.4+.3*Math.sin(a.t*.14)
        if(broad) {
          c.fillStyle='#f6565048'; c.fillRect(43,y-move.lane,874,move.lane*2)
          line(c,color,1.7,43,y-move.lane,917,y-move.lane); line(c,color,1.7,43,y+move.lane,917,y+move.lane)
        } else if (a.name==='leap'||a.name==='guard') {
          oval(c,'#ee5b4b55',x,y,76,move.lane)
          c.strokeStyle=color;c.lineWidth=2;c.stroke()
        } else {
          c.fillStyle='#f6565033'; c.fillRect(Math.min(x,end),y-move.lane,Math.abs(end-x),move.lane*2)
          line(c,color,a.name==='shot'?1.6:2,x,y,end,y)
        }
        c.globalAlpha=1
        label(c,a.name==='double'&&a.second?'SECOND PASS':a.name==='shot'?'AIM':a.name==='guard'?'GUARD':a.name==='volley'?'VOLLEY':a.name==='leap'?'CLEAVE':'!',f.x,f.y-157,color,12)
      }
      const actors = [run.hero,...run.enemies].filter(f=>!f.entry&&f.dead<94).sort((a,b)=>a.y-b.y || a.id-b.id)
      for (const f of actors) shadow(c,f)
      const items = [...actors.map(f=>({ y:f.y, paint:()=>{
        if (f.role === 'hero') {
          if (!paintGrapple(c,this.photo('reach'),f,run.grip) && !paintJump(c,this.photo('jump'),f)) {
            paintHero(c,this.photo('atlas'),this.photo('walk'),f)
          }
          return
        }
        const held = run.grip === f
        if (f.role === 'sword' && !held && paintSwordSweep(c,this.photo('swordSweep'),f)) return
        paintEnemy(c,this.photo(f.role),f,f.role,held)
      } })),
        ...run.props.filter(p=>!p.gone).map(p=>({y:p.y,paint:()=>prop(c,p.kind,p.x,p.y,age)}))].sort((a,b)=>a.y-b.y)
      for(const item of items) item.paint()
      for (const arrow of run.arrows) {
        line(c,'#cf7953aa',2,arrow.x-arrow.dir*28,arrow.y-51,arrow.x,arrow.y-51)
        line(c,'#ffe7b1',1.4,arrow.x-arrow.dir*16,arrow.y-51,arrow.x+arrow.dir*7,arrow.y-51)
      }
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
    fps:{ target:60 }, banner:false, audio:{ noAudio:true }, render:{ antialias:true, transparent:false } })
}

function newWindowHero() {
  return { id:0, role:'hero' as const, x:535,y:357,z:0,vz:0,vx:0,face:-1,hp:1,maxHp:1,down:0,inv:0,stun:0,entry:0,dead:0,cd:0,moving:false,motion:0,dash:0 }
}
function label(c: CanvasRenderingContext2D, text: string,x:number,y:number,color:string,size:number) {
  c.font=`700 ${size}px system-ui, "Cliffs CJK", sans-serif`; c.textAlign='center'; c.lineJoin='round'
  c.lineWidth=3; c.strokeStyle='#111822'; c.strokeText(text,x,y); c.fillStyle=color; c.fillText(text,x,y)
}
function prop(c: CanvasRenderingContext2D, kind: string,x:number,y:number,age:number) {
  c.save(); c.translate(x,y)
  oval(c,'#11171b99',0,0,kind==='crate'?27:20,6)
  if (kind==='crate') {
    path(c,gradient(c,-20,-43,19,-5,['#916844','#553526','#9f7046','#473026']),'M-23 -39 L-10 -48 H17 L25 -40 V-5 L14 0 H-23Z','#1b2227',1.5)
    line(c,'#ce9d6666',2,-20,-35,18,-35,18,-6,-20,-6,-20,-35); line(c,'#bc8957',4,-18,-10,17,-34)
    for(let i=0;i<5;i++)line(c,'#2c2426aa',1,-19,-32+i*6,17,-32+i*6)
  } else if(kind==='barrel') {
    path(c,gradient(c,-19,0,20,0,['#2f2226','#9b5f3a','#ad7348','#412a29']),'M-15 -42 Q0 -50 15 -42 Q23 -30 21 -16 Q19 -2 12 -1 H-13 Q-25 -9 -21 -29Z','#151b22',1.8)
    oval(c,'#492d2b',0,-42,14,4)
    for(let i=0;i<3;i++)line(c,'#28262e',3,-18,-35+i*13,-9,-32+i*13,10,-32+i*13,19,-36+i*13)
    path(c,'#e7a265','M-7 -20 L0 -27 L8 -20 L1 -12Z','#552d2c'); line(c,'#87352a',1,0,-23,1,-17)
  } else {
    oval(c,'#e2b07545',0,-2,22+Math.sin(age*.07)*2,6)
    oval(c,'#c99c68',0,-4,18,4.8); oval(c,'#51433d',0,-5,15,3.8)
    if(kind==='bun') {
      path(c,gradient(c,-10,-20,9,-5,['#fff1cf','#eec79a','#a76845']),'M-12 -7 Q-12 -14 -4 -17 L0 -20 Q5 -16 10 -15 Q16 -11 12 -6 Q2 -1 -12 -7Z','#714d3f')
      line(c,'#fff2cb',1,-7,-14,-3,-11,-1,-16,4,-12,7,-15)
    } else {
      path(c,gradient(c,-12,-20,11,-5,['#efb05f','#aa612c','#753d2b']),'M-13 -7 Q-17 -16 -5 -21 Q7 -24 11 -15 L13 -9 Q7 -4 -13 -7Z','#583327')
      line(c,'#ffe5b5',3,11,-13,17,-19,20,-18)
    }
  }
  c.restore()
}
