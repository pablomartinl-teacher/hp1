import Phaser from 'phaser';
import { GAME_CONFIG, PALETTE } from './config/palette.js';
import { BootScene } from './scenes/BootScene.js';
import { RoomScene } from './scenes/RoomScene.js';
import { HUDScene } from './scenes/HUDScene.js';
import { SpellOverlayScene } from './scenes/SpellOverlayScene.js';
import { PotionsScene } from './scenes/minigames/PotionsScene.js';

const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: GAME_CONFIG.WIDTH,
  height: GAME_CONFIG.HEIGHT,
  backgroundColor: PALETTE.plumShadowHex,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  input: {
    activePointers: 3
  },
  scene: [
    BootScene,
    RoomScene,
    HUDScene,
    SpellOverlayScene,
    PotionsScene
  ]
};

new Phaser.Game(config);
