import Phaser from 'phaser';
import { PALETTE, GAME_CONFIG } from '../config/palette.js';
import { saveManager } from '../core/SaveManager.js';
import { audioManager } from '../core/AudioManager.js';
import { narrativeBridge } from '../systems/NarrativeBridge.js';

/**
 * Escena paralela de interfaz táctil (móvil y tablet).
 * - Joystick flotante invisible a la izquierda (aparece donde apoyas el pulgar).
 * - Medallones botánicos a la derecha (Varita, Baúl/Diario, Cambio de Sala, Audio).
 * - Tarjeta de diálogo estilo gouache con retrato sobresaliendo del marco.
 */
export class HUDScene extends Phaser.Scene {
  constructor() {
    super('HUDScene');
  }

  init(data) {
    this.roomData = data?.roomData;
    this.joyPointerId = null;
    this.joyOrigin = { x: 0, y: 0 };
    this.dialogueContainer = null;
    this.drawerContainer = null;
  }

  create() {
    const { WIDTH, HEIGHT } = GAME_CONFIG;

    // Cabecera discreta de capítulo
    const banner = this.add.graphics();
    banner.fillStyle(PALETTE.plumShadow, 0.78);
    banner.fillRoundedRect(24, 20, 440, 56, 14);
    banner.lineStyle(2, PALETTE.ochre, 0.85);
    banner.strokeRoundedRect(24, 20, 440, 56, 14);

    this.add.text(44, 34, this.roomData?.title || 'Hogwarts', {
      fontFamily: '"Cinzel Decorative", Georgia, serif',
      fontSize: '16px',
      color: PALETTE.parchmentHex
    });
    this.add.text(44, 54, this.roomData?.subtitle || '', {
      fontFamily: '"Cormorant Garamond", Georgia, serif',
      fontStyle: 'italic',
      fontSize: '16px',
      color: PALETTE.dustyRoseHex
    });

    // Indicador de sigilo (solo visible si la sala tiene patrullas)
    this.stealthBarBg = this.add.graphics();
    this.stealthBarFill = this.add.graphics();
    this.stealthLabel = this.add.text(WIDTH / 2, 34, '', {
      fontFamily: '"Cormorant Garamond", Georgia, serif',
      fontStyle: 'bold',
      fontSize: '18px',
      color: PALETTE.parchmentHex
    }).setOrigin(0.5);

    // Medallones derechos (ergonomía para pulgar derecho)
    this._createMedallion(WIDTH - 76, HEIGHT - 84, 44, '🪄', 'Varita', PALETTE.burgundy, () => {
      this.scene.get('RoomScene')?.events.emit('hud:openWand');
    });
    this._createMedallion(WIDTH - 178, HEIGHT - 76, 36, '📖', 'Diario', PALETTE.sage, () => {
      this._toggleDiaryDrawer();
    });
    this._createMedallion(WIDTH - 76, 56, 30, '🗺', '', PALETTE.plumShadow, () => {
      const next = this.roomData?.id === 'corridor_3f' ? 'privet_drive' : 'corridor_3f';
      this.scene.get('RoomScene')?.events.emit('hud:switchRoom', next);
    });
    this.muteText = this._createMedallion(WIDTH - 146, 56, 30, '🔊', '', PALETTE.plumShadow, () => {
      const muted = audioManager.toggleMute();
      this.muteText.setText(muted ? '🔇' : '🔊');
    });

    // Joystick flotante estilo tiza/acuarela (solo visible al tocar zona inferior izquierda)
    this.joyGraphics = this.add.graphics().setDepth(200);
    this._setupFloatingJoystick();

    // Toast informativo superior
    this.toastText = this.add.text(WIDTH / 2, 92, '', {
      fontFamily: '"Cormorant Garamond", Georgia, serif',
      fontStyle: 'bold',
      fontSize: '21px',
      color: PALETTE.parchmentHex,
      backgroundColor: 'rgba(92, 35, 56, 0.90)',
      padding: { x: 16, y: 7 }
    }).setOrigin(0.5).setAlpha(0).setDepth(350);
  }

