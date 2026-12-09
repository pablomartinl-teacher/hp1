import Phaser from 'phaser';
import { PALETTE, GAME_CONFIG } from '../config/palette.js';
import { WandGestureSystem, SPELL_BOOK } from '../systems/WandGestureSystem.js';
import { saveManager } from '../core/SaveManager.js';

/**
 * Escena superpuesta de trazado de varita.
 * Pausa limpiamente la sala de fondo para que Filch y los temporizadores queden congelados
 * mientras el jugador dibuja el hechizo con el dedo en pantalla táctil.
 */
export class SpellOverlayScene extends Phaser.Scene {
  constructor() {
    super('SpellOverlayScene');
  }

  init(data) {
    this.targetSpellId = data?.targetSpellId || 'alohomora';
    this.targetId = data?.targetId || null;
    this.recognizer = new WandGestureSystem();
    this.points = [];
    this.drawing = false;
  }

  create() {
    const { WIDTH, HEIGHT } = GAME_CONFIG;

    // Fondo translúcido ciruela (sin negro)
    this.add.rectangle(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT, PALETTE.plumShadow, 0.82).setInteractive();

    // Lienzo de pergamino central para trazar
    const board = this.add.graphics();
    board.fillStyle(PALETTE.parchment, 0.12);
    board.fillRoundedRect(WIDTH / 2 - 260, HEIGHT / 2 - 210, 520, 420, 26);
    board.lineStyle(2.5, PALETTE.ochre, 0.85);
    board.strokeRoundedRect(WIDTH / 2 - 260, HEIGHT / 2 - 210, 520, 420, 26);

    this.titleTxt = this.add.text(WIDTH / 2, 74, '', {
      fontFamily: '"Cinzel Decorative", Georgia, serif',
      fontSize: '30px',
      color: PALETTE.parchmentHex
    }).setOrigin(0.5);

    this.hintTxt = this.add.text(WIDTH / 2, 114, '', {
      fontFamily: '"Cormorant Garamond", Georgia, serif',
      fontStyle: 'italic',
      fontSize: '22px',
      color: PALETTE.magicCyanHex
    }).setOrigin(0.5);

    this.guideGraphics = this.add.graphics();
    this.trailGraphics = this.add.graphics();

    // Selector rápido de hechizos aprendidos en el lateral izquierdo
    const learned = saveManager.state.learnedSpells;
    learned.forEach((id, idx) => {
      const sp = SPELL_BOOK[id];
      if (!sp) return;
      const by = 210 + idx * 72;
      const btn = this.add.text(140, by, `✦ ${sp.name}`, {
        fontFamily: '"Cormorant Garamond", Georgia, serif',
        fontStyle: 'bold',
        fontSize: '22px',
        color: PALETTE.parchmentHex,
        backgroundColor: id === this.targetSpellId ? 'rgba(92, 35, 56, 0.95)' : 'rgba(42, 23, 40, 0.65)',
        padding: { x: 14, y: 8 }
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });

      btn.on('pointerdown', (p, lx, ly, ev) => {
        ev.stopPropagation();
        this.targetSpellId = id;
        this._renderSpellGuide();
      });
    });

    // Botón cerrar
    const cancel = this.add.text(WIDTH - 110, 58, '✕ Cerrar', {
      fontFamily: '"Cormorant Garamond", Georgia, serif',
      fontStyle: 'bold',
      fontSize: '24px',
      color: PALETTE.dustyRoseHex
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    cancel.on('pointerdown', (p, lx, ly, ev) => {
      ev.stopPropagation();
      this.scene.resume('RoomScene');
      this.scene.stop();
    });

    this._renderSpellGuide();
    this._setupDrawing();
  }

  _renderSpellGuide() {
    const sp = SPELL_BOOK[this.targetSpellId] || SPELL_BOOK.alohomora;
    this.titleTxt.setText(sp.name);
    this.hintTxt.setText(sp.hint);

    this.guideGraphics.clear();
    const ox = GAME_CONFIG.WIDTH / 2 - 125;
    const oy = GAME_CONFIG.HEIGHT / 2 - 125;

    this.guideGraphics.lineStyle(6, PALETTE.magicCyan, 0.25);
    this.guideGraphics.beginPath();
    sp.guide.forEach((pt, idx) => {
      if (idx === 0) this.guideGraphics.moveTo(ox + pt.x, oy + pt.y);
      else this.guideGraphics.lineTo(ox + pt.x, oy + pt.y);
    });
    this.guideGraphics.strokePath();

    // Punto inicial luminoso
    const start = sp.guide[0];
    this.guideGraphics.fillStyle(PALETTE.candleGlow, 0.95);
    this.guideGraphics.fillCircle(ox + start.x, oy + start.y, 11);
  }

  _setupDrawing() {
    this.input.on('pointerdown', (pointer) => {
      // Solo dibujar dentro del lienzo central
      const cx = GAME_CONFIG.WIDTH / 2;
      const cy = GAME_CONFIG.HEIGHT / 2;
      if (Math.abs(pointer.x - cx) > 260 || Math.abs(pointer.y - cy) > 210) return;

      this.drawing = true;
      this.points = [{ x: pointer.x, y: pointer.y }];
      this.trailGraphics.clear();
    });

    this.input.on('pointermove', (pointer) => {
      if (!this.drawing) return;
      const last = this.points[this.points.length - 1];
      if (Math.hypot(pointer.x - last.x, pointer.y - last.y) < 5) return;

      this.points.push({ x: pointer.x, y: pointer.y });
      this.trailGraphics.lineStyle(7, PALETTE.magicCyan, 0.95);
      this.trailGraphics.beginPath();
      this.trailGraphics.moveTo(last.x, last.y);
      this.trailGraphics.lineTo(pointer.x, pointer.y);
      this.trailGraphics.strokePath();
    });

    this.input.on('pointerup', () => {
      if (!this.drawing) return;
      this.drawing = false;

      const result = this.recognizer.recognize(this.points, this.targetSpellId);
      const room = this.scene.get('RoomScene');
      room?.events.emit('spell:result', {
        spellId: this.targetSpellId,
        matched: result.matched,
        score: result.score,
        targetId: this.targetId
      });
      this.scene.stop();
    });
  }
}
