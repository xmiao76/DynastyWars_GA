import { describe, expect, it } from 'vitest'
import { Clock, Controls } from '../../src/red-cliffs/controls'
import { chooseDeck, crossingPose, DECKS, ENTRY_X, ENTRY_Y, TRAVEL_SPAN, TRAVEL_TICKS } from '../../src/red-cliffs/fleet'
import { newStats, Records, score } from '../../src/red-cliffs/records'
import { MOVES, Run } from '../../src/red-cliffs/run'

const idle = { x:0,y:0 }
function advance(r: Run, count: number) { for(let i=0;i<count;i++) r.step() }
function first(training = true) {
  const r = new Run('arcade',0,training); r.intro=0; r.hero.inv=0
  return {r,h:r.hero,f:r.enemies[0]!}
}
const strike = { ...idle, action:'strike' as const }

describe('input and fixed clock',()=>{
  it('resolves a J+K chord, in either order, before spending either key',()=>{
    for(const [first,second] of [['KeyJ','KeyK'],['KeyK','KeyJ']] as const) {
      const c=new Controls();c.down(first);expect(c.sample().action).toBeUndefined();c.down(second)
      expect(c.sample().action).toBe('cleave');expect(c.sample().action).toBeUndefined()
    }
  })
  it('does not repeat a held action and clears movement and tap history on blur',()=>{
    const c=new Controls();c.down('ArrowRight');c.up('ArrowRight');c.down('ArrowRight');expect(c.sample().dash).toBe(true)
    c.down('KeyJ');c.down('KeyJ'); for(let i=0;i<3;i++) expect(c.sample().action).toBeUndefined()
    expect(c.sample().action).toBe('strike');c.clear();expect(c.sample()).toEqual({...idle,dash:false})
    c.down('ArrowRight');expect(c.sample().dash).toBe(false)
  })
  it('produces equal steps and position at 30/60/144 Hz',()=>{
    const states=[30,60,144].map(hz=>{
      const r=first().r, clock=new Clock()
      for(let i=0;i<hz*2;i++) clock.advance(1000/hz,()=>r.step({x:r.tick<80?1:-1,y:0}))
      return [r.tick,r.hero.x,r.stats.ticks]
    });expect(states[0]).toEqual(states[1]);expect(states[1]).toEqual(states[2]);expect(states[0]?.[0]).toBe(120)
  })
})

describe('cast pacing', () => {
  it('moves the hero and every enemy role faster than the previous approach speed', () => {
    const {r,h} = first()
    const x = h.x
    r.step({x:1,y:0})
    expect(h.x-x).toBeCloseTo(3.65)
    const xAfterWalk = h.x
    r.step({x:1,y:0,dash:true})
    expect(h.x-xAfterWalk).toBeCloseTo(7.25)
    for (const [role, previous] of [['sword',1.48], ['spear',1.48], ['archer',1.48], ['brute',.99], ['boss',1.8]] as const) {
      const {r,h,f} = first(false)
      Object.assign(f, {role,x:h.x+420,y:h.y,cd:100})
      const xBefore = f.x
      r.step()
      expect(xBefore-f.x, role).toBeGreaterThan(previous)
      expect(f.motion).toBe(1)
    }
  })

  it('keeps a distinct tell and punish window for each signature attack', () => {
    for (const [name,minTell,maxTell,minRecovery] of [
      ['sword',23,27,18], ['thrust',33,42,24], ['shot',45,60,22], ['crush',43,53,42],
      ['sabre',26,33,4], ['backhand',17,19,40], ['charge',35,44,50], ['volley',48,62,45],
      ['leap',36,45,44], ['double',35,44,27], ['guard',20,23,45],
    ] as const) {
      expect(MOVES[name].start, name).toBeGreaterThanOrEqual(minTell)
      expect(MOVES[name].start, name).toBeLessThanOrEqual(maxTell)
      expect(MOVES[name].end, name).toBeGreaterThanOrEqual(minRecovery)
    }
  })

  it('lands the faster boss leap on the active tick, not during its tell', () => {
    const {r,h,f} = first(false)
    Object.assign(f, {role:'boss',x:h.x+135,y:h.y,action:{name:'leap',t:0,x:h.x,lane:h.y,hits:new Set<number>(),paid:false,second:false}})
    let peak = 0
    for (let i=0;i<MOVES.leap.start-1;i++) {
      r.step(); peak=Math.max(peak,f.z); expect(h.hp).toBe(h.maxHp)
    }
    expect(peak).toBeGreaterThan(80)
    expect(f.z).toBeGreaterThan(0)
    r.step()
    expect(f.z).toBe(0)
    expect(h.hp).toBe(h.maxHp-MOVES.leap.damage)
  })
})

