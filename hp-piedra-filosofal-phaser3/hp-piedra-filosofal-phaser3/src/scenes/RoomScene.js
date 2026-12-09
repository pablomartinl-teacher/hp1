import Phaser from 'phaser';
import { PALETTE, GAME_CONFIG } from '../config/palette.js';
import { AssetLoader } from '../core/AssetLoader.js';
import { saveManager } from '../core/SaveManager.js';
import { audioManager } from '../core/AudioManager.js';
import { Walkbox25D } from '../systems/Walkbox25D.js';
import { StealthSystem } from '../systems/StealthSystem.js';
import { CompanionSystem } from '../systems/CompanionSystem.js';
import { narrativeBridge } from '../systems/NarrativeBridge.js';

/**
 * Escena Maestra 2.5D guiada por datos (room.json).
 * Cualquier habitación de los 17 capítulos se carga aquí sin duplicar código:
 *  - Capas con paralaje (fondo, arquitectura con Light2D, plano 2.5D con Z-sorting, proscenio)
 *  - Walkbox poligonal con escalado de profundidad
 *  - Patrullas de sigilo, escondites y compañeros
 *  - Comunicación limpia con HUDScene y SpellOverlayScene
 */
export class RoomScene extends Phaser.Scene {
  constructor() {
    super('RoomScene');
  }

  init(data) {
    this.roomId = data?.roomId || saveManager.state.roomId || 'corridor_3f';
    this.spawnId = data?.spawnId || 'entry_left';
    this.roomData = null;
    this.walkTarget = null;
    this.pendingHotspot = null;
    this.joystickVec = { x: 0, y: 0 };
    this.dialogueActive = false;
    this.lightsActive = false;
    this.roomLights = [];
  }

  async create() {
    const res = await fetch(`./assets/rooms/${this.roomId}/room.json`);
    this.roomData = await res.json();

    saveManager.state.roomId = this.roomId;
    saveManager.state.chapter = this.roomData.chapter || saveManager.state.chapter;
    saveManager.save();

    // Intentar cargar arte real si el usuario ya lo colocó en public/assets/rooms/<id>/
    await this._loadOptionalRoomArt(this.roomData);
    AssetLoader.ensureRoomFallbacks(this, this.roomData);

    this._buildRoom();
    this._launchHUD();
    this._bindEvents();

    // PostFX tradigital de papel prensado en frío (solo WebGL)
    if (this.game.renderer.type === Phaser.WEBGL) {
      this.cameras.main.setPostPipeline('TradigitalPaperFX');
    }

    // Intro narrativa la primera vez que entras en la sala
    if (this.roomData.introNode && !saveManager.getFlag(`seen_${this.roomId}`)) {
      saveManager.setFlag(`seen_${this.roomId}`, true);
      this.time.delayedCall(350, () => this.openDialogue(this.roomData.introNode));
    }
  }

  async _loadOptionalRoomArt(roomData) {
    const bgPath = roomData.layers?.backdrop;
    const fgPath = roomData.layers?.foreground;
    const normPath = roomData.layers?.backdropNormal;

    const hasBg = bgPath ? await AssetLoader.assetExists(`./${bgPath}`) : false;
    const hasNorm = normPath ? await AssetLoader.assetExists(`./${normPath}`) : false;
    const hasFg = fgPath ? await AssetLoader.assetExists(`./${fgPath}`) : false;

    if (!hasBg && !hasFg) return;

    await new Promise((resolve) => {
      if (hasBg) {
        const key = `room_${roomData.id}_bg`;
        if (hasNorm) {
          this.load.image(key, [`./${bgPath}`, `./${normPath}`]);
        } else {
          this.load.image(key, `./${bgPath}`);
        }
      }
      if (hasFg) {
        this.load.image(`room_${roomData.id}_fg`, `./${fgPath}`);
      }
      this.load.once('complete', resolve);
      this.load.start();
    });
  }

