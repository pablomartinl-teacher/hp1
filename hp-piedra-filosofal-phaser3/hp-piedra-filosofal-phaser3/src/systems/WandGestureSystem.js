/**
 * Reconocedor de gestos táctiles de varita basado en el algoritmo $1 Unistroke Recognizer.
 * Permite detectar trazos reales hechos con el dedo en móvil y tablet con alta tolerancia natural.
 */
const NUM_POINTS = 64;
const SQUARE_SIZE = 250.0;
const HALF_DIAGONAL = 0.5 * Math.sqrt(SQUARE_SIZE * SQUARE_SIZE * 2);
const ANGLE_RANGE = (45 * Math.PI) / 180;
const ANGLE_PRECISION = (2 * Math.PI) / 180;
const PHI = 0.5 * (-1.0 + Math.sqrt(5.0));

export const SPELL_BOOK = {
  alohomora: {
    id: 'alohomora',
    name: 'Alohomora',
    subtitle: 'Abre cerraduras bloqueadas',
    hint: 'Traza una «S» fluida en forma de ojo de cerradura (de arriba a abajo).',
    color: '#75E1DB',
    guide: [
      { x: 170, y: 40 }, { x: 110, y: 25 }, { x: 70, y: 65 },
      { x: 120, y: 120 }, { x: 180, y: 165 }, { x: 140, y: 220 }, { x: 75, y: 210 }
    ]
  },
  wingardium_leviosa: {
    id: 'wingardium_leviosa',
    name: 'Wingardium Leviosa',
    subtitle: 'Agitar y golpear — Levita objetos',
    hint: 'Traza una onda hacia la derecha y termina con un golpe rápido hacia arriba.',
    color: '#FFC978',
    guide: [
      { x: 30, y: 150 }, { x: 80, y: 195 }, { x: 135, y: 145 },
      { x: 185, y: 175 }, { x: 225, y: 60 }
    ]
  },
  lumos: {
    id: 'lumos',
    name: 'Lumos',
    subtitle: 'Ilumina rincones oscuros y revela pistas',
    hint: 'Traza una «V» invertida (sube en pico y baja).',
    color: '#FFF5CC',
    guide: [
      { x: 50, y: 205 }, { x: 125, y: 40 }, { x: 200, y: 205 }
    ]
  },
  desilusionador: {
    id: 'desilusionador',
    name: 'Encantamiento Desilusionador',
    subtitle: 'Oculta tu silueta brevemente en sigilo',
    hint: 'Traza un arco amplio en forma de capa protectora.',
    color: '#C88B92',
    guide: [
      { x: 40, y: 190 }, { x: 65, y: 90 }, { x: 125, y: 45 },
      { x: 185, y: 90 }, { x: 210, y: 190 }
    ]
  }
};

export class WandGestureSystem {
  constructor() {
    this.templates = Object.values(SPELL_BOOK).map((spell) => ({
      id: spell.id,
      name: spell.name,
      points: this._normalize(spell.guide)
    }));
  }

  /**
   * Evalúa un trazo de puntos [{x, y}] y devuelve { spellId, score, matched }.
   * Si se pasa targetSpellId, prioriza validar contra ese encantamiento.
   */
  recognize(rawPoints, targetSpellId = null) {
    if (!rawPoints || rawPoints.length < 8) {
      return { spellId: null, score: 0, matched: false };
    }
    const candidate = this._normalize(rawPoints);
    const pool = targetSpellId
      ? this.templates.filter((t) => t.id === targetSpellId)
      : this.templates;

    let bestDist = Infinity;
    let bestTemplate = null;

    for (const tpl of pool) {
      const d = this._distanceAtBestAngle(candidate, tpl.points, -ANGLE_RANGE, ANGLE_RANGE, ANGLE_PRECISION);
      if (d < bestDist) {
        bestDist = d;
        bestTemplate = tpl;
      }
    }

    const score = Math.max(0, 1.0 - bestDist / HALF_DIAGONAL);
    const threshold = targetSpellId ? 0.66 : 0.72;
    return {
      spellId: bestTemplate ? bestTemplate.id : null,
      score,
      matched: score >= threshold
    };
  }