describe('combat',()=>{
  it('hits at the authored contact tick once, freezes action time, and buffers the next confirmed strike',()=>{
    const {r,h,f}=first();f.x=h.x+71;f.hp=200
    r.step(strike);advance(r,MOVES.jab.start-1);expect(f.hp).toBe(200)
    r.step();expect(f.hp).toBe(183);expect(r.freeze).toBe(4);const pose=h.action?.t
    advance(r,4);expect(h.action?.t).toBe(pose)
    const remaining = MOVES.jab.active + MOVES.jab.end
    advance(r, remaining - 4);r.step(strike);advance(r,3)
    expect(h.action?.name).toBe('slash');expect(h.action?.t).toBe(0);expect(f.hp).toBe(183)
    advance(r,MOVES.slash.start-1);expect(f.hp).toBe(183)
    r.step();expect(f.hp).toBe(162)
  })
  it('respects other lanes, aerial height, and whiff recovery',()=>{
    const {r,h,f}=first();f.x=h.x+65;f.y+=35
    r.step(strike);advance(r,12);expect(f.hp).toBe(f.maxHp);expect(h.action?.name).toBe('jab')
    advance(r,27);f.y=h.y;f.z=80;f.vz=8;r.step(strike)
    const {start, active, end} = MOVES.jab
    advance(r,start+active+end-1);expect(f.hp).toBe(f.maxHp);expect(h.action?.name).toBe('jab')
    r.step();expect(h.action).toBeUndefined()
  })
  it('pays once for a group cleave, never drops below 1 HP and does not charge a miss',()=>{
    const {r,h,f}=first();h.hp=5;f.x=h.x+60; const other={...f,id:45,x:h.x-60};r.enemies.push(other)
    r.step({...idle,action:'cleave'});advance(r,30)
    expect([h.hp,f.hp,other.hp,r.combo]).toEqual([1,7,7,2])
    const miss=first();miss.r.step({...idle,action:'cleave'});advance(miss.r,65);expect(miss.h.hp).toBe(miss.h.maxHp)
  })
  it('releases a held soldier through two others without hitting either twice',()=>{
    const {r,h,f}=first(false);f.x=h.x+23; f.cd=90
    r.enemies.push({...f,id:88,x:h.x+100},{...f,id:89,x:h.x+172})
    r.step({x:1,y:0});expect(r.grip).toBe(f)
    r.step({...strike,x:1});advance(r,35)
    expect(r.stats.medals.line).toBe(true);expect(r.stats.throws).toBe(240);expect(r.enemies.slice(1).map(e=>e.hp)).toEqual([16,16])
  })
  it('brute resists grabs and downed heroes are not selected for new attacks',()=>{
    const {r,h,f}=first(false);Object.assign(f,{role:'brute',x:h.x+23,cd:17})
    r.step({x:1,y:0});expect(r.grip).toBeUndefined();expect(r.events.some(e=>e.kind==='resist')).toBe(true)
    h.down=30;f.cd=0;advance(r,20);expect(f.action).toBeUndefined()
  })
  it('uses a single barrel death event per target and rolls it back on continue',()=>{
    const {r,h,f}=first(false);f.x=h.x+99;f.cd=90
    const other={...f,id:88,x:h.x+127};r.enemies.push(other)
    r.props.push({id:99,kind:'barrel',x:h.x+96,y:h.y,gone:false})
    r.step(strike);advance(r,29);expect(r.stats.medals.deck).toBe(true);expect(r.stats.barrels).toBe(350);expect(r.stats.defeats).toBe(190)
    r.status='defeat';r.continue();expect(score(r.stats)).toBe(0);expect(r.stats.medals.deck).toBe(false);expect(r.enemies).toHaveLength(1);expect(r.continues).toBe(1)
  })
})