  _buildRoom() {
    const rd = this.roomData;
    const w = rd.worldWidth;
    const h = rd.worldHeight;

    // Iluminación dinámica Light2D en WebGL
    if (this.game.renderer.type === Phaser.WEBGL) {
      this.lights.enable();
      this.lights.setAmbientColor(parseInt(rd.ambientColor || '0xB89EB2', 16));
      this.lightsActive = true;
    }

    // Capa 1 y 2: Escenario arquitectónico
    const bg = this.add.image(0, 0, `room_${rd.id}_bg`).setOrigin(0, 0).setDepth(10);
    if (this.lightsActive) {
      bg.setPipeline('Light2D');
    }

    // Luces puntuales cálidas / mágicas
    this.roomLights = [];
    for (const l of rd.lights || []) {
      const color = parseInt(l.color, 16);
      const glow = this.add.image(l.x, l.y, color === PALETTE.magicCyan ? 'fx_glow_cyan' : 'fx_glow_warm')
        .setScale(2.1)
        .setBlendMode(Phaser.BlendModes.SCREEN)
        .setAlpha(0.45)
        .setDepth(410);
      let light = null;
      if (this.lightsActive) {
        light = this.lights.addLight(l.x, l.y, l.radius, color, l.intensity);
      }
      this.roomLights.push({ cfg: l, light, glow, active: true });
    }

    // Walkbox 2.5D
    this.walkbox = new Walkbox25D(rd.walkbox);

    // Jugador principal
    const spawn = rd.spawns?.[this.spawnId] || { x: 240, y: 580 };
    this.playerShadow = this.add.image(spawn.x, spawn.y, 'char_shadow').setOrigin(0.5, 0.5);
    this.player = this.add.image(spawn.x, spawn.y, rd.playerSprite || 'char_harry').setOrigin(0.5, 0.96);
    this.playerBob = 0;

    // Luz suave que sigue al jugador (varita / ambiente)
    this.playerLight = this.lightsActive
      ? this.lights.addLight(spawn.x, spawn.y - 70, 220, PALETTE.magicCyan, 0.45)
      : null;

    // Compañeros (Hermione / Ron)
    this.companions = new CompanionSystem(this, rd.companions || [], spawn);

    // NPCs estáticos (ej. McGonagall como gato)
    for (const npc of rd.npcs || []) {
      this.add.image(npc.x, npc.y, npc.sprite).setOrigin(0.5, 0.96).setDepth(npc.y);
    }

    // Sistema de sigilo y patrullas (Filch)
    this.stealth = new StealthSystem(this, rd.patrols || [], rd.hideSpots || []);

    // Puntos interactivos (hotspots) con brillo mágico sutil
    this.hotspotMarkers = [];
    for (const hs of rd.hotspots || []) {
      const marker = this.add.image(hs.x, hs.y, 'fx_glow_cyan')
        .setScale(0.55)
        .setAlpha(0.52)
        .setDepth(430)
        .setInteractive({ useHandCursor: true });

      const label = this.add.text(hs.x, hs.y - 34, hs.label, {
        fontFamily: '"Cormorant Garamond", Georgia, serif',
        fontStyle: 'bold',
        fontSize: '19px',
        color: PALETTE.parchmentHex,
        backgroundColor: 'rgba(42, 23, 40, 0.72)',
        padding: { x: 8, y: 3 }
      }).setOrigin(0.5).setDepth(435);

      marker.on('pointerdown', (pointer, lx, ly, event) => {
        event.stopPropagation();
        if (this.dialogueActive) return;
        this.walkTarget = { x: hs.interactX ?? hs.x, y: hs.interactY ?? hs.y };
        this.pendingHotspot = hs;
      });

      this.hotspotMarkers.push({ hs, marker, label });
    }

    // Capa 4: Telón teatral en primer plano (proscenio con paralaje suave)
    this.foreground = this.add.image(0, 0, `room_${rd.id}_fg`)
      .setOrigin(0, 0)
      .setDepth(900)
      .setScrollFactor(1.08, 1);

    // Partículas mágicas flotantes en toda la estancia
    this.add.particles(0, 0, 'fx_mote', {
      x: { min: 40, max: w - 40 },
      y: { min: 60, max: h - 90 },
      speedY: { min: -14, max: -4 },
      speedX: { min: -6, max: 6 },
      scale: { start: 0.14, end: 0.02 },
      alpha: { start: 0.55, end: 0 },
      lifespan: 4200,
      frequency: 190
    }).setDepth(850);

    // Cámara 2.5D con seguimiento suave
    this.cameras.main.setBounds(0, 0, w, h);
    this.cameras.main.startFollow(this.player, true, 0.09, 0.09);

    // Toque directo en el suelo para caminar (Point & Tap móvil)
    this.input.on('pointerdown', (pointer) => {
      if (this.dialogueActive) return;
      // Ignorar zona del joystick izquierdo si el jugador está arrastrando desde el HUD
      if (pointer.x < GAME_CONFIG.WIDTH * 0.28 && pointer.y > GAME_CONFIG.HEIGHT * 0.55) return;
      const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const clamped = this.walkbox.clampToWalkable(worldPt.x, worldPt.y);
      this.walkTarget = clamped;
      this.pendingHotspot = null;

      // Onda táctil dorada en el suelo
      const ring = this.add.circle(clamped.x, clamped.y, 8, PALETTE.magicCyan, 0.0)
        .setStrokeStyle(2.5, PALETTE.magicCyan, 0.85)
        .setDepth(425);
      this.tweens.add({
        targets: ring,
        scale: 3.1,
        alpha: 0,
        duration: 420,
        onComplete: () => ring.destroy()
      });
    });
  }

