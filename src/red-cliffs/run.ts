import { chooseDeck, crossingPose, DECKS, ENTRY_X, ENTRY_Y, ROLE_NAME, TRAVEL_TICKS, WALK_SPEED } from './fleet'
import type { Deck, Entry, Mode, PropKind, Role } from './fleet'
import type { Input } from './controls'
import { newStats } from './records'
import type { Stats } from './records'

type AttackName = 'jab' | 'slash' | 'rise' | 'heavy' | 'dash' | 'chop' | 'airSlash' | 'cleave' | 'sword' | 'thrust' | 'shot' | 'crush' | 'sabre' | 'backhand' | 'charge' | 'volley' | 'leap' | 'double' | 'guard'
type AttackSpec = { start: number; active: number; end: number; reach: number; lane: number; damage: number; push: number; stop: number; armor?: boolean; ranged?: boolean }
const attack = (start: number, active: number, end: number, reach: number, lane: number, damage: number, push: number, stop = 4): AttackSpec => ({ start, active, end, reach, lane, damage, push, stop })
export const MOVES: Record<AttackName, AttackSpec> = {
  jab: attack(7,5,11,108,23,17,9), slash: attack(9,6,13,116,26,21,11),
  rise: attack(10,7,14,128,28,27,13,5), heavy: attack(12,8,21,137,30,36,39,7),
  dash: attack(7,8,20,137,27,31,41,6), chop: attack(8,10,16,106,24,32,29,6), airSlash: attack(7,11,16,127,27,27,23,5),
  cleave: attack(8,12,25,146,41,36,43,8), sword: attack(24,5,21,71,18,9,14),
  thrust: attack(36,7,27,144,13,12,18), shot: { ...attack(49,1,25,800,11,10,13), ranged: true },
  crush: { ...attack(46,10,46,106,28,20,37,7), armor: true },
  sabre: attack(29,7,4,104,25,13,10), backhand: attack(18,7,47,118,25,16,28,6),
  charge: attack(38,27,58,79,15,19,32,7), volley: { ...attack(53,1,50,960,15,17,20), ranged: true },
  leap: attack(40,8,50,99,31,20,32,7), double: attack(38,27,31,79,15,18,25,6), guard: attack(22,9,52,105,32,14,34,6),
}
const COMBO: AttackName[] = ['jab', 'slash', 'rise', 'heavy']
const BOSS_PATTERNS: AttackName[] = ['sabre','charge','volley','leap','double']
const HP = { sword: 43, spear: 55, archer: 42, brute: 105, boss: 425, hero: 150 }
const APPROACH_SPEED: Record<Role, number> = { sword: 1.83, spear: 1.76, archer: 1.73, brute: 1.18, boss: 2.1 }
const DASH_SPEED = 7.25
export const JUMP_SPEED = 10.65
export const PUMMEL_POSE_TICKS = 11
export const THROW_LIFT = 18
export const THROW_SPEED_Y = 5.7
const JUMP_GRAVITY = .63
const FALL_GRAVITY = .47
const DEFAULT: Input = { x: 0, y: 0 }
const clamp = (n: number, low: number, hi: number) => Math.max(low, Math.min(hi,n))
const clone = (stats: Stats): Stats => ({ ...stats, medals: { ...stats.medals } })
export type Event = { kind: 'hit' | 'heavy' | 'windup' | 'heal' | 'hazard' | 'resist' | 'medal' | 'clear' | 'phase' | 'victory'; x: number; y: number; text?: string }
export type Action = { name: AttackName; t: number; lane: number; x: number; hits: Set<number>; second: boolean; paid: boolean; release?: { victimId: number; x: number; y: number } }
export type Fighter = {
  id: number; role: Role | 'hero'; x: number; y: number; z: number; vz: number; vx: number; face: number;
  hp: number; maxHp: number; down: number; inv: number; stun: number; entry: number; dead: number; cd: number;
  moving: boolean; motion: number; dash: number; resist?: number; action?: Action; thrown?: { hits: Set<number>; dir: number };
  landPose?: number; // render-only recovery countdown for a neutral jump
  pummelPose?: number; // render-only impulse; does not lock input
  throwFacing?: number; // preserve the flight orientation into landing
  signalAge?: number; // visual flag cue on the one reinforcement spawn
  backstep?: boolean; // reverse walk keys without changing the Archer's aim
}
export type Prop = { id: number; kind: PropKind; x: number; y: number; gone: boolean }
export type Arrow = { x: number; y: number; dir: number; life: number }
export const FIRE = [{ x: 435, y: 390 }, { x: 805, y: 449 }]
export const MAST = { x: 644, y: 429, w: 184, lane: 20, warn: 240, fall: 378, end: 413 }

