import Phaser from 'phaser';
import { Fighter } from '../game/Fighter';
import { buildAllTextures } from '../game/Art';
import { audio } from '../game/Audio';
import { createInput, attachKeyboard, InputState, jFresh, kFresh, consumeAttack, consumeJump, consumeChord } from '../game/Input';
import { ATTACKS, TICK, WORLD, PLAYER } from '../simulation/types';
import { beltHits, resolveChord, specialHpCost, BossPhases, nextBossPattern } from '../simulation/combat';
import { mulberry32, hashSeed, createRunStats, addScore, rankFor, createMedals, RunStats, MedalState, SCORE_TABLE } from '../simulation/scoring';
import { store } from '../simulation/storage';
import { ARCADE, wavesFor, DeckDef, Wave } from '../data/encounters';

export interface GameConfig { mode: 'arcade' | 'remix'; seedStr: string }
interface Prop { kind: string; x: number; y: number; sprite: Phaser.GameObjects.Image; taken: boolean; hp?: number }
interface Arrow { x: number; y: number; vx: number; sprite: Phaser.GameObjects.Image; fromPlayer: boolean; life: number; dmg: number }
interface VolleyMark { x: number; y: number; w: number; t: number; gfx: Phaser.GameObjects.Image }
interface Mast { x: number; y: number; state: 'idle' | 'warn' | 'fall' | 'done'; t: number; warn: Phaser.GameObjects.Image }
interface Fire { x: number; y: number; w: number; sprite: Phaser.GameObjects.Image; tick: number }
interface FloatText { obj: Phaser.GameObjects.Text; t: number }

const VIEW_W = 1280, VIEW_H = 720;
const FONT = '"Noto Sans SC","Microsoft YaHei","PingFang SC","Hiragino Sans GB",sans-serif';
let NEXT_ID = 1;

export class GameScene extends Phaser.Scene {
  mode: 'arcade' | 'remix' = 'arcade';
  seedStr = 'ARCADE';
  seedNum = 1;
  rng: () => number = Math.random;
  pad!: InputState;
  player!: Fighter;
  foes: Fighter[] = [];
  boss: Fighter | null = null;
  props: Prop[] = [];
  arrows: Arrow[] = [];
  volleys: VolleyMark[] = [];
  masts: Mast[] = [];
  fires: Fire[] = [];
  floats: FloatText[] = [];
  deckIndex = 0;
  waveIndex = 0;
  spawnQueue: { role: string; side: string; lane: number; at: number }[] = [];
  deckTime = 0;
  camX = 0;
  locked = true;
  goArrow: Phaser.GameObjects.Image | null = null;
  banner!: Phaser.GameObjects.Text;
  bannerT = 0;
  hudHp!: Phaser.GameObjects.Graphics;
  hudText!: Phaser.GameObjects.Text;
  bossBar!: Phaser.GameObjects.Graphics;
  bossText!: Phaser.GameObjects.Text;
  comboText!: Phaser.GameObjects.Text;
  deckText!: Phaser.GameObjects.Text;
  seedText!: Phaser.GameObjects.Text;
  helpText!: Phaser.GameObjects.Text;
  paused = false;
  pauseLayer: Phaser.GameObjects.Container | null = null;
  over: 'none' | 'gameover' | 'victory' = 'none';
  overLayer: Phaser.GameObjects.Container | null = null;
  overCooldown = 0;
  stats: RunStats = createRunStats();
  medals: MedalState = createMedals();
  bossPhases = new BossPhases();
  bossHistory: string[] = [];
  bossPunishWindow = 0;
  bossHitTally = 0;
  steadyNerveViolated = false;
  checkpoint: { deck: number; wave: number; score: number; kills: number; counted: string[]; medals: MedalState; hp: number; steadyViolated: boolean; bonus: number } | null = null;
  bonusPoints = 0;
  throwThroughCount = 0;
  victimText!: Phaser.GameObjects.Text;
  timerText!: Phaser.GameObjects.Text;
  medalText!: Phaser.GameObjects.Text;
  vignette!: Phaser.GameObjects.Rectangle;
  laneGuides!: Phaser.GameObjects.Graphics;
  runStart = 0;
  acc = 0;
  lastTime = 0;
  hitstop = 0;
  shake = 0;
  mastTimer = 0;
  introT = 0;
  introDone = false;
  muted = false;
  lastVictimText = '';
  sky!: Phaser.GameObjects.TileSprite;
  river!: Phaser.GameObjects.TileSprite;
  deckTiles: Phaser.GameObjects.TileSprite[] = [];
  rails: Phaser.GameObjects.Image[] = [];
  mastImgs: Phaser.GameObjects.Image[] = [];
  testMode = false;