  _launchHUD() {
    if (this.scene.isActive('HUDScene')) {
      this.scene.stop('HUDScene');
    }
    this.scene.launch('HUDScene', { roomData: this.roomData });
  }

  _bindEvents() {
    this.events.off('hud:joystick');
    this.events.off('hud:openWand');
    this.events.off('hud:dialogueClosed');
    this.events.off('hud:switchRoom');
    this.events.off('spell:result');

    this.events.on('hud:joystick', (vec) => {
      this.joystickVec = vec;
      if (Math.hypot(vec.x, vec.y) > 0.1) {
        this.walkTarget = null;
        this.pendingHotspot = null;
      }
    });

    this.events.on('hud:openWand', (opts = {}) => {
      if (this.dialogueActive) return;
      this.scene.pause('RoomScene');
      this.scene.launch('SpellOverlayScene', {
        targetSpellId: opts.spellId || null,
        targetId: opts.targetId || null
      });
    });

    this.events.on('hud:switchRoom', (roomId) => {
      this._transitionToRoom(roomId, 'entry_left');
    });

    this.events.on('spell:result', ({ spellId, matched, targetId }) => {
      this.scene.resume('RoomScene');
      if (!matched) {
        audioManager.playSpellFail();
        this._spawnBurst(this.player.x, this.player.y - 70, 'fx_glow_warm', 8);
        return;
      }
      audioManager.playSpellSuccess();
      this._spawnBurst(this.player.x, this.player.y - 70, 'fx_glow_cyan', 22);
      this._handleSpellEffect(spellId, targetId);
    });
  }

  _handleSpellEffect(spellId, targetId) {
    if (spellId === 'desilusionador') {
      this.stealth.activateCloak(7000);
      this.scene.get('HUDScene')?.showToast('✦ Encantamiento Desilusionador activo (7 s)');
      return;
    }

    if (spellId === 'lumos') {
      if (this.playerLight) {
        this.playerLight.setIntensity(1.65).setRadius(380);
        this.time.delayedCall(6000, () => {
          if (this.playerLight) this.playerLight.setIntensity(0.45).setRadius(220);
        });
      }
      this.scene.get('HUDScene')?.showToast('✦ Lumos ilumina los detalles ocultos del corredor');
      return;
    }

    // Buscar hotspot cercano o explícito que reaccione al encantamiento
    const hs = (this.roomData.hotspots || []).find((h) => {
      const idMatch = targetId && h.id === targetId;
      const nearMatch = Math.hypot(this.player.x - (h.interactX ?? h.x), this.player.y - (h.interactY ?? h.y)) < 180;
      return (idMatch || nearMatch) && h.spellReaction && h.spellReaction[spellId];
    });

    if (hs) {
      audioManager.playLockClick();
      this.openDialogue(hs.spellReaction[spellId]);
    } else {
      this.scene.get('HUDScene')?.showToast(`✦ Lanzaste ${spellId}, pero no hay objetivo cerca.`);
    }
  }

  openDialogue(nodeId) {
    const firstStep = narrativeBridge.startNode(nodeId);
    if (!firstStep) return;
    this.dialogueActive = true;
    this.walkTarget = null;
    this.scene.get('HUDScene')?.showDialogueStep(firstStep);
  }

  executeNarrativeActions(actions = []) {
    for (const act of actions) {
      if (act.type === 'flag') saveManager.setFlag(act.key, act.value);
      if (act.type === 'diary') saveManager.addDiary(act.text);
      if (act.type === 'points') {
        saveManager.addHousePoints(act.house, act.amount);
        this.scene.get('HUDScene')?.showToast(`+${act.amount} puntos para ${act.house.toUpperCase()}`);
      }
      if (act.type === 'castSpell') {
        this.dialogueActive = false;
        this.scene.pause('RoomScene');
        this.scene.launch('SpellOverlayScene', {
          targetSpellId: act.spellId,
          targetId: act.targetId
        });
      }
      if (act.type === 'gotoRoom') {
        this._transitionToRoom(act.roomId, act.spawnId || 'entry_left');
      }
    }
  }

