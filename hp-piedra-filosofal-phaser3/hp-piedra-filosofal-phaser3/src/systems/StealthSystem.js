import { PALETTE } from '../config/palette.js';
import { audioManager } from '../core/AudioManager.js';

/**
 * Sistema de sigilo 2.5D con patrullas (Filch / Sra. Norris), conos de visión,
 * escondites (tapices, setos) y encantamiento Desilusionador / Capa Invisible.
 */
export class StealthSystem {
  constructor(scene, patrolConfigs = [], hideSpots = []) {
    this.scene = scene;
    this.hideSpots = hideSpots;
    this.suspicion = 0; // 0..100
    this.isHidden = false;
    this.invisibilityTimer = 0;
    this.patrols = [];

    this.coneGraphics = scene.add.graphics().setDepth(420);

    for (const cfg of patrolConfigs) {
      const start = cfg.waypoints[0];
      const sprite = scene.add.image(start.x, start.y, cfg.sprite || 'char_filch').setOrigin(0.5, 0.96);
      const shadow = scene.add.image(start.x, start.y, 'char_shadow').setOrigin(0.5, 0.5);
      let lanternLight = null;
      if (scene.lightsActive) {
        lanternLight = scene.lights.addLight(start.x, start.y - 60, 260, PALETTE.candleGlow, 1.4);
      }
      this.patrols.push({
        ...cfg,
        sprite,
        shadow,
        lanternLight,
        wpIndex: 0,
        facing: 1,
        waitTimer: 0
      });
    }
  }

  activateCloak(durationMs = 6500) {
    this.invisibilityTimer = durationMs;
  }

  update(dt, playerPos, walkbox, onCaught) {
    if (this.patrols.length === 0) return;
    const sec = dt / 1000;

    if (this.invisibilityTimer > 0) {
      this.invisibilityTimer = Math.max(0, this.invisibilityTimer - dt);
    }

    // Comprobar si el jugador está dentro de un escondite (tapiz/seto)
    const inHideSpot = this.hideSpots.some((spot) => {
      return Math.hypot(playerPos.x - spot.x, playerPos.y - spot.y) <= spot.radius;
    });
    this.isHidden = inHideSpot || this.invisibilityTimer > 0;

    this.coneGraphics.clear();
    let seenNow = false;

    for (const p of this.patrols) {
      // Movimiento entre waypoints
      if (p.waitTimer > 0) {
        p.waitTimer -= dt;
      } else {
        const target = p.waypoints[p.wpIndex];
        const dx = target.x - p.sprite.x;
        const dy = target.y - p.sprite.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 10) {
          p.waitTimer = p.pauseMs ?? 1200;
          p.wpIndex = (p.wpIndex + 1) % p.waypoints.length;
        } else {
          const speed = p.speed ?? 95;
          p.sprite.x += (dx / dist) * speed * sec;
          p.sprite.y += (dy / dist) * speed * sec;
          p.facing = dx >= 0 ? 1 : -1;
          p.sprite.setFlipX(p.facing < 0);
        }
      }

      // Profundidad 2.5D y balanceo sutil
      const scale = walkbox.getScaleAtY(p.sprite.y);
      p.sprite.setScale(scale);
      p.sprite.setDepth(p.sprite.y);
      p.shadow.setPosition(p.sprite.x, p.sprite.y).setScale(scale).setDepth(p.sprite.y - 2);
      if (p.lanternLight) {
        p.lanternLight.x = p.sprite.x + p.facing * 32;
        p.lanternLight.y = p.sprite.y - 68 * scale;
      }

      // Cono de visión del farol
      const range = p.visionRange ?? 270;
      const originX = p.sprite.x + p.facing * 20;
      const originY = p.sprite.y - 54 * scale;
      const tipX = originX + p.facing * range;

      const coneColor = this.suspicion > 45 ? PALETTE.alertRed : PALETTE.candleGlow;
      this.coneGraphics.fillStyle(coneColor, this.suspicion > 45 ? 0.22 : 0.14);
      this.coneGraphics.beginPath();
      this.coneGraphics.moveTo(originX, originY);
      this.coneGraphics.lineTo(tipX, p.sprite.y - 125);
      this.coneGraphics.lineTo(tipX, p.sprite.y + 45);
      this.coneGraphics.closePath();
      this.coneGraphics.fillPath();

      // Detección
      if (!this.isHidden) {
        const dxP = playerPos.x - originX;
        const dyP = Math.abs(playerPos.y - p.sprite.y);
        const inFront = (dxP * p.facing) > 0 && Math.abs(dxP) < range;
        if (inFront && dyP < 88) {
          seenNow = true;
        }
      }
    }

    if (seenNow) {
      const prev = this.suspicion;
      this.suspicion = Math.min(100, this.suspicion + 52 * sec);
      if (prev < 20 && this.suspicion >= 20) {
        audioManager.playAlert();
      }
      if (this.suspicion >= 100 && onCaught) {
        this.suspicion = 0;
        onCaught();
      }
    } else {
      this.suspicion = Math.max(0, this.suspicion - 28 * sec);
    }
  }

  destroy() {
    this.coneGraphics.destroy();
    for (const p of this.patrols) {
      p.sprite.destroy();
      p.shadow.destroy();
    }
  }
}
