import Phaser from 'phaser';
import { store } from '../simulation/storage';
import { audio } from '../game/Audio';
const FONT = '"Noto Sans SC","Microsoft YaHei","PingFang SC",sans-serif';
export class BootScene extends Phaser.Scene {
  constructor() { super('boot'); }
  preload() {
    // Title key art is optional: missing file must not block boot.
    this.load.image('guanyu-master', 'assets/guanyu-master.png');
    this.load.image('guanyu-keyart', 'assets/guanyu-keyart.png');
  }
  create() {
    this.cameras.main.setBackgroundColor('#0a0e16');
    audio.setMuted(store.getMute());
    const t = this.add.text(640, 300, 'Loading Red Cliffs… 載入中', { fontFamily: FONT, fontSize: '28px', color: '#ffe27a' }).setOrigin(0.5);
    const bar0 = this.add.rectangle(640, 350, 420, 14, 0x000000, 0.6).setOrigin(0.5);
    void bar0;
    const bar = this.add.rectangle(430, 350, 0, 10, 0xc9a227).setOrigin(0, 0.5);
    const err = this.add.text(640, 390, '', { fontFamily: FONT, fontSize: '15px', color: '#ff8a7a', align: 'center' }).setOrigin(0.5);
    // Real loader progress when assets exist; otherwise animate to title.
    this.load.on('loaderror', (f: { key: string }) => {
      err.setText(`Missing asset: ${f.key} — continuing with procedural art.\nSee README / verification for provenance.`);
    });
    let p = 0;
    const tick = () => {
      p = Math.min(1, p + 0.25);
      bar.width = 420 * p;
      if (p >= 1) {
        try { this.scene.start('title'); }
        catch (e) { t.setText(`Failed to load: ${String(e)}\nPlease reload.`); }
      } else this.time.delayedCall(90, tick);
    };
    this.load.on('complete', () => { p = 1; bar.width = 420; });
    if (this.load.list.size === 0) tick();
    else { this.load.start(); this.time.delayedCall(600, () => { if (this.scene.isActive('boot')) { try { this.scene.start('title'); } catch {} } }); }
    // Fallback: never trap the player on boot.
    this.time.delayedCall(2500, () => { if (this.scene.isActive('boot')) { try { this.scene.start('title'); } catch {} } });
  }
}
