import { GAME_CONFIG } from '../config/palette.js';

/**
 * Gestiona a los compañeros del trío (Hermione y Ron) siguiendo a Harry
 * dentro del polígono 2.5D con respiración suave y Z-sorting real.
 */
export class CompanionSystem {
  constructor(scene, companionIds = [], startPos = { x: 200, y: 580 }) {
    this.scene = scene;
    this.members = [];

    companionIds.forEach((id, idx) => {
      const x = startPos.x - (idx + 1) * 70;
      const y = startPos.y + (idx % 2 === 0 ? -12 : 12);
      const sprite = scene.add.image(x, y, `char_${id}`).setOrigin(0.5, 0.96);
      const shadow = scene.add.image(x, y, 'char_shadow').setOrigin(0.5, 0.5);
      this.members.push({ id, sprite, shadow, bobPhase: idx * 1.7 });
    });
  }

  update(dt, time, leaderPos, walkbox, stealthAlpha = 1) {
    const sec = dt / 1000;
    let anchor = leaderPos;

    for (let i = 0; i < this.members.length; i++) {
      const m = this.members[i];
      const dx = anchor.x - m.sprite.x;
      const dy = anchor.y - m.sprite.y;
      const dist = Math.hypot(dx, dy);
      const desired = GAME_CONFIG.COMPANION_FOLLOW_DIST;

      if (dist > desired) {
        const speed = Math.min(GAME_CONFIG.PLAYER_SPEED * 0.94, (dist - desired) * 3.4 + 80);
        const nx = m.sprite.x + (dx / dist) * speed * sec;
        const ny = m.sprite.y + (dy / dist) * speed * sec;
        const resolved = walkbox.resolveMove(m.sprite.x, m.sprite.y, nx, ny);
        m.sprite.x = resolved.x;
        m.sprite.y = resolved.y;
        m.sprite.setFlipX(dx < -4);
        m.bobPhase += sec * 10;
      }

      const scale = walkbox.getScaleAtY(m.sprite.y);
      const breathe = 1 + Math.sin(time * 0.003 + i) * 0.014;
      const walkBounce = dist > desired ? Math.abs(Math.sin(m.bobPhase)) * 5 : 0;

      m.sprite.setScale(scale, scale * breathe);
      m.sprite.setDepth(m.sprite.y);
      m.sprite.setAlpha(stealthAlpha);
      m.sprite.setOrigin(0.5, 0.96 + walkBounce * 0.008);
      m.shadow.setPosition(m.sprite.x, m.sprite.y).setScale(scale).setDepth(m.sprite.y - 2).setAlpha(stealthAlpha * 0.8);

      anchor = { x: m.sprite.x, y: m.sprite.y };
    }
  }

  destroy() {
    for (const m of this.members) {
      m.sprite.destroy();
      m.shadow.destroy();
    }
  }
}