  _normalize(points) {
    let pts = this._resample(points, NUM_POINTS);
    const radians = this._indicativeAngle(pts);
    pts = this._rotateBy(pts, -radians * 0.25); // Conserva orientación general del hechizo
    pts = this._scaleTo(pts, SQUARE_SIZE);
    pts = this._translateTo(pts, { x: 0, y: 0 });
    return pts;
  }

  _resample(points, n) {
    const I = this._pathLength(points) / (n - 1);
    let D = 0.0;
    const src = points.map((p) => ({ x: p.x, y: p.y }));
    const newPts = [src[0]];
    for (let i = 1; i < src.length; i++) {
      const d = this._dist(src[i - 1], src[i]);
      if (D + d >= I && d > 0) {
        const qx = src[i - 1].x + ((I - D) / d) * (src[i].x - src[i - 1].x);
        const qy = src[i - 1].y + ((I - D) / d) * (src[i].y - src[i - 1].y);
        const q = { x: qx, y: qy };
        newPts.push(q);
        src.splice(i, 0, q);
        D = 0.0;
      } else {
        D += d;
      }
    }
    while (newPts.length < n) {
      newPts.push({ ...src[src.length - 1] });
    }
    return newPts;
  }

  _indicativeAngle(points) {
    const c = this._centroid(points);
    return Math.atan2(c.y - points[0].y, c.x - points[0].x);
  }

  _rotateBy(points, radians) {
    const c = this._centroid(points);
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);
    return points.map((p) => ({
      x: (p.x - c.x) * cos - (p.y - c.y) * sin + c.x,
      y: (p.x - c.x) * sin + (p.y - c.y) * cos + c.y
    }));
  }

  _scaleTo(points, size) {
    const box = this._boundingBox(points);
    const w = Math.max(1, box.width);
    const h = Math.max(1, box.height);
    return points.map((p) => ({
      x: p.x * (size / w),
      y: p.y * (size / h)
    }));
  }

  _translateTo(points, pt) {
    const c = this._centroid(points);
    return points.map((p) => ({
      x: p.x + pt.x - c.x,
      y: p.y + pt.y - c.y
    }));
  }

  _distanceAtBestAngle(points, tpl, a, b, threshold) {
    let x1 = PHI * a + (1.0 - PHI) * b;
    let f1 = this._distanceAtAngle(points, tpl, x1);
    let x2 = (1.0 - PHI) * a + PHI * b;
    let f2 = this._distanceAtAngle(points, tpl, x2);
    while (Math.abs(b - a) > threshold) {
      if (f1 < f2) {
        b = x2;
        x2 = x1;
        f2 = f1;
        x1 = PHI * a + (1.0 - PHI) * b;
        f1 = this._distanceAtAngle(points, tpl, x1);
      } else {
        a = x1;
        x1 = x2;
        f1 = f2;
        x2 = (1.0 - PHI) * a + PHI * b;
        f2 = this._distanceAtAngle(points, tpl, x2);
      }
    }
    return Math.min(f1, f2);
  }

  _distanceAtAngle(points, tpl, radians) {
    const rotated = this._rotateBy(points, radians);
    let d = 0;
    for (let i = 0; i < rotated.length; i++) {
      d += this._dist(rotated[i], tpl[i]);
    }
    return d / rotated.length;
  }

  _centroid(points) {
    let x = 0, y = 0;
    for (const p of points) { x += p.x; y += p.y; }
    return { x: x / points.length, y: y / points.length };
  }

  _boundingBox(points) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of points) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    return { width: maxX - minX, height: maxY - minY };
  }

  _pathLength(points) {
    let d = 0;
    for (let i = 1; i < points.length; i++) d += this._dist(points[i - 1], points[i]);
    return d;
  }

  _dist(a, b) {
    return Math.hypot(b.x - a.x, b.y - a.y);
  }
}