  _createMedallion(x, y, radius, icon, caption, color, onTap) {
    const c = this.add.container(x, y);
    const g = this.add.graphics();
    g.fillStyle(color, 0.92);
    g.fillCircle(0, 0, radius);
    g.lineStyle(2.5, PALETTE.ochre, 0.95);
    g.strokeCircle(0, 0, radius);

    const ico = this.add.text(0, caption ? -4 : 0, icon, {
      fontSize: `${Math.round(radius * 0.72)}px`
    }).setOrigin(0.5);

    const children = [g, ico];
    if (caption) {
      children.push(this.add.text(0, radius + 14, caption, {
        fontFamily: '"Cormorant Garamond", Georgia, serif',
        fontStyle: 'bold',
        fontSize: '16px',
        color: PALETTE.parchmentHex
      }).setOrigin(0.5));
    }

    c.add(children);
    c.setSize(radius * 2, radius * 2).setInteractive({ useHandCursor: true });
    c.on('pointerdown', (pointer, lx, ly, event) => {
      event.stopPropagation();
      audioManager.unlock();
      this.tweens.add({ targets: c, scale: 0.92, duration: 80, yoyo: true });
      onTap();
    });
    return ico;
  }

  _setupFloatingJoystick() {
    const { WIDTH, HEIGHT } = GAME_CONFIG;
    const maxDist = 56;

    this.input.on('pointerdown', (pointer) => {
      if (this.dialogueContainer || this.drawerContainer) return;
      if (pointer.x < WIDTH * 0.34 && pointer.y > HEIGHT * 0.48 && this.joyPointerId === null) {
        audioManager.unlock();
        this.joyPointerId = pointer.id;
        this.joyOrigin = { x: pointer.x, y: pointer.y };
        this._drawJoystick(pointer.x, pointer.y, pointer.x, pointer.y, maxDist);
      }
    });

    this.input.on('pointermove', (pointer) => {
      if (pointer.id !== this.joyPointerId) return;
      const dx = pointer.x - this.joyOrigin.x;
      const dy = pointer.y - this.joyOrigin.y;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(dist, maxDist);
      const angle = Math.atan2(dy, dx);
      const kx = this.joyOrigin.x + Math.cos(angle) * clamped;
      const ky = this.joyOrigin.y + Math.sin(angle) * clamped;
      this._drawJoystick(this.joyOrigin.x, this.joyOrigin.y, kx, ky, maxDist);
      this.scene.get('RoomScene')?.events.emit('hud:joystick', {
        x: (Math.cos(angle) * clamped) / maxDist,
        y: (Math.sin(angle) * clamped) / maxDist
      });
    });

    const release = (pointer) => {
      if (pointer.id !== this.joyPointerId) return;
      this.joyPointerId = null;
      this.joyGraphics.clear();
      this.scene.get('RoomScene')?.events.emit('hud:joystick', { x: 0, y: 0 });
    };
    this.input.on('pointerup', release);
    this.input.on('pointerupoutside', release);
  }

  _drawJoystick(ox, oy, kx, ky, r) {
    this.joyGraphics.clear();
    this.joyGraphics.lineStyle(2.5, PALETTE.parchment, 0.55);
    this.joyGraphics.strokeCircle(ox, oy, r);
    this.joyGraphics.fillStyle(PALETTE.magicCyan, 0.32);
    this.joyGraphics.fillCircle(kx, ky, 22);
    this.joyGraphics.lineStyle(2, PALETTE.parchment, 0.85);
    this.joyGraphics.strokeCircle(kx, ky, 22);
  }

