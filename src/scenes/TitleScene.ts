import Phaser from 'phaser';
import { audio } from '../game/Audio';
import { store } from '../simulation/storage';
const FONT = '"Noto Sans SC","Microsoft YaHei","PingFang SC","Hiragino Sans GB",sans-serif';
export class TitleScene extends Phaser.Scene {
  constructor() { super('title'); }
  preload() {
    // Optional art: game runs fully on procedural textures if missing.
    this.load.image('guanyu-master', 'assets/guanyu-master.png');
    this.load.image('guanyu-keyart', 'assets/guanyu-keyart.png');
  }
  create() {
    audio.unlock();
    this.cameras.main.setBackgroundColor('#0a0e16');
    this.cameras.main.fadeIn(350, 10, 14, 22);
    // fire backdrop with drifting embers
    const g = this.add.graphics();
    const grad = g.fillGradientStyle(0x3a1c12, 0x3a1c12, 0x0a0e16, 0x0a0e16, 1);
    void grad;
    g.fillRect(0, 0, 1280, 720);
    for (let i = 0; i < 130; i++) {
      g.fillStyle(0xff6a2a, 0.10 + Math.random() * 0.22);
      g.fillCircle(Math.random() * 1280, 400 + Math.random() * 280, 1 + Math.random() * 3);
    }
    g.lineStyle(2, 0xc9a227, 0.5);
    g.strokeRect(24, 24, 1232, 672);
    this.add.text(640, 132, 'RED CLIFFS ABLAZE', { fontFamily: FONT, fontSize: '66px', color: '#ffe27a', stroke: '#000', strokeThickness: 9 }).setOrigin(0.5);
    this.add.text(640, 200, '赤壁烽火', { fontFamily: FONT, fontSize: '54px', color: '#ff8a5a', stroke: '#000', strokeThickness: 8 }).setOrigin(0.5);
    this.add.text(640, 268, 'Guan Yu 關羽 — one hero, one burning fleet, one duel with Yu Jin 于禁', { fontFamily: FONT, fontSize: '18px', color: '#e8dcc0' }).setOrigin(0.5);
    const best = store.getBestArcade();
    const medals = store.getMedals();
    this.add.text(640, 316, best ? `Arcade best: ${best.score} (${best.rank}) — ${best.ms ? Math.floor(best.ms / 60000) + ':' + String(Math.floor(best.ms % 60000 / 1000)).padStart(2, '0') : ''}` : 'No victories yet — the fleet awaits.', { fontFamily: FONT, fontSize: '17px', color: '#9fd8ff' }).setOrigin(0.5);
    this.add.text(640, 342, medals.length ? `Medals: ${medals.join(' · ')}` : 'Medals: none yet — Line Breaker · Deck Tactician · Steady Nerve', { fontFamily: FONT, fontSize: '15px', color: '#8a93a5' }).setOrigin(0.5);
    const blink = this.add.text(640, 424, '[Enter] Start — Fixed Arcade 固定', { fontFamily: FONT, fontSize: '26px', color: '#7dff9a', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5);
    this.tweens.add({ targets: blink, alpha: 0.55, duration: 700, yoyo: true, repeat: -1 });
    this.add.text(640, 464, '[X] Remix 變陣 (seeded)      [M] ' + (store.getMute() ? 'Unmute 取消靜音' : 'Mute 靜音'), { fontFamily: FONT, fontSize: '20px', color: '#9fd8ff' }).setOrigin(0.5);
    this.add.text(640, 528, 'WASD/arrows move · J attack (chain ×4) · K jump · J+K Dragon Cleave 青龍斬\nDouble-tap ←/→ dash · Walk into foe + J grab, J pummel, dir+J throw · P pause', { fontFamily: FONT, fontSize: '15px', color: '#cfd6e4', align: 'center', lineSpacing: 5 }).setOrigin(0.5);
    this.add.text(640, 600, 'Original procedural art + synthesized music. No login, no backend. Desktop Chrome/Edge recommended.', { fontFamily: FONT, fontSize: '13px', color: '#6a7285' }).setOrigin(0.5);
    this.add.text(640, 628, 'v1.1 · static build · Cloudflare Pages ready (upload dist/)', { fontFamily: FONT, fontSize: '12px', color: '#4a5162' }).setOrigin(0.5);
    // Hero art right; keyart (AI) preferred, master fallback
    const key = this.textures.exists('guanyu-keyart') ? 'guanyu-keyart' : (this.textures.exists('guanyu-master') ? 'guanyu-master' : null);
    if (key) {
      try {
        const img = this.add.image(1065, 430, key).setAlpha(0.96);
        const sc = Math.min(300 / img.width, 330 / img.height);
        img.setScale(sc);
        this.add.text(1065, 615, key === 'guanyu-keyart' ? 'Key art: AI illustration · rig colors locked' : 'Master ref: gpt-image · rig colors locked', { fontFamily: FONT, fontSize: '11px', color: '#6a7285' }).setOrigin(0.5);
      } catch { /* art optional */ }
    }
    // embers drift
    for (let i = 0; i < 26; i++) {
      const e = this.add.circle(Math.random() * 1280, 400 + Math.random() * 300, 1 + Math.random() * 2.4, 0xffa03a, 0.5);
      this.tweens.add({ targets: e, y: '-=120', x: '+=' + (10 + Math.random() * 30), alpha: 0, duration: 2200 + Math.random() * 2200, repeat: -1, delay: Math.random() * 2000, onRepeat: () => { e.y = 440 + Math.random() * 260; e.x = Math.random() * 1280; e.alpha = 0.5; } });
    }
    this.input.keyboard?.on('keydown-ENTER', () => { audio.unlock(); audio.ui(); this.cameras.main.fadeOut(200, 0, 0, 0); this.time.delayedCall(210, () => this.scene.start('ready', { mode: 'arcade' })); });
    this.input.keyboard?.on('keydown-X', () => { audio.unlock(); audio.ui(); this.scene.start('ready', { mode: 'remix' }); });
    this.input.keyboard?.on('keydown-M', () => { const m = !store.getMute(); store.setMute(m); audio.setMuted(m); });
    this.input.on('pointerdown', () => { audio.unlock(); });
  }
}
