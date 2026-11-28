import { ATTACKS } from '../simulation/types';
import { beltHits } from '../simulation/combat';
import { GY_ANIMS } from './Art';

export type Side = 'player' | 'enemy';
export interface FighterOpts {
  id: number; role: 'guanyu' | 'sword' | 'spear' | 'archer' | 'brute' | 'yujin';
  side: Side; x: number; y: number; maxHP: number;
}
export class Fighter {
  id: number; role: FighterOpts['role']; side: Side;
  x: number; y: number; z = 0; vx = 0; vy = 0; vz = 0;
  facing: 1 | -1 = 1;
  hp: number; maxHP: number;
  state = 'idle';
  tState = 0;
  attackId: string | null = null;
  attackT = 0;
  struck = new Set<number>();
  comboStep = 0;
  chainQueued = false;
  chainHit = false;
  invulnT = 0; hitstopT = 0; downT = 0; wakeProtT = 0;
  thinkT = Math.random() * 0.5;
  slotAttacking = false;
  armor = false;
  grabVictim: Fighter | null = null;
  grabbedBy: Fighter | null = null;
  pummels = 0;
  thrownVX = 0;
  dead = false;
  removeMe = false;
  deadT = 0;
  aiT = 0; pattern: string[] = []; guardHits = 0; guardT = 0;
  aimY = 0; volleyT = 0;
  sprite!: Phaser.GameObjects.Sprite;
  shadow!: Phaser.GameObjects.Image;
  marker!: Phaser.GameObjects.Arc;
  animKey = '';
  vollyT = 0; vollyGuard = 0; volleyFired = false; chargeN = 0; turned = false; specialHit = false; specialCost = false; throwHits = 0;
  animT = 0; animIdx = 0;
  flashT = 0;
  lastHitBy: 'player' | 'enemy' | null = null;
  constructor(o: FighterOpts) {
    this.id = o.id; this.role = o.role; this.side = o.side;
    this.x = o.x; this.y = o.y; this.hp = o.maxHP; this.maxHP = o.maxHP;
    this.facing = o.side === 'player' ? 1 : -1;
  }
  get grounded(): boolean { return this.z <= 0.5; }
  get vulnerableToGrab(): boolean {
    if (this.side !== 'enemy' || this.dead) return false;
    if (this.role === 'brute' || this.role === 'yujin') return false;
    return ['idle', 'walk', 'recover', 'hit', 'aim'].includes(this.state);
  }
  get isAttacking(): boolean { return this.state === 'attack' || this.state === 'charge' || this.state === 'volley'; }
  /** Reset per-special charge flags so each Dragon Cleave can cost HP once. */
  resetSpecialFlags() { this.specialHit = false; this.specialCost = false; }
  applyDamage(amount: number, knockX: number, knockdown: boolean, fromX: number, heavy: boolean): boolean {
    if (this.dead || this.invulnT > 0 || this.wakeProtT > 0) return false;
    if (this.state === 'down' || this.state === 'thrown') return false;
    this.flashT = 0.12;
    // brute armor during windup: light strikes absorbed
    if (this.armor && !heavy && !knockdown) {
      this.hp = Math.max(1, this.hp - Math.ceil(amount * 0.25));
      return false; // no interruption
    }
    this.hp -= amount;
    this.lastHitBy = 'player';
    const dir: 1 | -1 = this.x >= fromX ? 1 : -1;
    if (this.hp <= 0) {
      this.hp = 0;
      if (knockdown || this.role !== 'guanyu') { this.setState('knockdown'); this.vx = dir * Math.max(220, knockX); this.vz = 260; }
      else { this.setState('knockdown'); this.vx = dir * knockX; this.vz = 200; }
      return true;
    }
    if (knockdown) {
      this.setState('knockdown'); this.vx = dir * knockX; this.vz = 300;
    } else {
      this.setState('hit'); this.vx = dir * knockX * 0.6;
    }
    this.hitstopT = 0.06;
    return true;
  }
  setState(s: string) {
    if (this.state === s) return;
    this.state = s; this.tState = 0;
    if (s !== 'attack') { this.attackId = null; this.struck.clear(); }
    if (s === 'attack') this.attackT = 0;
    if (s === 'hit' || s === 'knockdown') this.slotAttacking = false;
  }
  animFor(): { frames: string[]; fps: number; loop?: boolean } | null {
    if (this.role === 'guanyu') {
      switch (this.state) {
        case 'idle': return GY_ANIMS.idle;
        case 'walk': return GY_ANIMS.walk;
        case 'dash': return GY_ANIMS.dash;
        case 'jump': return this.vz > 0 ? GY_ANIMS.jump : GY_ANIMS.air;
        case 'attack': {
          if (!this.attackId) return GY_ANIMS.idle;
          if (this.attackId === 'g1_jab') return GY_ANIMS.atk1;
          if (this.attackId === 'g2_slash') return GY_ANIMS.atk2;
          if (this.attackId === 'g3_rising') return GY_ANIMS.atk3;
          if (this.attackId === 'g4_heavy') return GY_ANIMS.atk4;
          if (this.attackId === 'g_dash') return GY_ANIMS.dashAtk;
          if (this.attackId === 'g_jumpN') return GY_ANIMS.airN;
          if (this.attackId === 'g_jumpM') return GY_ANIMS.airM;
          if (this.attackId === 'g_special') return GY_ANIMS.special;
          if (this.attackId === 'g_pummel') return GY_ANIMS.pummel;
          if (this.attackId === 'g_throw') return GY_ANIMS.throw;
          return GY_ANIMS.atk1;
        }
        case 'hit': return GY_ANIMS.hit;
        case 'knockdown': case 'thrown': return GY_ANIMS.knock;
        case 'down': return GY_ANIMS.down;
        case 'wakeup': return GY_ANIMS.wake;
        case 'hold': return GY_ANIMS.hold;
        case 'pummel': return GY_ANIMS.pummel;
        case 'special': return GY_ANIMS.special;
        case 'guard': return GY_ANIMS.guard;
        case 'defeat': return GY_ANIMS.defeat;
        case 'recover': return GY_ANIMS.land;
        default: return GY_ANIMS.idle;
      }
    }
    const R = this.role;
    const T = (n: string) => `${R}_${n}`;
    void T;
    switch (this.state) {
      case 'idle': return { frames: [`${R}_idle`, `${R}_idle`], fps: 4, loop: true };
      case 'walk': return { frames: [`${R}_walk0`, `${R}_walk1`], fps: 7, loop: true };
      case 'dash': case 'charge': return { frames: [`${R}_charge`, `${R}_chargeb`], fps: 12, loop: true };
      case 'attack': {
        if (this.role === 'brute') {
          if (this.attackT < 0.62) return { frames: [`${R}_windB`, `${R}_windBb`], fps: 5, loop: true };
          if (this.attackT < 0.76) return { frames: [`${R}_swingB`], fps: 12 };
          return { frames: [`${R}_recB`], fps: 6 };
        }
        if (this.role === 'archer') return { frames: [`${R}_loose`], fps: 10 };
        if (this.attackT < 0.3) return { frames: [`${R}_wind`, `${R}_windb`], fps: 5, loop: true };
        return { frames: [`${R}_strike`], fps: 12 };
      }
      case 'aim': return { frames: this.aiT % 0.5 < 0.25 ? [`${R}_aim`] : [`${R}_hold`], fps: 6, loop: true };
      case 'volley': return { frames: [`${R}_signal`], fps: 6 };
      case 'hit': return { frames: [`${R}_hit`], fps: 10 };
      case 'knockdown': case 'thrown': return { frames: [`${R}_knock`], fps: 8 };
      case 'down': return { frames: [`${R}_down`], fps: 6 };
      case 'wakeup': return { frames: [`${R}_wake`], fps: 8 };
      case 'grabbed': return { frames: [`${R}_hit`], fps: 8 };
      case 'hold': return { frames: [`${R}_wind`], fps: 6 };
      case 'guard': return { frames: [`${R}_guard`], fps: 8 };
      case 'recover': return { frames: [`${R}_rec`], fps: 6 };
      case 'defeat': return { frames: [`${R}_down`], fps: 4 };
      case 'jump': return { frames: [`${R}_leap`], fps: 8 };
      default: return { frames: [`${R}_idle`], fps: 4, loop: true };
    }
  }
  /** Active-window melee resolution against a list of targets. */
  tryMelee(targets: Fighter[], onHit: (atk: Fighter, def: Fighter, attackId: string) => void) {
    if (!this.attackId || this.state !== 'attack') return;
    const def = ATTACKS[this.attackId];
    if (!def) return;
    if (this.attackT < def.startup || this.attackT > def.startup + def.active) return;
    for (const t of targets) {
      if (t.dead || t.removeMe || t.id === this.id) continue;
      if (this.struck.has(t.id)) continue;
      if (t.grabbedBy) continue;
      if (t.invulnT > 0 || t.wakeProtT > 0) continue;
      const ok = beltHits({ ax: this.x, ay: this.y, az: this.z, facing: this.facing, attackId: this.attackId, tx: t.x, ty: t.y, tz: t.z });
      if (ok) { this.struck.add(t.id); onHit(this, t, this.attackId); }
    }
  }
}