  constructor() { super('game'); }
  init(data: GameConfig) {
    this.mode = data.mode ?? 'arcade';
    this.seedStr = data.seedStr ?? 'ARCADE';
    this.seedNum = this.mode === 'arcade' ? 1 : (hashSeed(this.seedStr) || 1);
    this.rng = this.mode === 'arcade' ? Math.random : mulberry32(this.seedNum);
    NEXT_ID = 1;
    this.foes = []; this.boss = null; this.props = []; this.arrows = []; this.volleys = []; this.masts = []; this.fires = []; this.floats = [];
    this.deckIndex = 0; this.waveIndex = 0; this.spawnQueue = []; this.deckTime = 0; this.camX = 0;
    this.locked = true; this.paused = false; this.over = 'none'; this.overCooldown = 0;
    this.stats = createRunStats(); this.medals = createMedals();
    this.bossPhases = new BossPhases(); this.bossHistory = []; this.bossPunishWindow = 0; this.bossHitTally = 0;
    this.steadyNerveViolated = false; this.checkpoint = null; this.acc = 0; this.hitstop = 0; this.shake = 0;
    this.bonusPoints = 0; this.throwThroughCount = 0; this.lastVictimText = '';
    this.introT = 0; this.introDone = false;
    this.muted = store.getMute();
  }
  create() {
    buildAllTextures(this);
    this.pad = createInput();
    attachKeyboard(this.pad, () => audio.unlock());
    audio.setMuted(this.muted);
    // world visuals
    this.cameras.main.setBounds(0, 0, 3840, VIEW_H);
    this.sky = this.add.tileSprite(0, 0, 3840, 220, 'skyfire').setOrigin(0, 0).setDepth(-20);
    this.river = this.add.tileSprite(0, 120, 3840, 200, 'river').setOrigin(0, 0).setDepth(-15).setAlpha(0.9);
    for (let i = 0; i < 6; i++) {
      const deck = ARCADE[i];
      const w = deck.x1 - deck.x0;
      // planks now cover the full belt (300..660) so laneBottom never floats over void
      const t = this.add.tileSprite(deck.x0, 300, w, 320, 'deck_tile').setOrigin(0, 0).setDepth(-10);
      this.deckTiles.push(t);
      const hull = this.add.tileSprite(deck.x0, 620, w, 90, 'deck_hull').setOrigin(0, 0).setDepth(-9);
      void hull;
      const rail = this.add.image(deck.x0 + w / 2, 322, 'rail').setDisplaySize(w, 44).setDepth(-5);
      this.rails.push(rail);
      // chained fleet: iron links between hulls
      if (i < 5) this.add.image(deck.x1, 630, 'deck_chain').setDepth(-8).setScale(1.4, 1);
      if (i === 3 || i === 4) {
        const m = this.add.image(deck.x0 + w * 0.55, 210, 'mast').setDepth(-4);
        this.mastImgs.push(m);
      }
      // deck label painted on planks
      this.add.text(deck.x0 + 24, 580, `${deck.id} · ${deck.name} ${deck.cn}`, { fontFamily: FONT, fontSize: '20px', color: '#e8dcc0', stroke: '#000', strokeThickness: 3 }).setDepth(-2).setAlpha(0.9);
    }
    // belt depth guides: faint far/near bounds + lane ticks (readability at 1280x720)
    this.laneGuides = this.add.graphics().setDepth(-6);
    this.laneGuides.lineStyle(2, 0xffe27a, 0.16);
    this.laneGuides.lineBetween(0, WORLD.laneTop, 3840, WORLD.laneTop);
    this.laneGuides.lineStyle(2, 0x7dff9a, 0.16);
    this.laneGuides.lineBetween(0, WORLD.laneBottom, 3840, WORLD.laneBottom);
    this.laneGuides.lineStyle(1, 0xffffff, 0.07);
    for (let x = 0; x < 3840; x += 160) {
      this.laneGuides.lineBetween(x, WORLD.laneTop, x, WORLD.laneTop + 10);
      this.laneGuides.lineBetween(x, WORLD.laneBottom - 10, x, WORLD.laneBottom);
    }
    // player
    this.player = new Fighter({ id: NEXT_ID++, role: 'guanyu', side: 'player', x: 120, y: 525, maxHP: PLAYER.maxHP });
    this.makeSprites(this.player, 1.0);
    // HUD
    this.hudHp = this.add.graphics().setScrollFactor(0).setDepth(50);
    this.hudText = this.add.text(16, 10, '', { fontFamily: FONT, fontSize: '19px', color: '#fff', stroke: '#000', strokeThickness: 4 }).setScrollFactor(0).setDepth(50);
    this.comboText = this.add.text(1110, 10, '', { fontFamily: FONT, fontSize: '22px', color: '#ffe27a', stroke: '#000', strokeThickness: 4 }).setScrollFactor(0).setDepth(50);
    this.deckText = this.add.text(16, 688, '', { fontFamily: FONT, fontSize: '15px', color: '#e8dcc0', stroke: '#000', strokeThickness: 3 }).setScrollFactor(0).setDepth(50);
    this.seedText = this.add.text(1110, 688, '', { fontFamily: FONT, fontSize: '15px', color: '#9fd8ff', stroke: '#000', strokeThickness: 3 }).setScrollFactor(0).setDepth(50);
    this.helpText = this.add.text(640, 688, 'WASD move · J attack · K jump · J+K Dragon Cleave · Grab: walk into foe + J · P pause · M mute', { fontFamily: FONT, fontSize: '13px', color: '#cfd6e4', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(50);
    this.victimText = this.add.text(16, 62, '', { fontFamily: FONT, fontSize: '15px', color: '#ffd9a0', stroke: '#000', strokeThickness: 3 }).setScrollFactor(0).setDepth(50);
    this.timerText = this.add.text(640, 10, '', { fontFamily: FONT, fontSize: '16px', color: '#cfd6e4', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(50);
    this.medalText = this.add.text(1110, 34, '', { fontFamily: FONT, fontSize: '14px', color: '#9fd8ff', stroke: '#000', strokeThickness: 3 }).setScrollFactor(0).setDepth(50);
    this.vignette = this.add.rectangle(640, 360, 1280, 720, 0x8a0a0a, 0).setScrollFactor(0).setDepth(49);
    this.bossBar = this.add.graphics().setScrollFactor(0).setDepth(50);
    this.bossText = this.add.text(640, 44, '', { fontFamily: FONT, fontSize: '20px', color: '#ffb3a0', stroke: '#000', strokeThickness: 5 }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(50);
    this.banner = this.add.text(640, 220, '', { fontFamily: FONT, fontSize: '34px', color: '#ffe27a', stroke: '#000', strokeThickness: 6, align: 'center' }).setOrigin(0.5).setScrollFactor(0).setDepth(60);
    this.bannerT = 0;
    this.runStart = this.time.now;
    this.stats.startTime = this.runStart;
    audio.startMusic('stage');
    this.showBanner(`${ARCADE[0].name} ${ARCADE[0].cn}\n${ARCADE[0].intro}`, 4.2);
    this.enterDeck(0);
    // keyboard-playable test probe: expose scene for automation
    (window as unknown as { __rca?: object }).__rca = { scene: this };
  }
  makeSprites(f: Fighter, scale: number) {
    f.shadow = this.add.image(f.x, f.y, 'fx_shadow').setDepth(f.y / 1000 - 0.01).setAlpha(0.8);
    f.sprite = this.add.sprite(f.x, f.y, f.role === 'guanyu' ? 'gy_idle_0' : `${f.role}_idle`).setDepth(f.y / 1000).setScale(scale * (f.role === 'brute' ? 1.25 : f.role === 'yujin' ? 1.12 : 1));
    f.marker = this.add.circle(f.x, f.y - 130, 5, 0xff3b2a).setDepth(40).setVisible(false) as unknown as Phaser.GameObjects.Arc;
  }
  showBanner(s: string, dur = 3) { this.banner.setText(s); this.bannerT = dur; this.banner.setAlpha(1); }
  floatText(x: number, y: number, s: string, color = '#ffe27a', size = 20) {
    const t = this.add.text(x, y, s, { fontFamily: FONT, fontSize: `${size}px`, color, stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setDepth(45);
    this.floats.push({ obj: t, t: 1.1 });
  }
  // ---------- encounters ----------
  enterDeck(i: number) {
    this.deckIndex = i; this.waveIndex = 0; this.deckTime = 0; this.spawnQueue = [];
    const deck = ARCADE[i];
    // checkpoint snapshot at encounter entry (score/stats rolled back on Continue so no farming)
    this.checkpoint = {
      deck: i, wave: 0, score: this.stats.score, kills: this.stats.kills,
      counted: [...this.stats.countedOnce], medals: { ...this.medals }, hp: this.player.maxHP,
      steadyViolated: this.steadyNerveViolated, bonus: this.bonusPoints,
    };
    // clear old props/hazards visuals of this deck region only (keep it simple: clear all dynamic)
    this.props.filter(p => !p.taken).forEach(p => p.sprite.destroy());
    this.props = [];
    this.masts.forEach(m => m.warn.destroy()); this.masts = [];
    this.fires.forEach(f => f.sprite.destroy()); this.fires = [];
    this.foes.filter(f => !f.dead).forEach(f => { f.sprite.destroy(); f.shadow.destroy(); });
    this.foes = this.foes.filter(f => f.dead);
    if (i === 5) {
      // command deck: fresh Steady Nerve window, boss intro
      this.steadyNerveViolated = false;
      this.showBanner('于禁 YU JIN\nCommand Deck — read his stance. Punish the charge.', 4.5);
      audio.startMusic('boss');
      audio.roar();
      const b = new Fighter({ id: NEXT_ID++, role: 'yujin', side: 'enemy', x: 3560, y: 525, maxHP: 220 });
      this.makeSprites(b, 1.0);
      this.foes.push(b); this.boss = b;
      this.locked = true;
      return;
    }
    // hazards
    if (deck.hazards) for (const h of deck.hazards) {
      if (h.kind === 'fire') {
        const s = this.add.image(h.x, h.y - 10, 'prop_fire').setDepth(h.y / 1000 + 0.02).setScale(h.w / 64, 1);
        this.fires.push({ x: h.x, y: h.y, w: h.w, sprite: s, tick: 0 });
      } else {
        const warn = this.add.image(h.x, h.y + 30, 'fx_warn').setDepth(5).setVisible(false).setScale(h.w / 150, 1);
        // seeded mast timing in Remix keeps the same first-read beat; Arcade uses fixed 5s
        const mt = this.mode === 'remix' ? 4 + this.rng() * 2 : 5;
        this.masts.push({ x: h.x, y: h.y, state: 'idle', t: mt, warn });
      }
    }
    this.startWave(0);
    if (i > 0) this.showBanner(`${deck.name} ${deck.cn}\n${deck.intro}`, 3.6);
  }
  startWave(w: number) {
    this.waveIndex = w;
    const deck = ARCADE[this.deckIndex];
    const waves: Wave[] = this.mode === 'arcade' ? deck.waves : this.remixWaves(deck);
    if (w >= waves.length) { this.onDeckCleared(); return; }
    const wave = waves[w];
    const now = this.deckTime;
    for (const s of wave.spawns) {
      this.spawnQueue.push({ role: s.role, side: s.side, lane: s.lane, at: now + s.delay });
    }
    for (const pr of wave.props ?? []) this.addProp(pr.kind, pr.x, pr.y);
    for (const g of deck.healGuaranteed ?? []) this.addProp(g.kind, g.x, g.y);
    // gangplank/prow guaranteed food already in wave props data
  }
  remixWaves(deck: DeckDef): Wave[] {
    const v = wavesFor(deck.id, 'remix', this.seedNum + deck.id);
    // preserve guaranteed heals: ensure at least one heal/food exists on decks 4-5
    return v;
  }
  addProp(kind: string, x: number, y: number) {
    const key = kind === 'heal' ? 'prop_heal' : kind === 'bun' ? 'prop_bun' : kind === 'chicken' ? 'prop_chicken' : kind === 'barrel' ? 'prop_barrel' : kind === 'crate' ? 'prop_crate' : kind === 'fire' ? 'prop_fire' : 'prop_bun';
    const hp = kind === 'crate' ? 10 : kind === 'barrel' ? 8 : undefined;
    const s = this.add.image(x, y - 14, key).setDepth(y / 1000 + 0.01);
    if (kind === 'barrel') s.setScale(1.25);
    this.props.push({ kind, x, y, sprite: s, taken: false, hp });
  }
  onDeckCleared() {
    const deck = ARCADE[this.deckIndex];
    if (this.deckIndex < 5) {
      this.locked = false;
      this.showBanner('GO →', 1.6);
      audio.ui();
      if (!this.goArrow) this.goArrow = this.add.image(0, 0, 'fx_go').setDepth(30);
      this.goArrow.setVisible(true);
      this.goArrow.setPosition(this.player.x + 220, this.player.y - 120);
    } else {
      this.onVictory();
    }
  }
  // ---------- fixed-tick update ----------
  update(_t: number, deltaMs: number) {
    const dt = Math.min(0.1, deltaMs / 1000);
    this.pad.time += dt;
    if (this.pad.mutePressed) { this.pad.mutePressed = false; this.muted = !this.muted; audio.setMuted(this.muted); store.setMute(this.muted); this.floatText(this.cameras.main.scrollX + 640, 200, this.muted ? 'Muted' : 'Sound on'); }
    if (this.pad.pausePressed) { this.pad.pausePressed = false; if (this.over === 'none') this.togglePause(); }
    if (this.paused) { this.clearPressed(); return; }
    if (this.bannerT > 0) { this.bannerT -= dt; this.banner.setAlpha(Math.min(1, this.bannerT)); }
    if (this.over !== 'none') { this.updateOver(dt); this.clearPressed(); return; }
    // hit-stop freeze
    if (this.hitstop > 0) { this.hitstop -= dt; this.clearPressed(); this.syncSprites(dt); this.drawHud(); return; }
    this.acc += dt;
    let steps = 0;
    while (this.acc >= TICK && steps < 5) { this.step(TICK); this.acc -= TICK; steps++; }
    if (steps === 5) this.acc = 0;
    this.syncSprites(dt);
    this.drawHud();
    this.clearPressed();
  }
  clearPressed() { this.pad.jPressed = false; this.pad.kPressed = false; this.pad.enterPressed = false; this.pad.dashDir = 0; }
  step(dt: number) {
    this.deckTime += dt;
    if (this.shake > 0) this.shake -= dt;
    // spawn queue
    for (let i = this.spawnQueue.length - 1; i >= 0; i--) {
      const q = this.spawnQueue[i];
      if (this.deckTime >= q.at) {
        this.spawnQueue.splice(i, 1);
        this.spawnFoe(q.role, q.side, q.lane);
      }
    }
    this.stepPlayer(dt);
    this.stepFoes(dt);
    this.stepBoss(dt);
    this.stepProjectiles(dt);
    this.stepHazards(dt);
    this.stepProps();
    this.stepCamera(dt);
    // wave / lock progression
    if (this.locked && this.deckIndex < 5) {
      const alive = this.foes.some(f => !f.dead && !f.removeMe);
      if (!alive && this.spawnQueue.length === 0) {
        const deck = ARCADE[this.deckIndex];
        const waves: Wave[] = this.mode === 'arcade' ? deck.waves : this.remixWaves(deck);
        if (this.waveIndex + 1 < waves.length) this.startWave(this.waveIndex + 1);
        else this.onDeckCleared();
      }
    }
    if (this.deckIndex === 5 && this.boss && this.boss.dead && this.boss.deadT > 1.2 && this.over === 'none') {
      this.onVictory();
    }
    // floats
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i]; f.t -= dt; f.obj.y -= 34 * dt;
      if (f.t <= 0) { f.obj.destroy(); this.floats.splice(i, 1); }
    }
    if (this.bossPunishWindow > 0) this.bossPunishWindow -= dt;
    // player death
    if (this.player.hp <= 0 && this.player.state !== 'defeat' && this.player.state !== 'down') {
      this.player.setState('defeat'); audio.defeat();
    }
    if (this.player.state === 'defeat') {
      this.player.deadT += dt;
      if (this.player.deadT > 1.4 && this.over === 'none') this.onGameOver();
    }
  }
  spawnFoe(role: string, side: string, lane: number) {
    const deck = ARCADE[this.deckIndex];
    const y = WORLD.laneTop + lane * (WORLD.laneBottom - WORLD.laneTop);
    const fromLeft = side === 'left';
    const x = fromLeft ? deck.x0 + 40 : deck.x1 - 40;
    // keep spawns visible: nudge into view near camera edge
    const camL = this.camX, camR = this.camX + VIEW_W;
    const sx = Phaser.Math.Clamp(fromLeft ? Math.min(x, camL + 60) : Math.max(x, camR - 60), deck.x0 + 20, deck.x1 - 20);
    const hp = role === 'sword' ? 30 : role === 'spear' ? 34 : role === 'archer' ? 26 : 70;
    const f = new Fighter({ id: NEXT_ID++, role: role as Fighter['role'], side: 'enemy', x: sx, y, maxHP: hp });
    f.facing = sx > this.player.x ? -1 : 1;
    this.makeSprites(f, 0.95);
    this.foes.push(f);
    this.floatText(sx, y - 150, role === 'sword' ? '魏 Sword' : role === 'spear' ? '魏 Spear' : role === 'archer' ? '魏 Archer' : 'Brute!', '#ffb3a0', 16);
  }
  // ----- player -----
  stepPlayer(dt: number) {
    const p = this.player;
    if (p.dead || p.state === 'defeat') return;
    p.tState += dt;
    if (p.invulnT > 0) p.invulnT -= dt;
    if (p.wakeProtT > 0) p.wakeProtT -= dt;
    if (p.hitstopT > 0) { p.hitstopT -= dt; return; }
    const inp = this.pad;
    const now = inp.time;
    // gravity / air
    if (!p.grounded || p.state === 'jump') {
      p.vz -= WORLD.gravity * dt;
      p.z += p.vz * dt;
      if (p.z <= 0) {
        p.z = 0; p.vz = 0;
        if (p.state === 'jump') { p.setState('recover'); p.tState = 0; this.dust(p.x, p.y, 0.9); }
      }
    }
    // held victim follows
    if (p.grabVictim) {
      const v = p.grabVictim;
      v.x = p.x + p.facing * 26; v.y = p.y; v.z = 0;
    }
    switch (p.state) {
      case 'idle': case 'walk': {
        let mx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
        let my = (inp.down ? 1 : 0) - (inp.up ? 1 : 0);
        if (mx !== 0) p.facing = mx > 0 ? 1 : -1;
        // dash on double-tap
        if (inp.dashDir !== 0 && p.grounded) {
          p.facing = inp.dashDir; p.setState('dash'); p.tState = 0; audio.swing(); break;
        }
        const sp = PLAYER.walkSpeed;
        p.x += mx * sp * dt; p.y += my * 0.7 * sp * dt;
        p.setState(mx !== 0 || my !== 0 ? 'walk' : 'idle');
        p.y = Phaser.Math.Clamp(p.y, WORLD.laneTop, WORLD.laneBottom);
        p.x = Phaser.Math.Clamp(p.x, this.lockedX0(), this.lockedX1());
        // chord has priority; buffered taps survive multi-step frames
        const chord = resolveChord(inp.jPressed, inp.kPressed, inp.jBuf, inp.kBuf, now);
        if (chord === 'special') { consumeChord(inp); this.startSpecial(); break; }
        if (jFresh(inp)) {
          // grab check first: vulnerable soldier in range
          const v = this.grabCandidate();
          consumeAttack(inp);
          if (v) { this.startHold(v); break; }
          this.startChain(0); break;
        }
        if (kFresh(inp)) { consumeJump(inp); p.setState('jump'); p.vz = PLAYER.jumpVel; audio.swing(); break; }
        // walk-over food handled in stepProps; thrown / melee hits interrupt via applyDamage
        break;
      }
      case 'dash': {
        p.x += p.facing * PLAYER.dashSpeed * dt;
        if (Math.floor(p.tState / 0.07) !== Math.floor((p.tState - dt) / 0.07)) this.dust(p.x - p.facing * 20, p.y, 0.5);
        p.y = Phaser.Math.Clamp(p.y, WORLD.laneTop, WORLD.laneBottom);
        p.x = Phaser.Math.Clamp(p.x, this.lockedX0(), this.lockedX1());
        const chord = resolveChord(inp.jPressed, inp.kPressed, inp.jBuf, inp.kBuf, now);
        if (chord === 'special') { consumeChord(inp); this.startSpecial(); break; }
        if (jFresh(inp)) { consumeAttack(inp); this.startAttack('g_dash'); break; }
        if (kFresh(inp)) { consumeJump(inp); p.setState('jump'); p.vz = PLAYER.jumpVel; break; }
        if (p.tState > PLAYER.dashTime) p.setState('idle');
        break;
      }
      case 'jump': {
        let mx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
        let my = (inp.down ? 1 : 0) - (inp.up ? 1 : 0);
        if (mx !== 0) p.facing = mx > 0 ? 1 : -1;
        p.x += mx * PLAYER.walkSpeed * 1.05 * dt; p.y += my * 0.7 * PLAYER.walkSpeed * dt;
        p.y = Phaser.Math.Clamp(p.y, WORLD.laneTop, WORLD.laneBottom);
        p.x = Phaser.Math.Clamp(p.x, this.lockedX0(), this.lockedX1());
        const chord = resolveChord(inp.jPressed, inp.kPressed, inp.jBuf, inp.kBuf, now);
        if (chord === 'special' && p.grounded) { consumeChord(inp); this.startSpecial(); break; }
        if (jFresh(inp)) { consumeAttack(inp); this.startAttack(Math.abs(mx) > 0 ? 'g_jumpM' : 'g_jumpN'); break; }
        break;
      }
      case 'attack': {
        p.attackT += dt;
        const def = ATTACKS[p.attackId!];
        // air attacks fall with gravity (handled above)
        if (!p.grounded && p.attackId && p.attackId.startsWith('g_jump')) {
          let mx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
          p.x += mx * PLAYER.walkSpeed * dt;
        }
        if (jFresh(inp) && p.chainHit && p.comboStep < 3) { p.chainQueued = true; consumeAttack(inp); }
        p.tryMelee(this.foes as Fighter[], (a, d, id) => this.onPlayerHitsFoe(a, d, id));
        // barrels/crates
        this.hitProps(p);
        if (def && p.attackT >= def.startup + def.active + def.recover) {
          if (p.chainQueued && p.comboStep < 3 && p.grounded && p.chainHit && (p.attackId === 'g1_jab' || p.attackId === 'g2_slash' || p.attackId === 'g3_rising')) {
            p.chainQueued = false; p.chainHit = false; this.startChain(p.comboStep + 1);
          } else if (!p.grounded && p.z <= 0.5) { p.setState('idle'); p.comboStep = 0; }
          else if (p.attackId === 'g_special') { p.setState('recover'); p.tState = 0; }
          else { p.setState(p.grounded ? 'idle' : 'jump'); if (p.grounded) p.comboStep = 0; }
        }
        break;
      }
      case 'hold': {
        const v = p.grabVictim;
        if (!v || v.dead) { p.grabVictim = null; p.setState('idle'); break; }
        if (jFresh(inp) || kFresh(inp)) {
          const dirHeld = inp.left || inp.right || inp.up || inp.down;
          // direction + J throw takes priority over neutral-J pummel
          if (jFresh(inp) && (inp.left || inp.right)) { consumeAttack(inp); this.doThrow(); break; }
          if (jFresh(inp) && dirHeld) { consumeAttack(inp); this.doThrow(); break; }
          if (jFresh(inp)) { consumeAttack(inp); this.doPummel(); break; }
          if (kFresh(inp)) consumeJump(inp);
        }
        if (p.tState > 3.2) { // victim breaks free
          if (v) { v.grabbedBy = null; v.setState('idle'); }
          p.grabVictim = null; p.setState('idle');
        }
        break;
      }
      case 'pummel': {
        p.attackT += dt;
        p.tryMelee(this.foes as Fighter[], (a, d, id) => this.onPlayerHitsFoe(a, d, id));
        if (p.attackT > 0.3) {
          p.setState('hold');
          if (p.grabVictim && p.pummels >= 3) { consumeAttack(this.pad); this.doThrow(); }
        }
        break;
      }
      case 'special': {
        p.attackT += dt;
        p.tryMelee(this.foes as Fighter[], (a, d, id) => this.onPlayerHitsFoe(a, d, id));
        this.hitProps(p);
        const def = ATTACKS.g_special;
        if (p.attackT >= def.startup + def.active + def.recover) p.setState('idle');
        break;
      }
      case 'hit': {
        p.x += p.vx * dt; p.vx *= (1 - 6 * dt);
        if (p.tState > 0.28) p.setState('idle');
        break;
      }
      case 'knockdown': {
        p.x += p.vx * dt; p.z += p.vz * dt; p.vz -= WORLD.gravity * dt;
        if (p.z <= 0 && p.vz < 0) { p.z = 0; p.setState('down'); p.downT = 0; this.shake = Math.max(this.shake, 0.18); audio.heavy(); }
        break;
      }
      case 'down': {
        p.downT += dt;
        if (p.downT > 0.9) { p.setState('wakeup'); p.wakeProtT = 1.2; }
        break;
      }
      case 'wakeup': case 'recover': case 'guard': {
        if (p.tState > 0.3) p.setState('idle');
        break;
      }
    }
    // fire damage is authoritative in stepHazards (0.5s tick) — no double-dip here.
  }
  lockedX0() { return this.locked ? ARCADE[this.deckIndex].x0 + 30 : ARCADE[this.deckIndex].x0 + 10; }
  lockedX1() { return this.locked ? ARCADE[this.deckIndex].x1 - 30 : ARCADE[this.deckIndex].x1 - 10; }
  grabCandidate(): Fighter | null {
    const p = this.player;
    for (const f of this.foes) {
      if (f.dead || f.grabbedBy) continue;
      if (!f.vulnerableToGrab) continue;
      if (f.state === 'down' || f.state === 'knockdown' || f.state === 'thrown') continue;
      if (Math.abs(f.x - p.x) < PLAYER.grabRangeX + 14 && Math.abs(f.y - p.y) < PLAYER.grabRangeY + 8 && Math.abs(f.z - p.z) < 60) {
        if ((f.x - p.x) * p.facing > -10) return f;
      }
    }
    return null;
  }
  startHold(v: Fighter) {
    const p = this.player;
    if (v.role === 'brute' || v.role === 'yujin') { this.floatText(v.x, v.y - 150, 'RESIST!', '#ff6a5a', 20); audio.block(); return; }
    v.grabbedBy = p; v.setState('grabbed'); v.slotAttacking = false;
    p.grabVictim = v; p.pummels = 0; p.setState('hold'); p.facing = v.x >= p.x ? 1 : -1;
    audio.grab();
  }
  doPummel() {
    const p = this.player;
    if (!p.grabVictim) return;
    p.pummels++;
    p.setState('pummel'); p.attackId = 'g_pummel'; p.attackT = 0; p.struck.clear();
    p.facing = p.grabVictim.x >= p.x ? 1 : -1;
    audio.swing();
  }
  doThrow() {
    const p = this.player;
    const v = p.grabVictim;
    if (!v) { p.setState('idle'); return; }
    p.setState('attack'); p.attackId = 'g_throw'; p.attackT = 0; p.struck.clear();
    v.grabbedBy = null;
    // the victim itself takes throw damage (Warriors-of-Fate style); the flying body then hits others
    v.hp -= 10;
    v.setState('thrown'); v.thrownVX = p.facing * 640; v.vx = v.thrownVX; v.vz = 180; v.z = Math.max(v.z, 10);
    v.lastHitBy = 'player';
    if (v.hp <= 0) v.hp = 1; // victim falls on landing; kill credit comes from landing/impacts
    p.grabVictim = null;
    p.facing = v.x >= p.x ? 1 : -1;
    this.dust(p.x + p.facing * 20, p.y, 0.8);
    audio.swing();
  }
  startChain(step: number) {
    const p = this.player;
    p.comboStep = step;
    const ids = ['g1_jab', 'g2_slash', 'g3_rising', 'g4_heavy'];
    this.startAttack(ids[step]);
  }
  startAttack(id: string) {
    const p = this.player;
    p.setState('attack'); p.attackId = id; p.attackT = 0; p.struck.clear();
    p.chainQueued = false; p.chainHit = false;
    audio.swing();
  }
  startSpecial() {
    const p = this.player;
    // resolve chord: both consumed; short invuln; whiff recovery; HP cost only once on connect
    consumeChord(this.pad);
    p.setState('special'); p.attackId = 'g_special'; p.attackT = 0; p.struck.clear();
    p.invulnT = 0.45; p.chainHit = false;
    p.resetSpecialFlags();
    audio.swing();
  }
  onPlayerHitsFoe(atk: Fighter, def: Fighter, attackId: string) {
    const spec = ATTACKS[attackId];
    if (!spec) return;
    const heavy = attackId === 'g4_heavy' || attackId === 'g_special' || attackId === 'g_throw' || attackId === 'g_dash';
    const before = def.hp;
    const interrupted = def.applyDamage(spec.damage, spec.knockX, !!spec.knockdown, atk.x, heavy);
    void before;
    atk.chainHit = true;
    if (attackId === 'g_special') (atk as unknown as { specialHit: boolean }).specialHit = true;
    // hit-stop + shake + spark
    this.hitstop = Math.max(this.hitstop, spec.hitstop * 0.7);
    this.shake = Math.max(this.shake, heavy ? 0.22 : 0.08);
    this.spark(def.x, def.y - 90, heavy ? 1.3 : 1);
    if (attackId === 'g_special') audio.heavy(); else if (heavy) audio.heavy(); else audio.hit();
    // thrown body hits others (Line Breaker)
    if (def.state === 'thrown' || attackId === 'g_throw') {
      // mark throw-through counted in stepFoes collision
    }
    if (def.role === 'yujin') {
      this.bossPunishWindow = 1.2;
      const evts = this.bossPhases.update(def.hp, def.maxHP);
      for (const e of evts) {
        if (e === 'reinforce') {
          this.floatText(def.x, def.y - 190, '于禁 signals reinforcements!', '#ffb3a0', 22);
          audio.volley();
          this.spawnFoe('sword', 'right', 0.4); this.spawnFoe('spear', 'right', 0.6);
          def.setState('volley'); def.vollyT = 0; def.vollyGuard = 1.2;
        }
        if (e === 'double-charge') { this.floatText(def.x, def.y - 190, '于禁 enraged — double charge!', '#ff6a5a', 22); audio.roar(); }
      }
      // guard burst anti-stunlock: after 4 quick hits, burst with tell
      this.bossHitTally++;
      if (this.bossHitTally >= 4 && def.state !== 'guard') {
        this.bossHitTally = 0;
        def.setState('guard'); def.aiT = 0;
        this.floatText(def.x, def.y - 170, 'Guard burst!', '#9fd8ff', 20);
        audio.block();
      }
    }
    // combo + score on defeat
    if (def.hp <= 0 && !def.dead) {
      this.killFoe(def, attackId);
    } else {
      // chip score for clean boss punish
      if (def.role === 'yujin' && this.bossPunishWindow > 0 && (attackId === 'g4_heavy' || attackId === 'g_special' || attackId === 'g_dash')) {
        if (addScore(this.stats, 'cleanPunish', { onceKey: `punish-${def.hp}` })) { this.floatText(def.x, def.y - 160, '+150 Clean punish!', '#9fd8ff', 18); this.stats.bossPunishes++; this.bonusPoints += SCORE_TABLE.cleanPunish; }
      }
    }
    // special HP cost once if it connects (even vs group) — leave at least 1 HP
    const fa = atk as unknown as { specialHit: boolean; specialCost: boolean };
    if (attackId === 'g_special' && fa.specialHit && !fa.specialCost) {
      fa.specialCost = true;
      atk.hp = specialHpCost(atk.hp, true, PLAYER.specialCostOnHit);
      this.floatText(atk.x, atk.y - 160, `-${PLAYER.specialCostOnHit} 青龍`, '#9fd8ff', 16);
    }
    this.lastVictimText = `${this.foeName(def)} ${Math.max(0, Math.ceil(def.hp))}/${def.maxHP}`;
  }
  foeName(f: Fighter): string {
    return f.role === 'sword' ? 'Sword Soldier 刀兵' : f.role === 'spear' ? 'Spearman 槍兵' : f.role === 'archer' ? 'Archer 弓兵' : f.role === 'brute' ? 'Brute 力士' : f.role === 'yujin' ? 'YU JIN 于禁' : 'Foe';
  }
  spark(x: number, y: number, s = 1) {
    const sp = this.add.image(x, y, 'fx_spark').setDepth(44).setScale(s).setAngle(this.rng() * 90);
    this.tweens.add({ targets: sp, alpha: 0, scale: s * 1.6, duration: 180, onComplete: () => sp.destroy() });
    const arc = this.add.image(x, y + 10, 'fx_arc').setDepth(43).setScale(s).setAlpha(0.9);
    arc.setFlipX(this.rng() < 0.5);
    this.tweens.add({ targets: arc, alpha: 0, duration: 200, onComplete: () => arc.destroy() });
  }
  dust(x: number, y: number, s = 0.8) {
    if (!this.textures.exists('fx_dust')) return;
    const d = this.add.image(x, y + 4, 'fx_dust').setDepth(6).setScale(s).setAlpha(0.8);
    this.tweens.add({ targets: d, alpha: 0, x: x + 10, duration: 320, onComplete: () => d.destroy() });
  }
  killFoe(def: Fighter, attackId: string) {
    def.dead = true; def.deadT = 0;
    def.vx = def.facing * 60;
    if (def.grabbedBy) { def.grabbedBy = null; }
    if (this.player.grabVictim === def) this.player.grabVictim = null;
    const key = def.role === 'yujin' ? 'yujin' : def.role;
    addScore(this.stats, key);
    this.floatText(def.x, def.y - 160, `+${SCORE_TABLE[key] ?? 100}`, '#ffe27a', 20);
    // barrel double-defeat medal check handled in explodeBarrel; throw-through checked in thrown collisions
    if (def.role === 'yujin') { audio.victory(); }
  }
  hitProps(atk: Fighter) {
    for (const pr of this.props) {
      if (pr.taken || pr.hp === undefined) continue;
      const ok = beltHits({ ax: atk.x, ay: atk.y, az: atk.z, facing: atk.facing, attackId: atk.attackId!, tx: pr.x, ty: pr.y, tz: 0 });
      if (!ok) continue;
      pr.hp -= ATTACKS[atk.attackId!]?.damage ?? 10;
      this.spark(pr.x, pr.y - 40, 0.8);
      if (pr.hp <= 0) {
        pr.taken = true; pr.sprite.destroy();
        if (pr.kind === 'barrel') this.explodeBarrel(pr.x, pr.y);
        else { this.floatText(pr.x, pr.y - 60, 'Smashed!', '#e8dcc0', 16); audio.hit(); this.addProp('bun', pr.x, pr.y); }
      }
    }
  }
  explodeBarrel(x: number, y: number) {
    audio.explosion();
    this.shake = 0.4; this.hitstop = Math.max(this.hitstop, 0.1);
    const boom = this.add.circle(x, y - 30, 90, 0xff7a2a, 0.55).setDepth(42);
    this.tweens.add({ targets: boom, alpha: 0, scale: 1.6, duration: 350, onComplete: () => boom.destroy() });
    let foeDown = 0;
    for (const f of [...this.foes]) {
      if (f.dead) continue;
      if (Math.abs(f.x - x) < 110 && Math.abs(f.y - y) < 70) {
        const wasAlive = f.hp;
        f.applyDamage(ATTACKS.barrel.damage, ATTACKS.barrel.knockX, true, x - 10, true);
        void wasAlive;
        if (f.hp <= 0 && !f.dead) { this.killFoe(f, 'barrel'); foeDown++; }
        else if (!f.dead) { f.setState('knockdown'); f.vz = 280; }
      }
    }
    const p = this.player;
    if (Math.abs(p.x - x) < 110 && Math.abs(p.y - y) < 70 && p.invulnT <= 0 && p.state !== 'down') {
      p.hp -= 14; this.floatText(p.x, p.y - 150, '-14 oil fire!', '#ff8a7a', 18);
      if (p.hp <= 0) { p.hp = 0; }
      else { p.setState('hit'); }
      audio.hit();
    }
    if (foeDown >= 2 && !this.medals.deckTactician) {
      this.medals.deckTactician = true;
      if (addScore(this.stats, 'barrelDouble', { onceKey: 'barrel-double' })) this.bonusPoints += SCORE_TABLE.barrelDouble;
      this.floatText(x, y - 140, 'MEDAL: Deck Tactician!', '#9fd8ff', 22);
      audio.victory();
    }
    // chain nearby barrels
    for (const pr of this.props) {
      if (!pr.taken && pr.kind === 'barrel' && Math.abs(pr.x - x) < 130 && Math.abs(pr.y - y) < 80) {
        pr.taken = true; pr.sprite.destroy();
        this.time.delayedCall(120, () => this.explodeBarrel(pr.x, pr.y));
      }
    }
  }
  attackerBudget(): { melee: number; ranged: number } {
    let melee = 0, ranged = 0;
    for (const f of this.foes) {
      if (f.dead || !f.slotAttacking) continue;
      if (f.role === 'archer') ranged++; else melee++;
    }
    return { melee, ranged };
  }
  stepFoes(dt: number) {
    const p = this.player;
    for (let i = this.foes.length - 1; i >= 0; i--) {
      const f = this.foes[i];
      f.tState += dt; f.aiT += dt;
      if (f.invulnT > 0) f.invulnT -= dt;
      if (f.wakeProtT > 0) f.wakeProtT -= dt;
      if (f.hitstopT > 0) { f.hitstopT -= dt; continue; }
      if (f.grabbedBy) { continue; } // positioned by holder
      // thrown body physics + hits others (Line Breaker)
      if (f.state === 'thrown') {
        f.x += f.vx * dt; f.z += f.vz * dt; f.vz -= WORLD.gravity * dt;
        let hits = (f as unknown as { throwHits?: number }).throwHits ?? 0;
        for (const o of this.foes) {
          if (o === f || o.dead || o.grabbedBy) continue;
          if (Math.abs(o.x - f.x) < 46 && Math.abs(o.y - f.y) < 30 && Math.abs(o.z - f.z) < 70) {
            if (!(f.struck.has(o.id))) {
              f.struck.add(o.id);
              o.applyDamage(16, 420, true, f.x - f.vx * 0.01, true);
              hits++;
              (f as unknown as { throwHits?: number }).throwHits = hits;
              this.spark(o.x, o.y - 90, 1.1); audio.heavy();
              if (o.hp <= 0 && !o.dead) this.killFoe(o, 'g_throw');
              if (hits === 2 && !this.medals.lineBreaker) {
                this.medals.lineBreaker = true;
                if (addScore(this.stats, 'throwThrough', { onceKey: 'throw-through' })) { this.bonusPoints += SCORE_TABLE.throwThrough; this.throwThroughCount += 2; }
                this.floatText(f.x, f.y - 170, 'MEDAL: Line Breaker!', '#9fd8ff', 22);
                audio.victory();
              } else if (hits >= 1) {
                if (addScore(this.stats, 'throwThrough', { onceKey: `throw-${o.id}` })) { this.bonusPoints += SCORE_TABLE.throwThrough; this.throwThroughCount++; }
                this.floatText(o.x, o.y - 150, 'Throw-through!', '#ffe27a', 17);
              }
            }
          }
        }
        if (f.z <= 0 && f.vz < 0) {
          f.z = 0;
          if (f.hp <= 0 && !f.dead) this.killFoe(f, 'g_throw');
          else if (!f.dead) { f.setState('down'); f.downT = 0; }
          (f as unknown as { throwHits?: number }).throwHits = 0;
          f.struck.clear();
        }
        continue;
      }
      // gravity for knocked bodies
      if (f.state === 'knockdown') {
        f.x += f.vx * dt; f.z += f.vz * dt; f.vz -= WORLD.gravity * dt;
        f.vx *= (1 - 1.5 * dt);
        if (f.z <= 0 && f.vz < 0) {
          f.z = 0;
          if (f.hp <= 0 && !f.dead) { this.killFoe(f, 'knock'); f.setState('down'); f.downT = 0; }
          else { f.setState('down'); f.downT = 0; this.shake = Math.max(this.shake, 0.1); }
        }
        continue;
      }
      if (f.state === 'down') {
        f.downT += dt; f.deadT += f.dead ? dt : 0;
        if (f.dead) {
          if (f.deadT > 2.2) { f.sprite.destroy(); f.shadow.destroy(); this.foes.splice(i, 1); }
          continue;
        }
        if (f.downT > 1.0) { f.setState('wakeup'); f.wakeProtT = 0.8; }
        continue;
      }
      if (f.state === 'wakeup' || f.state === 'recover') { if (f.tState > 0.4) f.setState('idle'); continue; }
      if (f.state === 'hit') {
        f.x += f.vx * dt; f.vx *= (1 - 6 * dt);
        if (f.tState > 0.3) f.setState('idle');
        continue;
      }
      if (f.dead) { f.deadT += dt; if (f.deadT > 2.2) { f.sprite.destroy(); f.shadow.destroy(); this.foes.splice(i, 1); } continue; }
      // Boss handled separately (but kept in foes list for melee targeting)
      if (f.role === 'yujin') continue;
      // ---- role AI ----
      const budget = this.attackerBudget();
      const dx = p.x - f.x, dy = p.y - f.y;
      const adx = Math.abs(dx), ady = Math.abs(dy);
      const dirTo: 1 | -1 = dx >= 0 ? 1 : -1;
      if (f.state === 'attack') {
        f.attackT += dt;
        const id = f.attackId!;
        const def = ATTACKS[id];
        if (def && f.attackT >= def.startup && f.attackT <= def.startup + def.active) {
          if (!(f.struck.has(p.id))) {
            const ok = beltHits({ ax: f.x, ay: f.y, az: f.z, facing: f.facing, attackId: id, tx: p.x, ty: p.y, tz: p.z });
            if (ok && p.invulnT <= 0 && p.wakeProtT <= 0 && p.state !== 'down' && p.state !== 'knockdown' && p.state !== 'defeat') {
              f.struck.add(p.id);
              const wasHold = p.grabVictim;
              p.hp -= def.damage;
              this.floatText(p.x, p.y - 150, `-${def.damage}`, '#ff8a7a', 18);
              audio.hit();
              this.shake = Math.max(this.shake, 0.1);
              this.stats.combo = 0;
              if (this.deckIndex === 5) this.steadyNerveViolated = true;
              if (p.grabVictim) { p.grabVictim.grabbedBy = null; p.grabVictim.setState('idle'); p.grabVictim = null; void wasHold; }
              if (p.hp <= 0) { p.hp = 0; }
              else if (def.knockdown) { p.setState('knockdown'); p.vx = (p.x >= f.x ? 1 : -1) * def.knockX; p.vz = 300; }
              else { p.setState('hit'); p.vx = (p.x >= f.x ? 1 : -1) * def.knockX * 0.6; }
            }
          }
        }
        if (def && f.attackT >= def.startup + def.active + def.recover) {
          f.slotAttacking = false;
          f.armor = false;
          f.setState('recover');
        }
        continue;
      }
      if (f.state === 'aim') {
        f.facing = f.x > p.x ? -1 : 1;
        f.aimY = p.y;
        if (f.tState > 1.1) {
          // release along indicated lane
          this.fireArrow(f.x + f.facing * 20, f.y - 92, f.facing * 460, false, 8);
          audio.arrow();
          f.slotAttacking = false; f.setState('recover');
        }
        continue;
      }
      // approach / position; suspend new attacks vs downed player
      const playerDown = p.state === 'down' || p.state === 'knockdown' || p.state === 'defeat';
      f.thinkT -= dt;
      const wantMelee = f.role !== 'archer';
      const canAttack = wantMelee ? budget.melee < 2 : budget.ranged < 1;
      if (!playerDown && f.thinkT <= 0) {
        const jr = this.rng();
        if (f.role === 'sword' && adx < 70 && ady < 22 && canAttack) {
          f.facing = dirTo; f.setState('attack'); f.attackId = 'sword_cut'; f.attackT = 0; f.struck.clear(); f.slotAttacking = true; f.thinkT = 1 + jr; audio.swing();
        } else if (f.role === 'spear' && adx < 125 && adx > 40 && ady < 16 && canAttack) {
          f.facing = dirTo; f.setState('attack'); f.attackId = 'spear_thrust'; f.attackT = 0; f.struck.clear(); f.slotAttacking = true; f.thinkT = 1.4 + jr;
        } else if (f.role === 'brute' && adx < 105 && ady < 34 && canAttack) {
          f.facing = dirTo; f.setState('attack'); f.attackId = 'brute_swing'; f.attackT = 0; f.struck.clear(); f.slotAttacking = true; f.armor = true; f.thinkT = 1.8 + jr; audio.roar();
        } else if (f.role === 'archer' && adx > 240 && adx < 520 && canAttack) {
          f.setState('aim'); f.tState = 0; f.slotAttacking = true; f.thinkT = 2 + jr;
        } else if (f.role === 'archer' && adx <= 240) {
          // reposition away
          f.facing = dirTo;
        } else {
          f.thinkT = 0.25 + jr * 0.4;
        }
      }
      // movement toward player lane/x
      let mvx = 0, mvy = 0;
      const spd = f.role === 'brute' ? 95 : f.role === 'archer' ? 130 : 150;
      if (f.state === 'idle' || f.state === 'walk' || f.state === 'recover') {
        if (f.role === 'archer') {
          if (adx < 260) mvx = -dirTo * spd;
          else if (adx > 420) mvx = dirTo * spd;
          if (ady > 12) mvy = Math.sign(dy) * spd * 0.7;
        } else {
          const reach = f.role === 'spear' ? 100 : f.role === 'brute' ? 88 : 58;
          if (adx > reach) mvx = dirTo * spd;
          if (ady > 10) mvy = Math.sign(dy) * spd * 0.7;
          // sidestep on narrow bridge: drift y to open lane
          if (this.deckIndex === 1 && ady < 8 && Math.abs(mvx) < 1) mvy = (f.y > 525 ? -1 : 1) * spd * 0.5;
        }
        if (Math.abs(mvx) > 1 || Math.abs(mvy) > 1) {
          f.setState('walk');
          if (mvx !== 0) f.facing = mvx > 0 ? 1 : -1;
        } else if (f.state === 'walk') f.setState('idle');
        f.x += mvx * dt; f.y += mvy * dt;
        f.y = Phaser.Math.Clamp(f.y, WORLD.laneTop, WORLD.laneBottom);
        const deck = ARCADE[this.deckIndex];
        f.x = Phaser.Math.Clamp(f.x, deck.x0 + 20, deck.x1 - 20);
      }
      if (f.state === 'recover' && f.tState > 0.35) f.setState('idle');
    }
  }
  fireArrow(x: number, y: number, vx: number, fromPlayer: boolean, dmg: number) {
    const s = this.add.image(x, y, 'fx_arrow').setDepth(30);
    s.setFlipX(vx < 0);
    this.arrows.push({ x, y, vx, sprite: s, fromPlayer, life: 2.2, dmg });
  }
  stepBoss(dt: number) {
    const b = this.boss;
    if (!b || b.dead) {
      if (b && b.dead) {
        b.deadT += dt;
        b.tState += dt;
        if (b.state !== 'down') { b.setState('down'); }
      }
      return;
    }
    const p = this.player;
    b.tState += dt; b.aiT += dt;
    if (b.invulnT > 0) b.invulnT -= dt;
    if (b.hitstopT > 0) { b.hitstopT -= dt; return; }
    if ((b.state as string) === 'thrown' || (b.state as string) === 'knockdown' || (b.state as string) === 'down') {
      // boss resists launch: quick recover
      if (b.state === 'knockdown') { b.z += b.vz * dt; b.vz -= WORLD.gravity * dt; b.x += b.vx * dt; b.vx *= (1 - 2 * dt); if (b.z <= 0 && b.vz < 0) { b.z = 0; b.setState('wakeup'); } return; }
      if (b.state === 'down') { b.downT += dt; if (b.downT > 0.7) { b.setState('wakeup'); b.wakeProtT = 0.6; } return; }
      if (b.state === 'wakeup' && b.tState > 0.4) { b.setState('idle'); return; }
      return;
    }
    if (b.state === 'hit') { b.x += b.vx * dt; b.vx *= (1 - 6 * dt); if (b.tState > 0.26) b.setState('idle'); return; }
    if (b.state === 'guard') {
      // burst: damage nearby player once, then recover
      if (b.tState > 0.35 && b.tState < 0.55 && Math.abs(p.x - b.x) < 120 && Math.abs(p.y - b.y) < 50 && p.invulnT <= 0 && p.state !== 'down') {
        p.hp -= 8; audio.hit(); this.floatText(p.x, p.y - 150, '-8 burst', '#ff8a7a', 17);
        p.setState('hit'); p.vx = (p.x >= b.x ? 1 : -1) * 260;
        this.stats.combo = 0;
      }
      if (b.tState > 0.7) b.setState('recover');
      return;
    }
    if (b.state === 'wakeup' || b.state === 'recover') { if (b.tState > 0.45) b.setState('idle'); return; }
    if ((b as unknown as { vollyGuard?: number }).vollyGuard) {
      (b as unknown as { vollyGuard?: number }).vollyGuard! -= dt;
      if ((b as unknown as { vollyGuard?: number }).vollyGuard! <= 0) (b as unknown as { vollyGuard?: number }).vollyGuard = 0;
    }
    const frac = b.hp / b.maxHP;
    const pool = frac > 0.6 ? ['sabre', 'charge'] : frac > 0.3 ? ['sabre', 'charge', 'volley', 'leap'] : ['sabre', 'charge', 'double', 'volley', 'leap'];
    if (b.state === 'attack' || b.state === 'charge' || b.state === 'volley') {
      b.attackT += dt;
      const id = b.attackId;
      if (b.state === 'charge') {
        // lane-locked charge across arena
        b.x += b.facing * 560 * dt;
        if (!(b.struck.has(p.id)) && Math.abs(p.x - b.x) < 60 && Math.abs(p.y - b.y) < 28 && p.invulnT <= 0 && p.state !== 'down' && p.state !== 'knockdown') {
          b.struck.add(p.id);
          p.hp -= ATTACKS.yujin_charge.damage;
          this.floatText(p.x, p.y - 150, `-${ATTACKS.yujin_charge.damage}`, '#ff8a7a', 18);
          audio.heavy(); this.shake = 0.25; this.stats.combo = 0;
          if (this.deckIndex === 5) this.steadyNerveViolated = true;
          if (p.hp <= 0) p.hp = 0; else { p.setState('knockdown'); p.vx = b.facing * 420; p.vz = 300; }
        }
        const deck = ARCADE[5];
        const hitEdge = b.facing === 1 ? b.x >= deck.x1 - 60 : b.x <= deck.x0 + 60;
        const dur = (b as unknown as { chargeN?: number }).chargeN === 2 ? 1.15 : 0.85;
        if (b.attackT > dur || hitEdge) {
          // turn for second pass if double
          if ((b as unknown as { chargeN?: number }).chargeN === 2 && !(b as unknown as { turned?: boolean }).turned) {
            (b as unknown as { turned?: boolean }).turned = true;
            b.facing = (b.facing === 1 ? -1 : 1) as 1 | -1;
            b.attackT = 0; b.struck.clear();
            this.floatText(b.x, b.y - 180, 'Turn!', '#ffe27a', 18);
          } else {
            b.setState('recover'); (b as unknown as { chargeN?: number }).chargeN = 0; (b as unknown as { turned?: boolean }).turned = false;
          }
        }
        return;
      }
      if (b.state === 'volley') {
        if (b.attackT > 0.6 && !(b as unknown as { volleyFired?: boolean }).volleyFired) {
          (b as unknown as { volleyFired?: boolean }).volleyFired = true;
          audio.volley();
          // marked arrow volley: 3 lanes
          for (let k = -1; k <= 1; k++) {
            const vy = Phaser.Math.Clamp(p.y + k * 46, WORLD.laneTop, WORLD.laneBottom);
            const warn = this.add.image(b.x, vy + 20, 'fx_warn').setDepth(5).setScale(1.4, 0.7);
            this.volleys.push({ x: b.x, y: vy, w: 120, t: 0.7, gfx: warn });
          }
        }
        if (b.attackT > 1.1) { b.setState('recover'); (b as unknown as { volleyFired?: boolean }).volleyFired = false; }
        return;
      }
      if (id && (id === 'yujin_s1' || id === 'yujin_s2' || id === 'yujin_leap')) {
        const def = ATTACKS[id];
        if (id === 'yujin_leap' && b.attackT < def.startup) {
          // leap approach: rise then slam toward player
          if (b.attackT < 0.25) { b.z += 500 * dt; }
          else { b.x += (p.x - b.x) * 2.2 * dt; b.z = Math.max(0, b.z - 700 * dt); }
        }
        if (def && b.attackT >= def.startup && b.attackT <= def.startup + def.active && !b.struck.has(p.id)) {
          const ok = beltHits({ ax: b.x, ay: b.y, az: b.z, facing: b.facing, attackId: id, tx: p.x, ty: p.y, tz: p.z });
          if (ok && p.invulnT <= 0 && p.wakeProtT <= 0 && p.state !== 'down' && p.state !== 'knockdown') {
            b.struck.add(p.id);
            p.hp -= def.damage;
            this.floatText(p.x, p.y - 150, `-${def.damage}`, '#ff8a7a', 18);
            audio.hit(); this.shake = 0.15; this.stats.combo = 0;
            if (this.deckIndex === 5) this.steadyNerveViolated = true;
            if (p.hp <= 0) p.hp = 0;
            else if (def.knockdown) { p.setState('knockdown'); p.vx = (p.x >= b.x ? 1 : -1) * def.knockX; p.vz = 300; }
            else { p.setState('hit'); p.vx = (p.x >= b.x ? 1 : -1) * def.knockX * 0.6; }
          }
        }
        if (def && b.attackT >= def.startup + def.active + def.recover) {
          if (id === 'yujin_s1') { b.setState('attack'); b.attackId = 'yujin_s2'; b.attackT = 0; b.struck.clear(); }
          else { b.setState('recover'); if (this.bossPunishWindow > 0 && b.tState < 1) { /* punish window consumed */ } }
        }
        return;
      }
      b.setState('recover');
      return;
    }
    // decision
    b.thinkT = b.thinkT ?? 0;
    const bAny = b as unknown as { thinkT: number };
    bAny.thinkT -= dt;
    if (bAny.thinkT > 0) {
      // drift toward player lane
      const dy = p.y - b.y;
      if (Math.abs(dy) > 10) { b.y += Math.sign(dy) * 90 * dt; b.setState('walk'); }
      else if (b.state === 'walk') b.setState('idle');
      return;
    }
    if (p.state === 'down' || p.state === 'knockdown') { bAny.thinkT = 0.4; return; }
    const budget = this.attackerBudget();
    if (budget.melee >= 2) { bAny.thinkT = 0.5; return; }
    const adx = Math.abs(p.x - b.x), ady = Math.abs(p.y - b.y);
    let cand = 'sabre';
    if (adx > 260) cand = this.rng() < 0.55 ? 'charge' : (frac <= 0.6 ? 'leap' : 'sabre');
    else if (adx < 110 && ady < 30) cand = 'sabre';
    else if (frac <= 0.6 && this.rng() < 0.25) cand = 'volley';
    else if (ady > 40) cand = 'leap';
    cand = nextBossPattern(this.bossHistory, cand, pool);
    this.bossHistory.push(cand);
    if (this.bossHistory.length > 6) this.bossHistory.shift();
    b.facing = p.x >= b.x ? 1 : -1;
    b.slotAttacking = true;
    if (cand === 'sabre') { b.setState('attack'); b.attackId = 'yujin_s1'; b.attackT = 0; b.struck.clear(); }
    else if (cand === 'charge' || cand === 'double') {
      b.setState('charge'); b.attackId = 'yujin_charge'; b.attackT = 0; b.struck.clear();
      (b as unknown as { chargeN?: number }).chargeN = cand === 'double' ? 2 : 1;
      (b as unknown as { turned?: boolean }).turned = false;
      this.floatText(b.x, b.y - 180, cand === 'double' ? 'Double charge!!' : 'Charge!', '#ff6a5a', 20);
      audio.roar();
    } else if (cand === 'volley') { b.setState('volley'); b.attackId = 'volley'; b.attackT = 0; b.facing = p.x >= b.x ? 1 : -1; this.floatText(b.x, b.y - 180, 'Volley!', '#ffb3a0', 20); }
    else if (cand === 'leap') { b.setState('attack'); b.attackId = 'yujin_leap'; b.attackT = 0; b.struck.clear(); this.floatText(b.x, b.y - 180, 'Leap!', '#ffb3a0', 18); }
    bAny.thinkT = 0.8 + this.rng() * 0.7;
    b.slotAttacking = false;
    if (cand !== 'charge' && cand !== 'double') b.slotAttacking = true;
    // charge counts as melee slot during travel; release after
    if (cand === 'charge' || cand === 'double') b.slotAttacking = true;
  }
  stepProjectiles(dt: number) {
    const p = this.player;
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const a = this.arrows[i];
      a.life -= dt; a.x += a.vx * dt;
      a.sprite.setPosition(a.x, a.y);
      let dead = a.life <= 0 || a.x < ARCADE[this.deckIndex].x0 - 80 || a.x > ARCADE[this.deckIndex].x1 + 80;
      if (!a.fromPlayer && !dead) {
        // arrow flies at torso height (spawned at f.y-92): compare against player torso
        const torsoY = p.y - 80;
        if (Math.abs(p.x - a.x) < 24 && Math.abs(torsoY - a.y) < 46 && p.z < 90 && p.invulnT <= 0 && p.wakeProtT <= 0 && p.state !== 'down' && p.state !== 'knockdown') {
          p.hp -= a.dmg;
          this.floatText(p.x, p.y - 150, `-${a.dmg}`, '#ff8a7a', 17);
          audio.hit(); this.stats.combo = 0;
          if (this.deckIndex === 5) this.steadyNerveViolated = true;
          if (p.hp <= 0) p.hp = 0; else p.setState('hit');
          dead = true;
        }
      }
      if (dead) { a.sprite.destroy(); this.arrows.splice(i, 1); }
    }
    for (let i = this.volleys.length - 1; i >= 0; i--) {
      const v = this.volleys[i];
      v.t -= dt;
      v.gfx.setAlpha(0.4 + 0.6 * Math.abs(Math.sin(this.time.now * 0.02)));
      if (v.t <= 0) {
        v.gfx.destroy();
        // arrows rain in lane
        for (let k = 0; k < 3; k++) this.fireArrow(v.x - 60 + k * 60, v.y - 200, 0, false, 10);
        // direct check
        if (Math.abs(p.y - v.y) < 34 && Math.abs(p.x - v.x) < 90 && p.invulnT <= 0) {
          p.hp -= 10; this.floatText(p.x, p.y - 150, '-10 volley', '#ff8a7a', 17); audio.hit(); this.stats.combo = 0;
          if (this.deckIndex === 5) this.steadyNerveViolated = true;
          if (p.hp > 0) p.setState('hit'); else p.hp = 0;
        }
        // foes also hit (fair)
        for (const f of this.foes) {
          if (f.dead || f.role === 'yujin') continue;
          if (Math.abs(f.y - v.y) < 34 && Math.abs(f.x - v.x) < 90) {
            f.applyDamage(12, 200, false, v.x - 20, false);
            if (f.hp <= 0 && !f.dead) this.killFoe(f, 'volley');
          }
        }
        this.volleys.splice(i, 1);
      }
    }
  }
  stepHazards(dt: number) {
    // mast: warn then fall
    for (const m of this.masts) {
      if (m.state === 'done') continue;
      m.t -= dt;
      if (m.state === 'idle' && m.t <= 1.2) { m.state = 'warn'; m.warn.setVisible(true); audio.mastCrack(); }
      if ((m.state === 'warn' || m.state === 'idle') && m.t <= 0) {
        m.state = 'fall'; m.t = 0.15; m.warn.setVisible(false);
        audio.explosion(); this.shake = 0.4;
        const boom = this.add.circle(m.x, m.y, 110, 0xff7a2a, 0.5).setDepth(42);
        this.tweens.add({ targets: boom, alpha: 0, scale: 1.5, duration: 400, onComplete: () => boom.destroy() });
        for (const f of [...this.foes, this.player]) {
          if ((f as Fighter).dead) continue;
          const ff = f as Fighter;
          if (Math.abs(ff.x - m.x) < 120 && Math.abs(ff.y - m.y) < 90) {
            if (ff.side === 'player') {
              if (ff.invulnT > 0 || ff.state === 'down') continue;
              ff.hp -= 20; this.floatText(ff.x, ff.y - 150, '-20 mast!', '#ff8a7a', 18); audio.heavy();
              if (ff.hp <= 0) ff.hp = 0; else { ff.setState('knockdown'); ff.vx = (ff.x >= m.x ? 1 : -1) * 320; ff.vz = 300; }
            } else {
              ff.applyDamage(26, 380, true, m.x - 10, true);
              if (ff.hp <= 0 && !ff.dead) this.killFoe(ff, 'mast');
            }
          }
        }
        m.state = 'done';
      }
    }
    // fire flicker + damage tick
    for (const f of this.fires) {
      f.tick += dt;
      f.sprite.setScale((f.w / 64) * (1 + Math.sin(this.time.now * 0.01 + f.x) * 0.06), 1 + Math.sin(this.time.now * 0.013 + f.x) * 0.08);
      if (f.tick > 0.5) {
        f.tick = 0;
        for (const fo of [...this.foes, this.player]) {
          const ff = fo as Fighter;
          if (ff.dead || !ff.grounded) continue;
          if (Math.abs(ff.x - f.x) < f.w / 2 && Math.abs(ff.y - f.y) < 36) {
            if (ff.side === 'player') {
              if (ff.invulnT > 0 || ff.wakeProtT > 0 || ff.state === 'down' || ff.state === 'knockdown') continue;
              ff.hp -= 4; this.stats.combo = 0;
              if (ff.hp <= 0) { ff.hp = 0; }
            } else {
              if (ff.role === 'yujin') continue;
              ff.hp -= 5;
              if (ff.hp <= 0 && !ff.dead) this.killFoe(ff, 'fire');
            }
          }
        }
      }
    }
  }
  stepProps() {
    const p = this.player;
    for (const pr of this.props) {
      if (pr.taken) continue;
      if (pr.kind === 'bun' || pr.kind === 'chicken' || pr.kind === 'heal') {
        if (Math.abs(p.x - pr.x) < 30 && Math.abs(p.y - pr.y) < 24 && p.hp < p.maxHP && p.state !== 'down') {
          const heal = pr.kind === 'bun' ? 25 : pr.kind === 'chicken' ? 45 : 70;
          p.hp = Math.min(p.maxHP, p.hp + heal);
          pr.taken = true; pr.sprite.destroy();
          this.floatText(p.x, p.y - 150, `+${heal} ${pr.kind === 'bun' ? 'Steamed bun 包子' : pr.kind === 'chicken' ? 'Roast chicken 燒雞' : 'Medicine 金瘡藥'}`, '#7dff9a', 18);
          audio.pickup();
        }
      }
    }
    // advance to next deck when unlocked and player walks past edge
    if (!this.locked && this.deckIndex < 5) {
      const deck = ARCADE[this.deckIndex];
      if (p.x > deck.x1 - 40) {
        if (this.goArrow) this.goArrow.setVisible(false);
        this.enterDeck(this.deckIndex + 1);
      }
    }
  }
  stepCamera(_dt: number) {
    const deck = ARCADE[this.deckIndex];
    const target = Phaser.Math.Clamp(this.player.x - VIEW_W * 0.42, deck.x0 - 40, Math.max(deck.x0 - 40, deck.x1 + 40 - VIEW_W));
    this.camX += (target - this.camX) * 0.12;
    // hard clamp so travel beats read: never show beyond fleet + margin
    this.camX = Phaser.Math.Clamp(this.camX, -40, 3840 - VIEW_W + 40);
    let sx = this.camX, sy = 0;
    // shake capped for readability; strongest feedback reserved for heavy contact
    this.shake = Math.min(this.shake, 0.45);
    if (this.shake > 0) { sx += (this.rng() - 0.5) * 10 * this.shake * 8; sy += (this.rng() - 0.5) * 6 * this.shake * 8; }
    this.cameras.main.setScroll(sx, sy);
    if (this.goArrow && this.goArrow.visible) {
      this.goArrow.setPosition(this.player.x + 200 + Math.sin(this.time.now * 0.006) * 12, this.player.y - 120);
    }
    // parallax
    this.sky.tilePositionX = this.camX * 0.15;
    this.river.tilePositionX = this.camX * 0.45;
  }
  syncSprites(_dt: number) {
    const all = [this.player, ...this.foes];
    for (const f of all) {
      if (!f.sprite) continue;
      // anim
      const a = f.animFor();
      if (a) {
        f.animT += _dt * a.fps;
        const n = a.frames.length;
        let idx = Math.floor(f.animT) % n;
        if (!a.loop && Math.floor(f.animT) >= n) idx = n - 1;
        f.animIdx = idx;
        const key = a.frames[idx];
        if (f.animKey !== key) { f.animKey = key; if (this.textures.exists(key)) f.sprite.setTexture(key); }
      }
      f.sprite.setPosition(f.x, f.y - f.z - 62);
      f.sprite.setFlipX(f.facing < 0);
      f.sprite.setDepth(f.y / 1000 + (f.z > 1 ? 0.05 : 0));
      if (f.flashT > 0) { f.flashT -= _dt; f.sprite.setTintFill(0xffffff); }
      else f.sprite.clearTint();
      if (f.invulnT > 0 && f.side === 'player') f.sprite.setAlpha(0.6 + 0.4 * Math.sin(this.time.now * 0.03));
      else f.sprite.setAlpha(1);
      f.shadow.setPosition(f.x, f.y + 2);
      const shScale = Phaser.Math.Clamp(1 - f.z / 400, 0.3, 1);
      f.shadow.setScale(shScale, shScale).setAlpha(0.34 * shScale + 0.1);
      // aim marker for archers
      if (f.role === 'archer' && f.state === 'aim') {
        f.marker.setVisible(true);
        f.marker.setPosition(f.x + f.facing * 200, f.aimY || f.y);
      } else f.marker.setVisible(false);
    }
    for (const pr of this.props) {
      if (!pr.taken) { pr.sprite.y = pr.y - 14 + Math.sin(this.time.now * 0.004 + pr.x) * 2; }
    }
  }
  drawHud() {
    const p = this.player;
    this.hudHp.clear();
    // HP bar
    this.hudHp.fillStyle(0x000000, 0.55); this.hudHp.fillRect(14, 40, 340, 22);
    this.hudHp.fillStyle(0x7a1a12, 1); this.hudHp.fillRect(16, 42, 336, 18);
    const w = 336 * Phaser.Math.Clamp(p.hp / p.maxHP, 0, 1);
    this.hudHp.fillStyle(p.hp > 30 ? 0x37d67a : 0xff5a4a, 1); this.hudHp.fillRect(16, 42, w, 18);
    this.hudHp.lineStyle(2, 0x000000, 0.8); this.hudHp.strokeRect(14, 40, 340, 22);
    const rank = rankFor(this.stats.score, this.stats.continues, this.time.now - this.stats.startTime);
    this.hudText.setText(`關羽 Guan Yu  HP ${Math.ceil(p.hp)}/${p.maxHP}   Score ${this.stats.score}   Rank ${rank.rank}   Kills ${this.stats.kills}`);
    this.comboText.setText(this.stats.combo >= 3 ? `${this.stats.combo} HITS!` : '');
    this.victimText.setText(this.lastVictimText ? `Last hit: ${this.lastVictimText}` : '');
    const elapsed = Math.max(0, this.time.now - this.stats.startTime);
    const em = Math.floor(elapsed / 60000), es = Math.floor((elapsed % 60000) / 1000);
    this.timerText.setText(`${em}:${String(es).padStart(2, '0')}`);
    const medalPips = `${this.medals.lineBreaker ? '◈' : '◇'}LB ${this.medals.deckTactician ? '◈' : '◇'}DT ${this.medals.steadyNerve ? '◈' : '◇'}SN`;
    this.medalText.setText(`${medalPips}  Bonus +${this.bonusPoints}`);
    const deck = ARCADE[this.deckIndex];
    this.deckText.setText(`${deck.id}/6 ${deck.name} ${deck.cn} · Wave ${Math.min(this.waveIndex + 1, deck.waves.length)}/${deck.waves.length} ${this.locked ? '🔒' : 'GO →'}`);
    this.seedText.setText(this.mode === 'arcade' ? 'ARCADE 固定' : `REMIX seed ${this.seedStr}`);
    // low-HP vignette pulse
    const lowFrac = Phaser.Math.Clamp(p.hp / p.maxHP, 0, 1);
    this.vignette.setAlpha(lowFrac < 0.3 ? 0.16 + 0.10 * Math.sin(this.time.now * 0.008) : 0);
    // boss bar
    this.bossBar.clear();
    if (this.deckIndex === 5 && this.boss && !this.boss.dead) {
      const b = this.boss;
      this.bossText.setText('于禁 YU JIN');
      this.bossBar.fillStyle(0x000000, 0.6); this.bossBar.fillRect(390, 70, 500, 16);
      this.bossBar.fillStyle(0x8a1a12, 1); this.bossBar.fillRect(392, 72, 496, 12);
      this.bossBar.fillStyle(0xffb3a0, 1); this.bossBar.fillRect(392, 72, 496 * Phaser.Math.Clamp(b.hp / b.maxHP, 0, 1), 12);
    } else this.bossText.setText('');
  }
  togglePause() {
    if (this.paused) { this.unpause(); return; }
    this.paused = true;
    audio.ui();
    const cx = this.camX + VIEW_W / 2;
    const bg = this.add.rectangle(0, 0, VIEW_W, VIEW_H, 0x000000, 0.62).setOrigin(0);
    const title = this.add.text(0, -140, 'Paused 暫停', { fontFamily: FONT, fontSize: '44px', color: '#ffe27a', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5);
    const help = this.add.text(0, -80, 'WASD/arrows move · J attack · K jump · J+K Dragon Cleave 青龍斬\nDouble-tap ←/→ dash · Walk into foe + J to grab · P resume · M mute', { fontFamily: FONT, fontSize: '17px', color: '#fff', align: 'center' }).setOrigin(0.5);
    const b1 = this.add.text(0, 10, '[Enter]/P Resume  ·  [M] mute', { fontFamily: FONT, fontSize: '22px', color: '#9fd8ff' }).setOrigin(0.5);
    const b2 = this.add.text(0, 55, '[R] Retry run from start', { fontFamily: FONT, fontSize: '22px', color: '#9fd8ff' }).setOrigin(0.5);
    const b3 = this.add.text(0, 100, '[T] Quit to title', { fontFamily: FONT, fontSize: '22px', color: '#9fd8ff' }).setOrigin(0.5);
    const b4 = this.add.text(0, 140, `Deck ${ARCADE[this.deckIndex].name} ${ARCADE[this.deckIndex].cn} · Score ${this.stats.score} · Continues ${this.stats.continues}`, { fontFamily: FONT, fontSize: '15px', color: '#8a93a5' }).setOrigin(0.5);
    this.pauseLayer = this.add.container(cx, 360, [bg, title, help, b1, b2, b3, b4]).setScrollFactor(0).setDepth(100);
    // fix bg scroll: container at scrollFactor 0 with children at local coords
    bg.setPosition(-VIEW_W / 2, -360);
    this.input.keyboard?.off?.('keydown');
    const onKey = (e: KeyboardEvent) => {
      if (!this.paused) { window.removeEventListener('keydown', onKey); return; }
      if (e.key === 'Enter' || e.key === 'p' || e.key === 'P' || e.key === 'Escape') this.unpause();
      if (e.key === 'r' || e.key === 'R') { window.removeEventListener('keydown', onKey); this.unpause(); this.fullRetry(); }
      if (e.key === 'm' || e.key === 'M') { this.muted = !this.muted; audio.setMuted(this.muted); store.setMute(this.muted); }
      if (e.key === 't' || e.key === 'T') { window.removeEventListener('keydown', onKey); this.scene.start('title'); }
    };
    window.addEventListener('keydown', onKey);
    (this as unknown as { pauseKey: unknown }).pauseKey = onKey;
  }
  unpause() {
    this.paused = false;
    const onKey = (this as unknown as { pauseKey?: (e: KeyboardEvent) => void }).pauseKey;
    if (onKey) window.removeEventListener('keydown', onKey as (e: KeyboardEvent) => void);
    if (this.pauseLayer) { this.pauseLayer.destroy(true); this.pauseLayer = null; }
  }
  onGameOver() {
    if (this.over !== 'none') return;
    this.over = 'gameover'; this.overCooldown = 0.8;
    audio.stopMusic(); audio.defeat();
    this.showOverPanel('Defeated 戰死', '#ff8a7a');
  }
  onVictory() {
    if (this.over !== 'none') return;
    this.over = 'victory'; this.overCooldown = 1.0;
    audio.stopMusic(); audio.victory();
    // Steady Nerve: no damage in command-deck encounter
    if (!this.steadyNerveViolated) {
      this.medals.steadyNerve = true;
      if (addScore(this.stats, 'noHitClear', { onceKey: 'steady-nerve' })) this.bonusPoints += SCORE_TABLE.noHitClear;
    }
    const ms = this.time.now - this.stats.startTime;
    const rank = rankFor(this.stats.score, this.stats.continues, ms);
    const medalNames: string[] = [];
    if (this.medals.lineBreaker) medalNames.push('Line Breaker');
    if (this.medals.deckTactician) medalNames.push('Deck Tactician');
    if (this.medals.steadyNerve) medalNames.push('Steady Nerve');
    store.addMedals(medalNames);
    const best = { score: this.stats.score, rank: rank.rank, ms, medals: medalNames };
    if (this.mode === 'arcade') { if (this.stats.continues === 0) store.setBestArcade(best); }
    else store.setBestRemix(this.seedStr, best);
    this.showOverPanel('Victory 勝利', '#ffe27a');
  }
  showOverPanel(headline: string, color: string) {
    const cx = VIEW_W / 2;
    const isWin = this.over === 'victory';
    const ms = this.time.now - this.stats.startTime;
    const mm = Math.floor(ms / 60000), ss = Math.floor((ms % 60000) / 1000);
    const rank = rankFor(this.stats.score, this.stats.continues, ms);
    const medalLine = `Medals — Line Breaker ${this.medals.lineBreaker ? '✓' : '✗'} · Deck Tactician ${this.medals.deckTactician ? '✓' : '✗'} · Steady Nerve ${this.medals.steadyNerve ? '✓' : '✗'}`;
    const pb = this.mode === 'arcade' ? store.getBestArcade() : store.getBestRemix(this.seedStr);
    const nextLine = rank.next ? `Next rank at ${rank.next} (gap ${Math.max(0, rank.next - this.stats.score)})` : 'MAX rank — no higher target';
    const breakdown = `Defeats ${this.stats.kills} · Bonuses +${this.bonusPoints} (throws ${this.throwThroughCount} · punishes ${this.stats.bossPunishes})`;
    const lines = isWin ? [
      headline,
      `Score ${this.stats.score} · Rank ${rank.rank} · Best combo ${this.stats.bestCombo}`,
      nextLine,
      `Time ${mm}:${String(ss).padStart(2, '0')} · Continues ${this.stats.continues} · Kills ${this.stats.kills}`,
      breakdown,
      medalLine,
      `Best: ${pb ? `${pb.score} (${pb.rank})` : '—'}   ${this.mode === 'remix' ? `seed ${this.seedStr}` : 'ARCADE'}`,
      '',
    ] : [
      headline,
      `Fell in ${ARCADE[this.deckIndex].name} ${ARCADE[this.deckIndex].cn} — Continue restores the checkpoint (no farming).`,
      `Score ${this.stats.score} · Kills ${this.stats.kills} · Continues ${this.stats.continues} · Bonus +${this.bonusPoints}`,
      '',
    ];
    const bg = this.add.rectangle(0, 0, 800, isWin ? 470 : 330, 0x0a0e16, 0.92).setStrokeStyle(2, 0xc9a227).setOrigin(0.5);
    const t0 = this.add.text(0, isWin ? -200 : -120, lines[0], { fontFamily: FONT, fontSize: '40px', color, stroke: '#000', strokeThickness: 6 }).setOrigin(0.5);
    const t1 = this.add.text(0, isWin ? -130 : -60, lines.slice(1, isWin ? 7 : 3).join('\n'), { fontFamily: FONT, fontSize: '16px', color: '#fff', align: 'center', lineSpacing: 6 }).setOrigin(0.5);
    const opts = isWin
      ? (this.mode === 'arcade'
        ? ['[Enter] Retry Arcade', '[X] Play Remix', '[T] Title']
        : ['[Enter] Retry This Seed', '[N] New Seed', '[A] Arcade', '[T] Title'])
      : ['[Enter] Continue (fresh life, checkpoint)', '[R] Retry from start', '[T] Title'];
    const t2 = this.add.text(0, isWin ? 150 : 60, opts.join('      '), { fontFamily: FONT, fontSize: '18px', color: '#9fd8ff', align: 'center' }).setOrigin(0.5);
    const t3 = this.add.text(0, isWin ? 195 : 105, 'Enter confirms · M mute persists · progress saved locally (Arcade best needs no Continue)', { fontFamily: FONT, fontSize: '13px', color: '#8a93a5', align: 'center' }).setOrigin(0.5);
    this.overLayer = this.add.container(cx, 360, [bg, t0, t1, t2, t3]).setScrollFactor(0).setDepth(110);
  }
  updateOver(dt: number) {
    this.overCooldown -= dt;
    // keep world visible behind panel; still sync sprites
    this.syncSprites(dt);
    if (this.overCooldown > 0) return;
    const inp = this.pad;
    let key = '';
    const check = (e: KeyboardEvent) => { key = e.key; };
    void check;
    if (inp.enterPressed) {
      inp.enterPressed = false;
      if (this.over === 'gameover') this.doContinue();
      else {
        if (this.mode === 'arcade') this.scene.restart({ mode: 'arcade', seedStr: 'ARCADE' });
        else this.scene.restart({ mode: 'remix', seedStr: this.seedStr });
      }
      return;
    }
    // poll direct keys via Phaser keyboard
    const kb = this.input.keyboard;
    void kb;
    if (Phaser.Input.Keyboard.JustDown(this.registerKey('R'))) {
      if (this.over === 'gameover') this.fullRetry();
      return;
    }
    if (Phaser.Input.Keyboard.JustDown(this.registerKey('T'))) { this.scene.start('title'); return; }
    if (this.over === 'victory') {
      if (Phaser.Input.Keyboard.JustDown(this.registerKey('X'))) { this.scene.restart({ mode: 'remix', seedStr: String(Math.floor(Math.random() * 90000) + 10000) }); return; }
      if (Phaser.Input.Keyboard.JustDown(this.registerKey('N'))) { this.scene.restart({ mode: 'remix', seedStr: String(Math.floor(Math.random() * 90000) + 10000) }); return; }
      if (Phaser.Input.Keyboard.JustDown(this.registerKey('A'))) { this.scene.restart({ mode: 'arcade', seedStr: 'ARCADE' }); return; }
    }
  }
  keyCache: Record<string, Phaser.Input.Keyboard.Key> = {};
  registerKey(code: string): Phaser.Input.Keyboard.Key {
    if (!this.keyCache[code] && this.input.keyboard) this.keyCache[code] = this.input.keyboard.addKey(code);
    return this.keyCache[code];
  }
  doContinue() {
    const cp = this.checkpoint;
    if (!cp) { this.fullRetry(); return; }
    // rollback provisional rewards: restore snapshot score/stats so dying never farms points
    this.stats.score = cp.score; this.stats.kills = cp.kills;
    this.stats.countedOnce = new Set(cp.counted);
    this.stats.combo = 0;
    this.medals = { ...cp.medals };
    this.steadyNerveViolated = cp.steadyViolated;
    this.bonusPoints = cp.bonus;
    this.stats.continues++;
    this.over = 'none';
    if (this.overLayer) { this.overLayer.destroy(true); this.overLayer = null; }
    // restore checkpoint with fresh player life
    this.player.hp = this.player.maxHP;
    this.player.deadT = 0; this.player.invulnT = 1.5;
    this.player.x = ARCADE[cp.deck].x0 + 120; this.player.y = 525; this.player.z = 0;
    this.player.setState('idle');
    // drop to deck entry
    this.foes.forEach(f => { f.sprite.destroy(); f.shadow.destroy(); });
    this.foes = []; this.boss = null;
    this.arrows.forEach(a => a.sprite.destroy()); this.arrows = [];
    this.volleys.forEach(v => v.gfx.destroy()); this.volleys = [];
    this.enterDeck(cp.deck);
    audio.startMusic(cp.deck === 5 ? 'boss' : 'stage');
  }
  fullRetry() {
    this.over = 'none';
    if (this.overLayer) { this.overLayer.destroy(true); this.overLayer = null; }
    this.scene.restart({ mode: this.mode, seedStr: this.seedStr });
  }
}