export class Run {
  hero = this.actor(0,'hero',ENTRY_X,ENTRY_Y,0)
  travel?: { ticks: number; x: number; y: number; motion: number }
  enemies: Fighter[] = []
  props: Prop[] = []
  arrows: Arrow[] = []
  events: Event[] = []
  status: 'playing' | 'defeat' | 'victory' = 'playing'
  deckIndex = 0
  deck: Deck
  wave = 0
  delay = 0
  tick = 0
  age = 0
  go = false
  stats = newStats()
  continues = 0
  freeze = 0
  intro = 100
  lastEnemy?: Fighter
  combo = 0
  phase = 1
  reinforcement = false
  grip?: Fighter
  gripTime = 0
  pummels = 0
  private serial = 0
  private chain = 0
  private chainTime = 0
  private comboTime = 0
  private command?: { input: Input; life: number }
  private checkpoint = newStats()
  private readonly lastPatterns: AttackName[] = []
  private damagedBossDeck = false
  private pattern = 0
  private pressure = 0
  private bonus = { throws: 0, barrels: 0, punishes: 0 }
  constructor(readonly mode: Mode = 'arcade', readonly seed = 0, readonly training = false) {
    this.deck = chooseDeck(0, mode, seed)
    this.open(0)
  }
  private actor(id: number, role: Fighter['role'], x: number, y: number, entry: number): Fighter {
    return { id, role, x, y, z: 0, vz: 0, vx: 0, face: id ? -1 : 1, hp: HP[role], maxHp: HP[role], down: 0, inv: 0, stun: 0, entry, dead: 0, cd: id ? 27 + id % 19 : 0, moving: false, motion: 0, dash: 0 }
  }
  private spawn(entries: readonly Entry[]) {
    for (const [role,x,y,delay] of entries) this.enemies.push(this.actor(++this.serial,role,x,y,delay ?? 0))
  }
  private open(index: number) {
    this.events = []
    this.deckIndex = index; this.deck = chooseDeck(index, this.mode, this.seed)
    this.checkpoint = clone(this.stats)
    this.wave = this.delay = this.age = this.freeze = this.combo = this.comboTime = this.chain = this.chainTime = this.pressure = this.pattern = 0
    this.hero = { ...this.actor(0,'hero',ENTRY_X,ENTRY_Y,0), hp: this.hero.hp, inv: 25 }
    this.travel = undefined
    this.enemies = []; this.arrows = []; this.lastEnemy = this.grip = undefined; this.command = undefined
    this.go = this.reinforcement = this.damagedBossDeck = false; this.phase = 1; this.lastPatterns.length = 0
    this.bonus = { throws: 0, barrels: 0, punishes: 0 }; this.serial = index * 100
    this.intro = this.training ? 0 : 100
    this.props = this.training ? [] : this.deck.props.map(([kind,x,y]) => ({ id: ++this.serial, kind,x,y,gone: false }))
    this.spawn(this.training ? [['sword',382,421]] : this.deck.waves[0] ?? [])
  }
  continue() {
    if (this.status !== 'defeat') return
    const ticks = this.stats.ticks
    this.stats = clone(this.checkpoint); this.stats.ticks = ticks
    this.continues++; this.hero.hp = this.hero.maxHp; this.status = 'playing'; this.open(this.deckIndex)
  }
  private cue(kind: Event['kind'], f: Pick<Fighter,'x'|'y'>, text?: string) { this.events.push({ kind, x: f.x, y: f.y, text }) }
  private medal(name: keyof Stats['medals'], f: Pick<Fighter,'x'|'y'>) {
    if (!this.stats.medals[name]) this.cue('medal', f, { line:'LINE BREAKER', deck:'DECK TACTICIAN', nerve:'STEADY NERVE' }[name])
    this.stats.medals[name] = true
  }
  private begin(f: Fighter, name: AttackName, lane = f.y, x = f.x, second = false) {
    f.action = { name, t: 0, lane, x, hits: new Set(), second, paid: false }
    f.landPose = f.pummelPose = 0
    f.moving = false
    if (f.id) this.cue('windup', f)
    return f.action
  }
  private hit(f: Fighter, damage: number, dir: number, push: number, stop: number, knock = false, source = false) {
    if (f.hp <= 0 || f.entry > 0 || f.inv > 0 || (!f.id && f.action?.name === 'cleave')) return false
    const current = f.action && MOVES[f.action.name]
    const armor = !!(current?.armor && f.action && f.action.t >= 17 && f.action.t <= current.start + current.active && !knock)
    const punish = f.role === 'boss' && f.action && f.action.t > MOVES[f.action.name].start + MOVES[f.action.name].active
      && f.action.name !== 'sabre' && !f.action.paid
    if (punish && source && f.action && this.bonus.punishes < 10) {
      f.action.paid = true; this.bonus.punishes++; this.stats.punishes += 170; this.cue('medal', f, 'CLEAN PUNISH')
    }
    if (!f.id) {
      this.combo = this.chain = 0; this.damagedBossDeck ||= this.deckIndex === 5
      this.grip = undefined; this.gripTime = 0; this.command = undefined
    } else {
      this.lastEnemy = f
      if (source) { this.combo++; this.comboTime = 123; this.stats.combo = Math.max(this.stats.combo,this.combo) }
    }
    f.hp = Math.max(0, f.hp - (armor ? Math.ceil(damage * .56) : damage))
    this.freeze = Math.max(this.freeze,stop)
    this.cue(knock ? 'heavy' : 'hit', f, armor ? 'ARMOR' : undefined)
    if (!armor) {
      // Preserve boss punish windows and charge commitments; pressure has its own escape.
      if (f.role !== 'boss' || !f.action) { f.action = undefined; f.stun = f.role === 'boss' ? 9 : 20 }
      if (f.role !== 'boss') {
        f.vx = dir * push / 7
        if (knock && !f.thrown) { f.down = f.id ? 41 : 56; f.z = Math.max(f.z,3); f.vz = 3.1 }
      }
    }
    if (!f.id) f.inv = 30
    if (f.hp === 0) {
      f.dead = 1; f.action = undefined
      if (!f.id) return true
      this.stats.defeats += f.role === 'boss' ? 1200 : f.role === 'brute' ? 185 : f.role === 'sword' ? 95 : 131
      if (this.grip === f) this.grip = undefined
    }
    if (f.role === 'boss') {
      if (source) this.pressure++
      if (f.hp <= f.maxHp * .6 && this.phase < 2) {
        this.phase = 2; this.cue('phase',f,'FLAG SIGNAL · REINFORCEMENTS')
        if (f.hp > 0) { f.signalAge = this.age; this.reinforcement = true; this.spawn([['sword',893,444,44],['spear',865,448,64]]) }
      }
      if (f.hp <= f.maxHp * .3 && this.phase < 3) { this.phase = 3; this.cue('phase',f,'FINAL STAND · DOUBLE CHARGE') }
    }
    return true
  }
  private intersects(a: Fighter, b: Fighter, spec: AttackSpec, lane: number, omni: boolean, name: AttackName) {
    const dx = (b.x - a.x) * a.face
    const airLimit = name === 'chop' || name === 'airSlash' ? 64 : 32
    return (omni || dx >= -20) && Math.abs(dx) <= spec.reach && Math.abs(b.y - lane) <= spec.lane && Math.abs(b.z - a.z) <= airLimit
  }
  private breakProp(prop: Prop) {
    prop.gone = true
    if (prop.kind === 'crate') {
      this.props.push({ ...prop, id: ++this.serial, kind: 'bun', gone: false }); this.cue('heavy',prop); return
    }
    this.cue('hazard',prop,'OIL BURST'); this.freeze = Math.max(this.freeze,6)
    let defeats = 0, hits = 0
    for (const f of [...this.enemies,this.hero]) {
      if (Math.abs(f.x - prop.x) > 125 || Math.abs(f.y - prop.y) > 36 || f.z > 33) continue
      if (!this.hit(f, f.id ? 55 : 22, Math.sign(f.x - prop.x) || 1,32,5,true)) continue
      if (f.id) { hits++; if (!f.hp) defeats++ }
    }
    if (hits >= 2 && this.bonus.barrels < 1) { this.bonus.barrels++; this.stats.barrels += 350 }
    if (defeats >= 2) this.medal('deck',prop)
  }
  private perform(f: Fighter, a: Action) {
    const spec = MOVES[a.name]
    a.t++
    const active = a.t >= spec.start && a.t < spec.start + spec.active
    if (f.id && (a.name === 'charge' || a.name === 'double') && active) f.x += f.face * 12
    if (a.name === 'dash' && a.t <= spec.start + spec.active) f.x += f.face * 4
    const leapStart = spec.start - 22
    if (a.name === 'leap' && a.t >= leapStart && a.t < spec.start) {
      f.x += clamp((a.x - f.x) * .17,-20,20); f.y += (a.lane - f.y) * .22
      f.z = Math.sin((a.t - leapStart) / (spec.start - leapStart) * Math.PI) * 85
    }
    if (a.name === 'leap' && a.t === spec.start) { f.z = 0; this.cue('hazard', f, 'LEAPING CLEAVE') }
    if (active) {
      if (a.name === 'shot') this.arrows.push({ x: f.x, y: a.lane, dir: f.face, life: 85 })
      else if (a.name === 'volley') {
        this.cue('hazard', {x: 480, y: a.lane}, 'ARROW VOLLEY')
        if (Math.abs(this.hero.y - a.lane) <= spec.lane && this.hero.z < 45) this.hit(this.hero,spec.damage,f.face,spec.push,spec.stop,true)
      } else {
        const targets = f.id ? [this.hero] : this.enemies
        for (const target of targets) {
          if (a.hits.has(target.id) || !this.intersects(f,target,spec,f.id ? a.lane : f.y,a.name === 'cleave' || a.name === 'guard',a.name)) continue
          if (this.hit(target,spec.damage,f.face,spec.push,spec.stop,spec.push >= 28,!f.id)) {
            a.hits.add(target.id)
            if (a.name === 'cleave' && !a.paid) { f.hp = Math.max(1,f.hp - 9); a.paid = true }
            if (!f.id && COMBO.includes(a.name)) { this.chain = (COMBO.indexOf(a.name) + 1) % COMBO.length; this.chainTime = 55 }
          }
        }
        if (!f.id) for (const prop of this.props) {
          if (prop.gone || (prop.kind !== 'barrel' && prop.kind !== 'crate') || f.z > 48) continue
          const dx = (prop.x - f.x) * f.face
          if ((dx >= -20 || a.name === 'cleave') && Math.abs(dx) <= spec.reach && Math.abs(prop.y - f.y) <= spec.lane) this.breakProp(prop)
        }
      }
    }
    if (a.t < spec.start + spec.active + spec.end + (a.name === 'double' && a.second ? 45 : 0)) return
    if (a.name === 'sabre') { this.begin(f,'backhand',a.lane); return }
    if (a.name === 'double' && !a.second) {
      f.face *= -1; this.begin(f,'double',a.lane,f.x,true); return
    }
    if (!f.id && COMBO.includes(a.name) && !a.hits.size) this.chain = 0
    f.action = undefined
    f.cd = f.role === 'boss' ? 25 : f.role === 'brute' ? 49 : 40 + f.id % 35
  }
  private constrain(f: Fighter) { f.x = clamp(f.x,56,907); f.y = clamp(f.y,this.deck.min,this.deck.max) }
  private physical(f: Fighter) {
    if (f.entry > 0) { f.entry--; return }
    if (f.inv > 0) f.inv--
    if (f.cd > 0) f.cd--
    if (f.resist) f.resist--
    if (f.stun > 0) f.stun--
    if (f.down > 0 && --f.down === 0) { f.inv = 24; f.throwFacing = undefined }
    if (f.pummelPose) f.pummelPose--
    f.moving = false
    if (f.dead) f.dead++
    if (f.landPose) f.landPose--
    if (f.z > 0 || f.vz > 0) {
      if (f.action?.name !== 'leap') {
        const gravity = f.role === 'hero' && !f.down && !f.dead ? JUMP_GRAVITY : FALL_GRAVITY
        f.z = Math.max(0,f.z + f.vz); f.vz = f.z === 0 ? 0 : f.vz - gravity
        if (f.z === 0 && f.role === 'hero' && !f.action && !f.down && !f.stun && !f.dead) f.landPose = 9
      }
    }
    f.x += f.vx
    if (f.thrown) {
      const t = f.thrown
      for (const other of this.enemies) {
        if (f.id === other.id || t.hits.has(other.id) || Math.abs(f.x-other.x) > 35 || Math.abs(f.y-other.y)>24) continue
        if (!this.hit(other,27,t.dir,22,4,true,true)) continue
        t.hits.add(other.id)
        if (this.bonus.throws < 6) { this.stats.throws += 120; this.bonus.throws++ }
        if (t.hits.size === 2) this.medal('line', f)
      }
      if (f.z <= 0 || f.x < 56 || f.x > 907) { f.thrown = undefined; f.down = 33; f.vx = 0 }
    } else f.vx *= .75
    this.constrain(f)
  }
  private player(input: Input) {
    const h = this.hero
    if (h.hp <= 0 || h.down || h.stun) return
    if (h.dash > 0) h.dash--
    if (h.action) { this.perform(h,h.action); if (h.action) return }
    const press = this.command?.input
    if (this.grip && --this.gripTime <= 0) this.grip = undefined
    if (this.grip && press?.action === 'strike') {
      const victim = this.grip
      this.command = undefined
      if (press.x || press.y) {
        h.face = Math.sign(press.x) || h.face
        this.hit(victim,24,h.face,0,6,true,true)
        victim.thrown = { hits: new Set(), dir: h.face }; victim.z = THROW_LIFT; victim.vz = THROW_SPEED_Y; victim.vx = h.face * 12
        victim.throwFacing = h.face; victim.pummelPose = 0
        this.grip = undefined
        const recovery = this.begin(h,'heavy')
        recovery.t = MOVES.heavy.start + MOVES.heavy.active
        recovery.release = { victimId: victim.id, x: victim.x, y: victim.y }
      } else {
        this.hit(victim,13,h.face,0,4,false,true)
        h.pummelPose = victim.pummelPose = PUMMEL_POSE_TICKS
        if (++this.pummels === 3 || !victim.hp) { this.grip = undefined; victim.down = 31 }
      }
      return
    }
    if (press && (!this.grip || press.action === 'cleave')) {
      this.command = undefined
      if (press.action === 'cleave') { this.grip = undefined; this.begin(h,'cleave'); this.chain = 0; return }
      if (press.action === 'jump' && !h.z) { h.z = 1; h.vz = JUMP_SPEED; this.chain = 0 }
      if (press.action === 'strike') {
        this.begin(h,h.z > 0 ? (press.x || press.y ? 'airSlash' : 'chop') : h.dash ? 'dash' : COMBO[this.chain] ?? 'jab')
        h.dash = 0; return
      }
    }
    if (this.grip) { this.grip.x = h.x + h.face * 26; this.grip.y = h.y; return }
    if (input.x) h.face = Math.sign(input.x)
    if (input.dash && !h.z) h.dash = 20
    const speed = h.dash ? DASH_SPEED : WALK_SPEED
    const norm = input.x && input.y ? .81 : 1
    h.x += (h.dash ? h.face : input.x) * speed * norm; h.y += input.y * speed * .75 * norm
    h.moving = !!(input.x || input.y || h.dash)
    this.constrain(h)
    if (h.moving) h.motion++
    if (h.moving && !h.z && !h.dash && !this.training) {
      for (const f of this.enemies) {
        if (!f.hp || f.entry || f.z || f.inv || Math.abs(h.x - f.x) > 25 || Math.abs(h.y - f.y) > 14) continue
        if (f.role === 'boss' || f.role === 'brute') { if (!f.resist) { this.cue('resist',f,'RESISTS GRAB'); f.resist = 100 }; continue }
        if (f.action && f.action.t < MOVES[f.action.name].start + MOVES[f.action.name].active) continue
        h.face = Math.sign(f.x - h.x) || h.face
        this.grip = f; this.gripTime = 93; this.pummels = 0; f.action = undefined; f.down = 0; f.stun = 0; f.vx = 0
        h.pummelPose = f.pummelPose = 0; f.throwFacing = undefined
        f.x = h.x + h.face * 26; f.y = h.y; break
      }
    }
  }
  private enemy(f: Fighter) {
    const h = this.hero
    if (f.role === 'hero' || f.entry || f.hp <= 0 || f.stun || f.down || f.thrown || this.grip === f || this.training) return
    if (f.action) { this.perform(f,f.action); return }
    const dx = h.x - f.x; const dy = h.y - f.y
    if (Math.abs(dx) > 6) f.face = Math.sign(dx)
    const otherActive = this.enemies.filter(o => o !== f && o.hp > 0 && o.action)
    const ranged = otherActive.some(o => o.action && MOVES[o.action.name].ranged)
    const melee = otherActive.filter(o => o.action && !MOVES[o.action.name].ranged).length
    if (!h.hp || h.down) return
    if (f.role === 'boss') {
      if (!f.cd) {
        const phasePattern = this.phase === 1 ? BOSS_PATTERNS.slice(0,2) : this.phase === 2 ? BOSS_PATTERNS.slice(0,4) : ['double','sabre','volley','leap','charge'] as const
        let name: AttackName = (this.pressure >= 5 ? 'guard' : phasePattern[this.pattern % phasePattern.length]) ?? 'sabre'
        if (this.lastPatterns.length === 2 && this.lastPatterns.every(p => p === name)) {
          name = phasePattern.find(p => p !== name && (p !== 'sabre' || Math.abs(dx) < 105)) ?? 'charge'
        }
        const laneBusy = otherActive.some(o => o.action && Math.abs(o.action.lane - h.y) > 25)
        if ((MOVES[name].ranged ? !ranged : melee < 2) && !laneBusy && (name !== 'sabre' || Math.abs(dx) < 105)) {
          this.lastPatterns.push(name); if (this.lastPatterns.length > 2) this.lastPatterns.shift()
          if (name === 'guard') this.pressure = 0
          else { this.pattern++; this.pressure = Math.max(0,this.pressure-2) }
          if (name === 'charge' || name === 'double') f.y = h.y
          this.begin(f,name,h.y,h.x); return
        }
      }
      if (Math.abs(dx) > 69) f.x += f.face * APPROACH_SPEED.boss
      f.y += clamp(dy,-1.24,1.24); f.moving = Math.abs(dx)>69 || Math.abs(dy)>2
    } else {
      const name = f.role === 'spear' ? 'thrust' : f.role === 'archer' ? 'shot' : f.role === 'brute' ? 'crush' : 'sword'
      const spec = MOVES[name]
      const laneStack = otherActive.some(o => o.action && (o.role === 'archer' || o.role === 'boss') && Math.abs(o.action.lane - h.y) > 23)
      if (!f.cd && !laneStack && (spec.ranged ? !ranged : melee < 2) && Math.abs(dy) < spec.lane && Math.abs(dx) < spec.reach - 4) {
        // Archers shoot down their own lane, even if the player moves during the tell.
        this.begin(f,name,f.y); return
      }
      const ideal = f.role === 'archer' ? 260 : f.role === 'spear' ? 93 : 52
      const speed = APPROACH_SPEED[f.role]
      const stride = Math.abs(dx) > ideal + 13 ? f.face * speed : f.role === 'archer' && Math.abs(dx) < ideal - 10 ? -f.face * speed : 0
      f.x += stride
      if (f.role === 'archer') f.backstep = stride * f.face < 0
      f.y += clamp(dy,-speed*.69,speed*.69)
      f.moving = stride !== 0 || Math.abs(dy)>2
    }
    if (f.moving) f.motion++
    this.constrain(f)
  }
  step(input: Input = DEFAULT) {
    this.events = []
    if (this.status !== 'playing') return
    this.tick++
    // Time the run from the first controllable tick to the winning hit.
    // Later introductions and crossings are part of that elapsed time.
    if ((this.stats.ticks > 0 || this.intro === 0) && !this.enemies.some(f => f.role === 'boss' && f.hp === 0)) this.stats.ticks++
    if (this.intro > 0) { this.intro--; return }
    if (this.travel) {
      if (++this.travel.ticks === TRAVEL_TICKS) {
        const stride = crossingPose(this.travel).motion
        this.open(this.deckIndex + 1)
        this.hero.motion = stride
      }
      return
    }
    if (input.action) this.command = { input: { ...input }, life: 19 }
    if (this.freeze > 0) { this.freeze--; return }
    this.age++
    if (this.comboTime > 0 && --this.comboTime === 0) this.combo = 0
    if (this.chainTime > 0 && --this.chainTime === 0) this.chain = 0
    this.physical(this.hero)
    for (const f of this.enemies) this.physical(f)
    this.player(input)
    if (this.command && --this.command.life <= 0) this.command = undefined
    const boss = this.enemies.find(f => f.role === 'boss')
    if (!boss || boss.hp > 0) {
      for (const f of this.enemies) this.enemy(f)
      for (const arrow of this.arrows) {
        arrow.x += arrow.dir * 12; arrow.life--
        if (Math.abs(arrow.x - this.hero.x) < 15 && Math.abs(arrow.y - this.hero.y) < 13 && this.hero.z < 32) {
          this.hit(this.hero,10,arrow.dir,14,4); arrow.life = 0
        }
      }
      this.arrows = this.arrows.filter(a => a.life > 0 && a.x > 20 && a.x < 950)
    } else if (boss.dead < 3) {
      this.arrows = []; for (const f of this.enemies) if (f !== boss && f.hp) { f.hp = 0; f.dead = 1; f.action = undefined }
      if (!this.damagedBossDeck) this.medal('nerve',boss)
    }
    if (this.deckIndex === 3 && !this.go) {
      if (this.age === MAST.warn) this.cue('windup',MAST,'MAST FALLING')
      if (this.age === MAST.fall) this.cue('hazard',MAST,'MAST IMPACT')
      for (const f of [this.hero, ...this.enemies]) {
        if (f.z > 32) continue
        if (this.age === MAST.fall && Math.abs(f.x-MAST.x) < MAST.w/2 && Math.abs(f.y-MAST.y) < MAST.lane) this.hit(f,f.id ? 62 : 24,1,32,6,true)
        if (this.age % 25 === 0 && FIRE.some(p => Math.abs(p.x-f.x)<40 && Math.abs(p.y-f.y)<15)) this.hit(f,f.id ? 9 : 7,1,9,2)
      }
    }
    if (this.hero.hp > 0 && this.hero.hp < this.hero.maxHp && this.hero.z < 12) for (const prop of this.props) {
      if (!prop.gone && (prop.kind === 'bun' || prop.kind === 'chicken') && Math.abs(prop.x-this.hero.x)<23 && Math.abs(prop.y-this.hero.y)<16) {
        this.hero.hp = Math.min(this.hero.maxHp,this.hero.hp + (prop.kind === 'bun' ? 36 : 68)); prop.gone = true; this.cue('heal',prop,'HEALED')
      }
    }
    if (this.hero.dead > 46) { this.status = 'defeat'; return }
    if (boss && boss.dead > 82) { this.status = 'victory'; this.cue('victory',boss); return }
    if (this.training) { if (this.enemies[0] && this.enemies[0].dead > 85) { this.enemies = []; this.spawn([['sword',382,421]]) }; return }
    if (!boss && !this.go && this.enemies.every(f => f.hp <= 0 && !f.thrown)) {
      // Read the mast on its own before admitting the first Brute.
      if (this.deckIndex === 3 && this.wave === 0 && this.age < MAST.fall) return
      if (++this.delay >= 53) {
        this.delay = 0
        const next = this.deck.waves[++this.wave]
        if (next) this.spawn(next)
        else { this.go = true; this.arrows = []; this.cue('clear', { x: 830, y: 425 }, 'DECK CLEAR') }
      }
    }
    if (this.go && this.hero.x >= 897 && this.hero.hp > 0 && !this.hero.z && !this.hero.down && !this.hero.action && this.deckIndex < DECKS.length - 1) {
      this.travel = { ticks: 0, x: this.hero.x, y: this.hero.y, motion: this.hero.motion }
      this.command = undefined
      this.arrows = []
    }
  }
  enemyName(f: Fighter) { return f.role === 'hero' ? 'Guan Yu · 关羽' : ROLE_NAME[f.role] }
}
