/**
 * Sistema de navegación y profundidad 2.5D.
 * - Define un polígono transitable (walkbox) por sala.
 * - Calcula automáticamente la escala del personaje según su posición Y (perspectiva).
 * - Evita que el jugador salga del suelo o atraviese obstáculos internos.
 */
export class Walkbox25D {
  constructor(config) {
    this.polygon = config.polygon || [
      { x: 80, y: 500 },
      { x: 1840, y: 500 },
      { x: 1840, y: 675 },
      { x: 80, y: 675 }
    ];
    this.obstacles = config.obstacles || [];
    this.yMin = config.yMin ?? 490;
    this.yMax = config.yMax ?? 680;
    this.scaleMin = config.scaleMin ?? 0.78;
    this.scaleMax = config.scaleMax ?? 1.14;
  }

  getScaleAtY(y) {
    const t = Math.max(0, Math.min(1, (y - this.yMin) / Math.max(1, this.yMax - this.yMin)));
    return this.scaleMin + (this.scaleMax - this.scaleMin) * t;
  }

  isWalkable(x, y) {
    if (!this._pointInPoly(x, y, this.polygon)) return false;
    for (const obs of this.obstacles) {
      if (this._pointInPoly(x, y, obs)) return false;
    }
    return true;
  }

  /**
   * Mueve un punto de (fromX, fromY) hacia (toX, toY) deslizando sobre bordes del walkbox.
   */
  resolveMove(fromX, fromY, toX, toY) {
    if (this.isWalkable(toX, toY)) {
      return { x: toX, y: toY };
    }
    if (this.isWalkable(toX, fromY)) {
      return { x: toX, y: fromY };
    }
    if (this.isWalkable(fromX, toY)) {
      return { x: fromX, y: toY };
    }
    return { x: fromX, y: fromY };
  }

  clampToWalkable(x, y) {
    if (this.isWalkable(x, y)) return { x, y };
    let best = { x, y };
    let minDist = Infinity;
    const pts = this.polygon;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const p = this._closestPointOnSegment(x, y, a.x, a.y, b.x, b.y);
      const d = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (d < minDist) {
        minDist = d;
        best = p;
      }
    }
    return best;
  }

  _pointInPoly(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x, yi = poly[i].y;
      const xj = poly[j].x, yj = poly[j].y;
      const intersect = ((yi > y) !== (yj > y)) &&
        (x < ((xj - xi) * (y - yi)) / (yj - yi + 0.00001) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  _closestPointOnSegment(px, py, ax, ay, bx, by) {
    const abx = bx - ax;
    const aby = by - ay;
    const lenSq = abx * abx + aby * aby;
    if (lenSq === 0) return { x: ax, y: ay };
    const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
    return { x: ax + t * abx, y: ay + t * aby };
  }
}
