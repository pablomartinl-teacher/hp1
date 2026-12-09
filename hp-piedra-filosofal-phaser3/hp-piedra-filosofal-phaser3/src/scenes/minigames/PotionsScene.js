import Phaser from 'phaser';
import { PALETTE, GAME_CONFIG } from '../../config/palette.js';

/**
 * Plantilla de minijuego aislado (ej. Pociones de Snape, Cap. 8).
 * Se lanza encima de RoomScene con `scene.pause('RoomScene'); scene.launch('PotionsScene')`.
 */
export class PotionsScene extends Phaser.Scene {
  constructor() {
    super('PotionsScene');
  }

  create() {
    const { WIDTH, HEIGHT } = GAME_CONFIG;
    this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, PALETTE.plumShadow, 0.88);
    this.add.text(WIDTH / 2, HEIGHT / 2 - 20, 'Módulo de Minijuego Aislado (Pociones)', {
      fontFamily: '"Cinzel Decorative", Georgia, serif',
      fontSize: '30px',
      color: PALETTE.parchmentHex
    }).setOrigin(0.5);

    const back = this.add.text(WIDTH / 2, HEIGHT / 2 + 60, '[ Volver a la habitación ]', {
      fontFamily: '"Cormorant Garamond", Georgia, serif',
      fontSize: '26px',
      color: PALETTE.magicCyanHex
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    back.on('pointerdown', () => {
      this.scene.resume('RoomScene');
      this.scene.stop();
    });
  }
}