  updateStealthUI(suspicion, isHidden) {
    this.stealthBarBg.clear();
    this.stealthBarFill.clear();
    if (!this.roomData?.patrols?.length) {
      this.stealthLabel.setText('');
      return;
    }
    const cx = GAME_CONFIG.WIDTH / 2;
    this.stealthBarBg.fillStyle(PALETTE.plumShadow, 0.8);
    this.stealthBarBg.fillRoundedRect(cx - 110, 48, 220, 14, 7);
    this.stealthBarBg.lineStyle(1.5, PALETTE.ochre, 0.8);
    this.stealthBarBg.strokeRoundedRect(cx - 110, 48, 220, 14, 7);

    const fillW = (suspicion / 100) * 214;
    if (fillW > 2) {
      const col = suspicion > 55 ? PALETTE.alertRed : PALETTE.candleGlow;
      this.stealthBarFill.fillStyle(col, 0.95);
      this.stealthBarFill.fillRoundedRect(cx - 107, 51, fillW, 8, 4);
    }
    this.stealthLabel.setText(isHidden ? '✦ Oculto' : (suspicion > 5 ? '⚠ Filch te oye...' : 'Sigilo'));
  }

  showToast(msg) {
    this.toastText.setText(msg).setAlpha(1);
    this.tweens.killTweensOf(this.toastText);
    this.tweens.add({
      targets: this.toastText,
      alpha: 0,
      delay: 2400,
      duration: 500
    });
  }

