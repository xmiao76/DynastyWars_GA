import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { ReadyScene } from './scenes/ReadyScene';
import { GameScene } from './scenes/GameScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'app',
  width: 1280,
  height: 720,
  backgroundColor: '#0a0e16',
  physics: undefined,
  fps: { target: 60 },
  render: { antialias: true, pixelArt: false },
  scene: [BootScene, TitleScene, ReadyScene, GameScene],
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
};
new Phaser.Game(config);