describe('route and records',()=>{
  it('times from first control to the winning hit, including subsequent introductions and continues', () => {
    const r = new Run()
    const openingIntro = r.intro
    advance(r, openingIntro)
    expect(r.stats.ticks).toBe(0)
    r.step()
    expect(r.stats.ticks).toBe(1)
    for (let deck = 1; deck < DECKS.length; deck++) {
      const before = r.stats.ticks
      r.go = true; r.hero.x = 904; r.step(); advance(r, TRAVEL_TICKS)
      expect(r.deckIndex).toBe(deck)
      const intro = r.intro
      expect(intro).toBeGreaterThan(0)
      advance(r, intro)
      expect(r.stats.ticks).toBe(before + 1 + TRAVEL_TICKS + intro)
    }
    const failedAttempt = r.stats.ticks
    r.status = 'defeat'; r.continue()
    expect(r.stats.ticks).toBe(failedAttempt)
    const continuedIntro = r.intro
    advance(r, continuedIntro)
    expect(r.stats.ticks).toBe(failedAttempt + continuedIntro)
    const boss = r.enemies[0]!
    Object.assign(boss, {hp:1,x:r.hero.x+70,y:r.hero.y,cd:300})
    r.step(strike); advance(r,MOVES.jab.start-1)
    expect(boss.hp).toBe(1)
    const beforeHit = r.stats.ticks
    r.step()
    expect(boss.hp).toBe(0)
    expect(r.status).toBe('playing')
    expect(r.stats.ticks).toBe(beforeHit + 1)
    advance(r,120)
    expect(r.status).toBe('victory')
    expect(r.stats.ticks).toBe(beforeHit + 1)
  })
  it('authors 40 opponents and two reproducible different Remix variants per mid-deck',()=>{
    expect(DECKS.flatMap(d=>d.waves).flat().length+2).toBe(40)
    for(let i=1;i<=4;i++) {
      expect(chooseDeck(i,'arcade',999)).toEqual(chooseDeck(i,'arcade',0))
      expect(chooseDeck(i,'remix',21)).toEqual(chooseDeck(i,'remix',21))
      expect(new Set(Array.from({length:64},(_,seed)=>JSON.stringify(chooseDeck(i,'remix',seed)))).size).toBe(2)
    }
  })
  it('locks combat during a continuous crossing and opens the next checkpoint exactly once', () => {
    const {r,h,f} = first(false)
    r.go = true; h.x = 897; h.y = 455; h.hp = 112; f.hp = 0
    r.stats.defeats = 95
    r.step()
    const travel = r.travel!
    expect(travel).toBeDefined()
    expect(crossingPose(travel)).toMatchObject({pan:0,x:897,y:455})
    const age = r.age
    const halfway = crossingPose({...travel,ticks:TRAVEL_TICKS/2})
    expect(halfway.pan).toBe(TRAVEL_SPAN/2)
    expect(halfway.x).toBeGreaterThan(ENTRY_X)
    expect(crossingPose({...travel,ticks:TRAVEL_TICKS})).toMatchObject({pan:TRAVEL_SPAN,x:ENTRY_X,y:ENTRY_Y})
    for (let tick=0; tick<TRAVEL_TICKS-1; tick++) r.step({...strike,x:-1})
    expect(r.deckIndex).toBe(0); expect(r.age).toBe(age); expect(h.action).toBeUndefined()
    r.step(strike)
    expect(r.deckIndex).toBe(1); expect(r.travel).toBeUndefined(); expect(r.intro).toBeGreaterThan(0)
    expect(r.hero).toMatchObject({x:ENTRY_X,y:ENTRY_Y,hp:112})
    expect(r.stats).toMatchObject({ticks:1+TRAVEL_TICKS,defeats:95})
    expect(r.enemies.map(f=>f.role)).toEqual(['spear','sword','spear'])
    r.intro=0; r.step(); expect(r.hero.action).toBeUndefined()
    r.stats.defeats+=95; r.status='defeat'; r.continue()
    expect(r.stats.defeats).toBe(95); expect(r.deckIndex).toBe(1); expect(r.travel).toBeUndefined()
  })
  it('latches both boss phases when one hit crosses both; resolves victory and clean-deck medal',()=>{
    const r=new Run(); for(let i=0;i<5;i++){r.intro=0;r.go=true;r.hero.x=905;r.step();advance(r,TRAVEL_TICKS)}
    r.intro=0;const boss=r.enemies[0]!;boss.hp=260;boss.maxHp=425;boss.cd=900;boss.x=r.hero.x+65
    const old=MOVES.jab.damage
    try { MOVES.jab.damage=147;r.step(strike);advance(r,10) } finally { MOVES.jab.damage=old }
    expect(r.phase).toBe(3);expect(r.reinforcement).toBe(true);expect(r.enemies).toHaveLength(3)
    boss.hp=1;advance(r,32);r.step(strike);advance(r,105)
    expect(r.status).toBe('victory');expect(r.stats.medals.nerve).toBe(true);expect(r.enemies).toHaveLength(3)
  })
  it('keeps separate bests, ignores continued Arcade scores, and tolerates corrupt storage',()=>{
    let content='{broken'; const store={getItem:()=>content,setItem:(_k:string,v:string)=>{content=v}}
    const r=new Records(store), stats=newStats();stats.defeats=950;stats.medals.nerve=true
    r.finish('arcade',0,stats,1);expect(r.best('arcade',0)).toBeUndefined()
    r.finish('remix',100,stats,0);expect(r.best('remix',99)).toBeUndefined();r.setMute(true)
    const saved=new Records(store);expect(saved.best('remix',100)).toBe(950);expect(saved.medals.nerve).toBe(true);expect(saved.muted).toBe(true)
    const disabled=new Records({getItem(){throw Error()},setItem(){throw Error()}});disabled.finish('arcade',0,stats,0);expect(disabled.best('arcade',1)).toBe(950)
  })
})