  _transitionToRoom(roomId, spawnId) {
    audioManager.playPageTurn();
    this.cameras.main.fadeOut(320, 42, 23, 40);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.stop('HUDScene');
      this.scene.restart({ roomId, spawnId });
    });
  }

  _spawnBurst(x, y, key, count) {
    const p = this.add.particles(x, y, key, {
      speed: { min: 40, max: 165 },
      scale: { start: 0.35, end: 0 },
      alpha: { start: 0.9, end: 0 },
      lifespan: 650,
      blendMode: 'ADD',
      emitting: false
    }).setDepth(860);
    p.explode(count);
    this.time.delayedCall(750, () => p.destroy());
  }

  update(time, dt) {
    if (!this.roomData || !this.player) return;

    // Parpadeo cálido de velas / farolas
    for (let i = 0; i < this.roomLights.length; i++) {
      const rl = this.roomLights[i];
      if (!rl.active) continue;
      if (rl.cfg.flicker) {
        const wave = Math.sin(time * 0.006 + i * 2.1) * 0.12 + Math.cos(time * 0.011 + i) * 0.06;
        if (rl.light) rl.light.setIntensity(rl.cfg.intensity + wave);
        rl.glow.setAlpha(0.42 + wave * 0.5);
      }
    }

    // Pulsación suave de indicadores interactivos
    for (const hm of this.hotspotMarkers) {
      hm.marker.setScale(0.5 + Math.sin(time * 0.004) * 0.08);
    }

    if (this.dialogueActive) return;

    const sec = dt / 1000;
    let vx = 0;
    let vy = 0;

    // Prioridad 1: Joystick virtual
    if (Math.hypot(this.joystickVec.x, this.joystickVec.y) > 0.1) {
      vx = this.joystickVec.x * GAME_CONFIG.PLAYER_SPEED;
      vy = this.joystickVec.y * GAME_CONFIG.PLAYER_SPEED * 0.62;
    } else if (this.walkTarget) {
      // Prioridad 2: Toque directo en suelo
      const dx = this.walkTarget.x - this.player.x;
      const dy = this.walkTarget.y - this.player.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 14) {
        this.walkTarget = null;
        if (this.pendingHotspot) {
          const hs = this.pendingHotspot;
          this.pendingHotspot = null;
          this._triggerHotspot(hs);
        }
      } else {
        vx = (dx / dist) * GAME_CONFIG.PLAYER_SPEED;
        vy = (dy / dist) * GAME_CONFIG.PLAYER_SPEED * 0.72;
      }
    }

    const moving = Math.hypot(vx, vy) > 5;
    if (moving) {
      const next = this.walkbox.resolveMove(
        this.player.x,
        this.player.y,
        this.player.x + vx * sec,
        this.player.y + vy * sec
      );
      this.player.x = next.x;
      this.player.y = next.y;
      if (Math.abs(vx) > 8) this.player.setFlipX(vx < 0);
      this.playerBob += sec * 11;
      audioManager.playFootstep(this.roomData.surface);
    }

    // Escalado 2.5D y Z-sorting
    const scale = this.walkbox.getScaleAtY(this.player.y);
    const breathe = 1 + Math.sin(time * 0.0032) * 0.015;
    const bounce = moving ? Math.abs(Math.sin(this.playerBob)) * 4.5 : 0;

    this.player.setScale(scale, scale * breathe);
    this.player.setDepth(this.player.y);
    this.playerShadow.setPosition(this.player.x, this.player.y).setScale(scale).setDepth(this.player.y - 2);
    if (this.playerLight) {
      this.playerLight.x = this.player.x;
      this.playerLight.y = this.player.y - 72 * scale;
    }

    // Sigilo y patrullas
    this.stealth.update(dt, { x: this.player.x, y: this.player.y }, this.walkbox, () => {
      const entry = this.roomData.spawns?.entry_left || { x: 220, y: 585 };
      this.player.setPosition(entry.x, entry.y);
      this.walkTarget = null;
      this.openDialogue('filch_caught');
    });

    const stealthAlpha = this.stealth.isHidden ? 0.42 : 1;
    this.player.setAlpha(stealthAlpha);
    this.player.setOrigin(0.5, 0.96 + bounce * 0.008);

    // Compañeros
    this.companions.update(dt, time, { x: this.player.x, y: this.player.y }, this.walkbox, stealthAlpha);

    // Sincronizar sospecha con HUD
    this.scene.get('HUDScene')?.updateStealthUI(this.stealth.suspicion, this.stealth.isHidden);
  }

  _triggerHotspot(hs) {
    // Mecánica especial del Apagador en Privet Drive
    if (typeof hs.deluminatorLampIndex === 'number') {
      const rl = this.roomLights[hs.deluminatorLampIndex];
      if (rl && rl.active) {
        rl.active = false;
        if (rl.light) rl.light.setIntensity(0);
        rl.glow.setVisible(false);
        audioManager.playDeluminator();
        this._spawnBurst(hs.x, hs.y, 'fx_glow_warm', 18);
        this.scene.get('HUDScene')?.showToast('✦ Luz absorbida con el Apagador de plata');
      }
    }
    if (hs.storyNode) {
      this.openDialogue(hs.storyNode);
    }
  }
}
