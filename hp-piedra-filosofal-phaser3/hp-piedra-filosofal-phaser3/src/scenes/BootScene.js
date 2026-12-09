import Phaser from 'phaser';
import { PALETTE, GAME_CONFIG } from '../config/palette.js';
import { AssetLoader } from '../core/AssetLoader.js';
import { saveManager } from '../core/SaveManager.js';
import { audioManager } from '../core/AudioManager.js';
import { TradigitalPaperFX } from '../shaders/TradigitalPaperFX.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create() {
    if (this.game.renderer.type === Phaser.WEBGL && !this.renderer.pipelines.has('TradigitalPaperFX')) {
      this.renderer.pipelines.addPostPipeline('TradigitalPaperFX', TradigitalPaperFX);
    }
    AssetLoader.generateFallbackAtlas(this);

    const { WIDTH, HEIGHT } = GAME_CONFIG;
    this.cameras.main.setBackgroundColor(PALETTE.parchment);

    // Marco botánico de portada fiel a la hoja de estilo
    const frame = this.add.graphics();
    frame.fillStyle(PALETTE.parchment, 1);
    frame.fillRect(0, 0, WIDTH, HEIGHT);
    frame.fillStyle(PALETTE.dustyRose, 0.22);
    frame.fillRoundedRect(38, 34, WIDTH - 76, HEIGHT - 68, 22);
    frame.lineStyle(3, PALETTE.burgundy, 0.72);
    frame.strokeRoundedRect(38, 34, WIDTH - 76, HEIGHT - 68, 22);
    frame.lineStyle(1.5, PALETTE.ochre, 0.85);
    frame.strokeRoundedRect(50, 46, WIDTH - 100, HEIGHT - 92, 16);

    // Halo mágico cian en el centro (monograma HP)
    this.add.image(WIDTH / 2, 230, 'fx_glow_cyan').setScale(3.2).setAlpha(0.32);
    this.add.image(WIDTH / 2, 230, 'fx_glow_warm').setScale(2.1).setAlpha(0.28);

    // Corona ornamental
    const wreath = this.add.graphics();
    wreath.lineStyle(2.5, PALETTE.ochre, 0.9);
    wreath.strokeCircle(WIDTH / 2, 230, 88);
    wreath.lineStyle(1.5, PALETTE.sage, 0.75);
    wreath.strokeCircle(WIDTH / 2, 230, 98);

    this.add.text(WIDTH / 2, 230, 'HP', {
      fontFamily: '"Cinzel Decorative", Georgia, serif',
      fontSize: '74px',
      color: PALETTE.burgundyHex
    }).setOrigin(0.5);

    this.add.text(WIDTH / 2, 365, 'HARRY POTTER Y LA PIEDRA FILOSOFAL', {
      fontFamily: '"Cinzel Decorative", Georgia, serif',
      fontSize: '34px',
      color: PALETTE.burgundyHex
    }).setOrigin(0.5);

    this.add.text(WIDTH / 2, 412, 'Esqueleto Modular 2.5D · Phaser 3 + Vite + Estética Tradigital', {
      fontFamily: '"Cormorant Garamond", Georgia, serif',
      fontStyle: 'italic',
      fontSize: '24px',
      color: PALETTE.warmBrownHex
    }).setOrigin(0.5);

    // Botones de arranque para probar ambos escenarios del Vertical Slice
    this._createButton(WIDTH / 2 - 210, 525, 360, 68, '▶  Cap. 9 · Pasillo 3.er Piso', PALETTE.burgundy, () => {
      audioManager.unlock();
      audioManager.playPageTurn();
      this.scene.start('RoomScene', { roomId: 'corridor_3f', spawnId: 'entry_left' });
    });

    this._createButton(WIDTH / 2 + 210, 525, 360, 68, '✦  Cap. 1 · Privet Drive', PALETTE.sage, () => {
      audioManager.unlock();
      audioManager.playPageTurn();
      this.scene.start('RoomScene', { roomId: 'privet_drive', spawnId: 'entry_left' });
    });

    const savedRoom = saveManager.state.roomId;
    this.add.text(WIDTH / 2, 622, `Último guardado: ${savedRoom} · Toca en horizontal para jugar`, {
      fontFamily: '"Cormorant Garamond", Georgia, serif',
      fontSize: '20px',
      color: PALETTE.warmBrownHex
    }).setOrigin(0.5);

    // Motas doradas suaves en portada
    this.add.particles(0, 0, 'fx_mote', {
      x: { min: 90, max: WIDTH - 90 },
      y: { min: 70, max: HEIGHT - 70 },
      speedY: { min: -16, max: -5 },
      scale: { start: 0.14, end: 0.02 },
      alpha: { start: 0.7, end: 0 },
      lifespan: 3400,
      frequency: 170
    });
  }

  _createButton(x, y, w, h, label, bgColor, onClick) {
    const container = this.add.container(x, y);
    const bg = this.add.graphics();
    const draw = (pressed = false) => {
      bg.clear();
      bg.fillStyle(bgColor, pressed ? 0.85 : 1);
      bg.fillRoundedRect(-w / 2, -h / 2, w, h, 16);
      bg.lineStyle(2.5, PALETTE.ochre, 0.95);
      bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 16);
    };
    draw(false);

    const txt = this.add.text(0, 0, label, {
      fontFamily: '"Cormorant Garamond", Georgia, serif',
      fontStyle: 'bold',
      fontSize: '25px',
      color: PALETTE.parchmentHex
    }).setOrigin(0.5);

    container.add([bg, txt]);
    container.setSize(w, h).setInteractive({ useHandCursor: true });
    container.on('pointerdown', () => draw(true));
    container.on('pointerup', () => { draw(false); onClick(); });
    container.on('pointerout', () => draw(false));
  }
}
