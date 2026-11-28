import Phaser from 'phaser';
import { audio } from '../game/Audio';
import { store } from '../simulation/storage';
const FONT = '"Noto Sans SC","Microsoft YaHei","PingFang SC",sans-serif';
export class ReadyScene extends Phaser.Scene {
  mode: 'arcade' | 'remix' = 'arcade';
  seed = '';
  constructor() { super('ready'); }
  preload() {
    this.load.image('guanyu-master', 'assets/guanyu-master.png');
    this.load.image('guanyu-keyart', 'assets/guanyu-keyart.png');
  }
  init(d: { mode?: 'arcade' | 'remix' }) { this.mode = d.mode ?? 'arcade'; this.seed = this.mode === 'remix' ? String(Math.floor(Math.random() * 90000) + 10000) : 'ARCADE'; }
  create() {
    this.cameras.main.setBackgroundColor('#101828');
    this.cameras.main.fadeIn(250, 10, 14, 22);
    this.add.rectangle(640, 360, 1180, 640, 0x000000, 0.35).setStrokeStyle(2, 0xc9a227, 0.6);
    this.add.text(640, 110, this.mode === 'arcade' ? 'READY — ARCADE 固定出戰' : `READY — REMIX seed ${this.seed}`, { fontFamily: FONT, fontSize: '38px', color: '#ffe27a', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5);
    this.add.text(640, 168, '關羽 Guan Yu · Green-Robe Warrior · Guandao 偃月刀', { fontFamily: FONT, fontSize: '20px', color: '#e8dcc0' }).setOrigin(0.5);
    const pb = this.mode === 'arcade' ? store.getBestArcade() : store.getBestRemix(this.seed);
    this.add.text(640, 200, pb ? `Personal best: ${pb.score} (${pb.rank})` : this.mode === 'arcade' ? 'No arcade best yet — Steady Nerve needs a clean Yu Jin fight.' : `No best for seed ${this.seed} yet.`, { fontFamily: FONT, fontSize: '15px', color: '#9fd8ff' }).setOrigin(0.5);
    const body = [
      'Prow → Gangplank → Archer Deck → Burning Deck → Foredeck → Command Deck (Yu Jin 于禁)',
      '',
      'Move WASD/arrows · Double-tap ←/→ dash · J 4-hit chain (shaft jab→slash→rising→heavy)',
      'Dash+J knockdown · K jump, J air chop/slash · Walk into foe + J grab',
      'Neutral J pummel ×3 · Direction+J throw (hits others!) · J+K Dragon Cleave (invuln, costs 4 HP on hit, min 1)',
      'Walk over food to heal when hurt · Barrels explode (hurt both sides!) · Masts fall — lure brutes underneath',
      '',
      'Crowd rule: at most 2 melee + 1 ranged press you at once. Sidestep spears. Punish brute recovery.',
      'Boss: sabre ×2 → charge · at 60%: reinforcements + volley + leap · at 30%: double charge + guard burst.',
    ].join('\n');
    this.add.text(640, 392, body, { fontFamily: FONT, fontSize: '16px', color: '#fff', align: 'center', lineSpacing: 5 }).setOrigin(0.5);
    if (this.mode === 'remix') {
      const n = this.add.text(640, 572, `[N] new seed (now ${this.seed}) — decks 2–5 swap entries, lanes, props`, { fontFamily: FONT, fontSize: '16px', color: '#9fd8ff' }).setOrigin(0.5);
      this.tweens.add({ targets: n, alpha: 0.6, duration: 800, yoyo: true, repeat: -1 });
      this.input.keyboard?.on('keydown-N', () => { this.seed = String(Math.floor(Math.random() * 90000) + 10000); this.scene.restart({ mode: 'remix' }); });
    }
    const key = this.textures.exists('guanyu-keyart') ? 'guanyu-keyart' : (this.textures.exists('guanyu-master') ? 'guanyu-master' : null);
    if (key) { try {
      const img = this.add.image(150, 400, key).setAlpha(0.95);
      img.setScale(Math.min(215 / img.width, 230 / img.height));
    } catch {} }
    const go = this.add.text(640, 616, '[Enter] Embark 出戰', { fontFamily: FONT, fontSize: '26px', color: '#7dff9a', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5);
    this.tweens.add({ targets: go, alpha: 0.6, duration: 650, yoyo: true, repeat: -1 });
    this.add.text(640, 656, '[T] back to title · [M] mute (persists)', { fontFamily: FONT, fontSize: '15px', color: '#8a93a5' }).setOrigin(0.5);
    this.input.keyboard?.on('keydown-ENTER', () => { audio.unlock(); audio.ui(); this.scene.start('game', { mode: this.mode, seedStr: this.seed }); });
    this.input.keyboard?.on('keydown-T', () => this.scene.start('title'));
    this.input.keyboard?.on('keydown-M', () => { const m = !store.getMute(); store.setMute(m); audio.setMuted(m); });
  }
}