  showDialogueStep(step) {
    if (this.dialogueContainer) this.dialogueContainer.destroy();
    const { WIDTH, HEIGHT } = GAME_CONFIG;
    const cardW = WIDTH - 140;
    const cardH = 188;
    const x = WIDTH / 2;
    const y = HEIGHT - cardH / 2 - 22;

    const c = this.add.container(x, y).setDepth(400);
    const bg = this.add.graphics();
    bg.fillStyle(PALETTE.parchment, 0.97);
    bg.fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 18);
    bg.lineStyle(3, PALETTE.burgundy, 0.88);
    bg.strokeRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 18);
    bg.lineStyle(1.5, PALETTE.ochre, 0.75);
    bg.strokeRoundedRect(-cardW / 2 + 8, -cardH / 2 + 8, cardW - 16, cardH - 16, 12);

    // Retrato sobresaliendo ligeramente del marco (estilo álbum)
    const portraitBg = this.add.circle(-cardW / 2 + 78, -8, 58, PALETTE.dustyRose, 0.35);
    const portrait = this.add.image(-cardW / 2 + 78, 12, step.portrait || 'char_harry')
      .setScale(0.75)
      .setOrigin(0.5, 0.72);

    const speaker = this.add.text(-cardW / 2 + 162, -cardH / 2 + 18, step.speaker || '', {
      fontFamily: '"Cinzel Decorative", Georgia, serif',
      fontSize: '20px',
      color: PALETTE.burgundyHex
    });

    const body = this.add.text(-cardW / 2 + 162, -cardH / 2 + 52, step.text || '', {
      fontFamily: '"Cormorant Garamond", Georgia, serif',
      fontStyle: 'bold',
      fontSize: '23px',
      color: PALETTE.warmBrownHex,
      wordWrap: { width: cardW - 210 }
    });

    c.add([bg, portraitBg, portrait, speaker, body]);

    if (step.choices && step.choices.length > 0) {
      step.choices.forEach((choice, idx) => {
        const bx = -cardW / 2 + 162 + idx * 430;
        const by = cardH / 2 - 36;
        const btnBg = this.add.graphics();
        btnBg.fillStyle(idx === 0 ? PALETTE.burgundy : PALETTE.sage, 1);
        btnBg.fillRoundedRect(bx, by - 22, 410, 44, 12);
        const btnTxt = this.add.text(bx + 205, by, choice.label, {
          fontFamily: '"Cormorant Garamond", Georgia, serif',
          fontStyle: 'bold',
          fontSize: '20px',
          color: PALETTE.parchmentHex
        }).setOrigin(0.5);
        const hit = this.add.zone(bx + 205, by, 410, 44).setInteractive({ useHandCursor: true });
        hit.on('pointerdown', (p, lx, ly, ev) => {
          ev.stopPropagation();
          this._advanceDialogue(idx);
        });
        c.add([btnBg, btnTxt, hit]);
      });
    } else {
      const nextHint = this.add.text(cardW / 2 - 28, cardH / 2 - 22, 'Toca para continuar ▸', {
        fontFamily: '"Cormorant Garamond", Georgia, serif',
        fontStyle: 'italic',
        fontSize: '19px',
        color: PALETTE.burgundyHex
      }).setOrigin(1, 0.5);
      const hit = this.add.zone(0, 0, cardW, cardH).setInteractive({ useHandCursor: true });
      hit.on('pointerdown', (p, lx, ly, ev) => {
        ev.stopPropagation();
        this._advanceDialogue(null);
      });
      c.add([nextHint, hit]);
    }

    this.dialogueContainer = c;
  }

  _advanceDialogue(choiceIdx) {
    const res = narrativeBridge.advance(choiceIdx);
    const room = this.scene.get('RoomScene');
    if (res.actions?.length) {
      room?.executeNarrativeActions(res.actions);
    }
    if (res.done || !res.step) {
      if (this.dialogueContainer) {
        this.dialogueContainer.destroy();
        this.dialogueContainer = null;
      }
      if (room) room.dialogueActive = false;
    } else {
      this.showDialogueStep(res.step);
    }
  }

  _toggleDiaryDrawer() {
    if (this.drawerContainer) {
      this.drawerContainer.destroy();
      this.drawerContainer = null;
      return;
    }
    const { WIDTH, HEIGHT } = GAME_CONFIG;
    const c = this.add.container(WIDTH / 2, HEIGHT / 2).setDepth(450);
    const dim = this.add.rectangle(0, 0, WIDTH, HEIGHT, PALETTE.plumShadow, 0.65).setInteractive();
    const panel = this.add.graphics();
    panel.fillStyle(PALETTE.parchment, 0.98);
    panel.fillRoundedRect(-420, -240, 840, 480, 20);
    panel.lineStyle(3, PALETTE.burgundy, 0.9);
    panel.strokeRoundedRect(-420, -240, 840, 480, 20);

    const title = this.add.text(0, -198, 'DIARIO DE PISTAS Y BAÚL', {
      fontFamily: '"Cinzel Decorative", Georgia, serif',
      fontSize: '26px',
      color: PALETTE.burgundyHex
    }).setOrigin(0.5);

    const pts = saveManager.state.housePoints;
    const houses = this.add.text(
      0,
      -152,
      `Gryffindor: ${pts.gryffindor}   ·   Slytherin: ${pts.slytherin}   ·   Ravenclaw: ${pts.ravenclaw}   ·   Hufflepuff: ${pts.hufflepuff}`,
      { fontFamily: '"Cormorant Garamond", Georgia, serif', fontStyle: 'bold', fontSize: '20px', color: PALETTE.sageHex }
    ).setOrigin(0.5);

    const entries = saveManager.state.diaryEntries.slice(0, 5).map((e) => `✦ ${e}`).join('\n\n');
    const body = this.add.text(-370, -108, entries, {
      fontFamily: '"Cormorant Garamond", Georgia, serif',
      fontSize: '22px',
      color: PALETTE.warmBrownHex,
      wordWrap: { width: 740 }
    });

    const closeBtn = this.add.text(0, 198, '[ Cerrar Diario ]', {
      fontFamily: '"Cinzel Decorative", Georgia, serif',
      fontSize: '20px',
      color: PALETTE.burgundyHex
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    const close = () => {
      if (this.drawerContainer) {
        this.drawerContainer.destroy();
        this.drawerContainer = null;
      }
    };
    dim.on('pointerdown', close);
    closeBtn.on('pointerdown', close);

    c.add([dim, panel, title, houses, body, closeBtn]);
    this.drawerContainer = c;
  }
}
