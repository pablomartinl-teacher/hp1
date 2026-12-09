import { PALETTE } from '../config/palette.js';

/**
 * Generador y cargador de texturas tradigitales.
 * - Si añades archivos reales en public/assets/rooms/<id>/..., la escena los carga automáticamente.
 * - Si aún no has subido las ilustraciones finales, genera texturas de respaldo coherentes
 *   con tu hoja de estilo (sin negro puro, proporciones estilizadas, rubor coral y luz cálida).
 */
export class AssetLoader {
  /**
   * Comprueba si existe un archivo estático en public/ antes de intentar cargarlo.
   */
  static async assetExists(url) {
    try {
      const res = await fetch(url, { method: 'HEAD' });
      return res.ok;
    } catch {
      return false;
    }
  }

  /**
   * Genera texturas base reutilizables (partículas, personajes estilizados, iconos).
   */
  static generateFallbackAtlas(scene) {
    this._makeSoftGlow(scene, 'fx_glow_cyan', PALETTE.magicCyanHex);
    this._makeSoftGlow(scene, 'fx_glow_warm', PALETTE.candleGlowHex);
    this._makeSoftGlow(scene, 'fx_mote', '#FFF8E8');
    this._makeShadowEllipse(scene, 'char_shadow');

    // Personajes basados en la hoja de modelo (Harry, Hermione, Ron, Filch, Dumbledore, McGonagall gato)
    this._makeCharacterSprite(scene, 'char_harry', {
      hair: '#2B1B1D',
      cloak: '#34262E',
      lining: '#6D273A',
      scarfA: '#7A2838',
      scarfB: '#D49A4E',
      glasses: true,
      scar: true,
      height: 158
    });

    this._makeCharacterSprite(scene, 'char_hermione', {
      hair: '#87482E',
      hairFluffy: true,
      cloak: '#35262E',
      lining: '#6D273A',
      scarfA: '#7A2838',
      scarfB: '#D49A4E',
      skirt: true,
      height: 154
    });

    this._makeCharacterSprite(scene, 'char_ron', {
      hair: '#C95A2E',
      cloak: '#36272F',
      lining: '#6D273A',
      scarfA: '#7A2838',
      scarfB: '#D49A4E',
      freckles: true,
      height: 162
    });

    this._makeCharacterSprite(scene, 'char_filch', {
      hair: '#786D6A',
      cloak: '#4A3936',
      lining: '#5E4B45',
      lantern: true,
      height: 176
    });

    this._makeCharacterSprite(scene, 'char_dumbledore', {
      hair: '#E5DDD3',
      beard: true,
      cloak: '#5C2338',
      lining: '#C98E54',
      hat: true,
      glasses: true,
      height: 186
    });

    this._makeCatSprite(scene, 'char_cat_mcgonagall');
  }

  /**
   * Genera fondos en capas para una sala cuando no hay archivos PNG/WebP propios todavía.
   */
  static ensureRoomFallbacks(scene, roomData) {
    const keyBg = `room_${roomData.id}_bg`;
    const keyFg = `room_${roomData.id}_fg`;
    if (!scene.textures.exists(keyBg)) {
      if (roomData.theme === 'hogwarts_corridor') {
        this._paintCorridorBackdrop(scene, keyBg, roomData.worldWidth, roomData.worldHeight);
        this._paintProsceniumCurtain(scene, keyFg, roomData.worldWidth, roomData.worldHeight, '#5C2338');
      } else {
        this._paintPrivetDriveBackdrop(scene, keyBg, roomData.worldWidth, roomData.worldHeight);
        this._paintProsceniumCurtain(scene, keyFg, roomData.worldWidth, roomData.worldHeight, '#3B4F43');
      }
    }
  }

  static _makeSoftGlow(scene, key, hexColor) {
    if (scene.textures.exists(key)) return;
    const size = 96;
    const tex = scene.textures.createCanvas(key, size, size);
    const ctx = tex.getContext();
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0, hexColor);
    grad.addColorStop(0.45, hexColor + '66');
    grad.addColorStop(1, hexColor + '00');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    tex.refresh();
  }

  static _makeShadowEllipse(scene, key) {
    if (scene.textures.exists(key)) return;
    const w = 88;
    const h = 30;
    const tex = scene.textures.createCanvas(key, w, h);
    const ctx = tex.getContext();
    const grad = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    grad.addColorStop(0, 'rgba(42, 23, 40, 0.52)');
    grad.addColorStop(0.7, 'rgba(42, 23, 40, 0.18)');
    grad.addColorStop(1, 'rgba(42, 23, 40, 0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, 0, 0, Math.PI * 2);
    ctx.fill();
    tex.refresh();
  }

  static _makeCharacterSprite(scene, key, cfg) {
    if (scene.textures.exists(key)) return;
    const w = 112;
    const h = cfg.height || 160;
    const tex = scene.textures.createCanvas(key, w, h);
    const ctx = tex.getContext();
    const cx = w / 2;
    const baseY = h - 10;

    // Botas / pies en marrón cálido (sin negro puro)
    ctx.fillStyle = '#4A2E2B';
    ctx.beginPath();
    ctx.ellipse(cx - 12, baseY - 4, 10, 6, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 12, baseY - 4, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Piernas
    ctx.fillStyle = cfg.skirt ? '#695C62' : '#4C3D44';
    ctx.fillRect(cx - 16, baseY - 34, 11, 30);
    ctx.fillRect(cx + 5, baseY - 34, 11, 30);

    // Túnica exterior acampanada
    const cloakTop = baseY - 94;
    ctx.fillStyle = cfg.cloak;
    ctx.beginPath();
    ctx.moveTo(cx - 18, cloakTop);
    ctx.lineTo(cx + 18, cloakTop);
    ctx.quadraticCurveTo(cx + 30, baseY - 44, cx + 26, baseY - 18);
    ctx.lineTo(cx - 26, baseY - 18);
    ctx.quadraticCurveTo(cx - 30, baseY - 44, cx - 18, cloakTop);
    ctx.closePath();
    ctx.fill();

    // Forro interior / jersey cálido
    ctx.fillStyle = cfg.lining;
    ctx.beginPath();
    ctx.moveTo(cx - 10, cloakTop + 2);
    ctx.lineTo(cx + 10, cloakTop + 2);
    ctx.lineTo(cx + 13, baseY - 32);
    ctx.lineTo(cx - 13, baseY - 32);
    ctx.closePath();
    ctx.fill();

    // Bufanda a rayas si aplica
    if (cfg.scarfA) {
      ctx.fillStyle = cfg.scarfA;
      ctx.fillRect(cx - 15, cloakTop - 2, 30, 10);
      ctx.fillStyle = cfg.scarfB;
      ctx.fillRect(cx - 10, cloakTop - 2, 6, 10);
      ctx.fillRect(cx + 4, cloakTop - 2, 6, 10);
    }

    // Cabello trasero voluminoso (Hermione)
    const headY = cloakTop - 26;
    if (cfg.hairFluffy) {
      ctx.fillStyle = cfg.hair;
      ctx.beginPath();
      ctx.arc(cx, headY + 6, 30, 0, Math.PI * 2);
      ctx.arc(cx - 16, headY + 18, 18, 0, Math.PI * 2);
      ctx.arc(cx + 16, headY + 18, 18, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cabeza ligeramente sobredimensionada (álbum ilustrado)
    ctx.fillStyle = '#F6DAC8';
    ctx.beginPath();
    ctx.arc(cx, headY, 22, 0, Math.PI * 2);
    ctx.fill();

    // Rubor coral en mejillas y punta de la nariz
    ctx.fillStyle = 'rgba(229, 150, 138, 0.55)';
    ctx.beginPath();
    ctx.ellipse(cx - 11, headY + 5, 5.5, 3.5, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 11, headY + 5, 5.5, 3.5, 0, 0, Math.PI * 2);
    ctx.ellipse(cx, headY + 3, 2.8, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pecas de Ron
    if (cfg.freckles) {
      ctx.fillStyle = '#B86E52';
      [-10, -7, 7, 10].forEach((dx) => {
        ctx.fillRect(cx + dx, headY + 4, 1.5, 1.5);
      });
    }

    // Ojos grandes con brillo blanco
    ctx.fillStyle = '#3B232C';
    ctx.beginPath();
    ctx.arc(cx - 7.5, headY - 1, 3.2, 0, Math.PI * 2);
    ctx.arc(cx + 7.5, headY - 1, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF9F0';
    ctx.beginPath();
    ctx.arc(cx - 6.4, headY - 2.2, 1.2, 0, Math.PI * 2);
    ctx.arc(cx + 8.6, headY - 2.2, 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Cejas expresivas
    ctx.strokeStyle = cfg.hair;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 12, headY - 7);
    ctx.lineTo(cx - 4, headY - 8);
    ctx.moveTo(cx + 4, headY - 8);
    ctx.lineTo(cx + 12, headY - 7);
    ctx.stroke();

    // Gafas redondas
    if (cfg.glasses) {
      ctx.strokeStyle = '#5E3B32';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx - 7.5, headY - 1, 6.2, 0, Math.PI * 2);
      ctx.moveTo(cx - 1.3, headY - 1);
      ctx.lineTo(cx + 1.3, headY - 1);
      ctx.moveTo(cx + 13.7, headY - 1);
      ctx.arc(cx + 7.5, headY - 1, 6.2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Cicatriz de rayo
    if (cfg.scar) {
      ctx.strokeStyle = '#9E3E44';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + 2, headY - 14);
      ctx.lineTo(cx - 1, headY - 10);
      ctx.lineTo(cx + 3, headY - 9);
      ctx.lineTo(cx, headY - 5);
      ctx.stroke();
    }

    // Cabello superior escultórico
    ctx.fillStyle = cfg.hair;
    ctx.beginPath();
    ctx.arc(cx, headY - 7, 23, Math.PI, 0);
    ctx.quadraticCurveTo(cx + 14, headY - 14, cx + 4, headY - 10);
    ctx.quadraticCurveTo(cx - 6, headY - 16, cx - 22, headY - 6);
    ctx.fill();

    // Barba plateada de Dumbledore
    if (cfg.beard) {
      ctx.fillStyle = '#EFE9E1';
      ctx.beginPath();
      ctx.moveTo(cx - 13, headY + 10);
      ctx.quadraticCurveTo(cx, headY + 62, cx + 13, headY + 10);
      ctx.closePath();
      ctx.fill();
    }

    // Sombrero puntiagudo
    if (cfg.hat) {
      ctx.fillStyle = '#5C2338';
      ctx.beginPath();
      ctx.ellipse(cx, headY - 21, 26, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - 16, headY - 21);
      ctx.lineTo(cx + 6, headY - 56);
      ctx.lineTo(cx + 16, headY - 21);
      ctx.closePath();
      ctx.fill();
    }

    // Varita o farol
    if (cfg.lantern) {
      ctx.strokeStyle = '#6D4B3B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + 24, cloakTop + 26);
      ctx.lineTo(cx + 34, cloakTop + 36);
      ctx.stroke();
      ctx.fillStyle = '#FFC978';
      ctx.fillRect(cx + 29, cloakTop + 36, 12, 16);
    } else {
      ctx.strokeStyle = '#6E4532';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(cx + 18, cloakTop + 26);
      ctx.lineTo(cx + 38, cloakTop + 12);
      ctx.stroke();
    }

    // Línea sutil coloreada (soft lineless)
    ctx.strokeStyle = 'rgba(94, 59, 50, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, headY, 22, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    tex.refresh();
  }

  static _makeCatSprite(scene, key) {
    if (scene.textures.exists(key)) return;
    const tex = scene.textures.createCanvas(key, 72, 68);
    const ctx = tex.getContext();
    ctx.fillStyle = '#6B5C63';
    ctx.beginPath();
    ctx.ellipse(36, 46, 18, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(36, 24, 13, 0, Math.PI * 2);
    ctx.fill();
    // Orejas
    ctx.beginPath();
    ctx.moveTo(25, 18); ctx.lineTo(27, 6); ctx.lineTo(35, 13);
    ctx.moveTo(47, 18); ctx.lineTo(45, 6); ctx.lineTo(37, 13);
    ctx.fill();
    // Ojos brillantes con marcas de gafas cuadradas
    ctx.strokeStyle = '#3B232C';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(27, 20, 7, 6);
    ctx.strokeRect(38, 20, 7, 6);
    ctx.fillStyle = '#75E1DB';
    ctx.fillRect(29, 22, 3, 3);
    ctx.fillRect(40, 22, 3, 3);
    tex.refresh();
  }

  static _paintCorridorBackdrop(scene, key, w, h) {
    const tex = scene.textures.createCanvas(key, w, h);
    const ctx = tex.getContext();

    // Pared de piedra cálida encalada (ciruela-malva-ocre)
    const wallGrad = ctx.createLinearGradient(0, 0, 0, h * 0.65);
    wallGrad.addColorStop(0, '#362135');
    wallGrad.addColorStop(0.6, '#56394A');
    wallGrad.addColorStop(1, '#6C4B56');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, w, h * 0.64);

    // Suelo de losas con perspectiva orgánica suave
    const floorGrad = ctx.createLinearGradient(0, h * 0.62, 0, h);
    floorGrad.addColorStop(0, '#48303E');
    floorGrad.addColorStop(0.5, '#62434F');
    floorGrad.addColorStop(1, '#3E2634');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, h * 0.62, w, h * 0.38);

    // Alfombra borgoña central con ribete ocre
    ctx.fillStyle = 'rgba(92, 35, 56, 0.72)';
    ctx.fillRect(60, h * 0.68, w - 120, h * 0.16);
    ctx.strokeStyle = 'rgba(201, 142, 84, 0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(64, h * 0.685, w - 128, h * 0.15);

    // Arcos góticos y ventanales con luz lunar rosada-violácea
    for (let x = 180; x < w - 120; x += 380) {
      // Arco de piedra
      ctx.fillStyle = '#42293B';
      ctx.beginPath();
      ctx.moveTo(x - 78, h * 0.62);
      ctx.lineTo(x - 78, 220);
      ctx.quadraticCurveTo(x, 110, x + 78, 220);
      ctx.lineTo(x + 78, h * 0.62);
      ctx.closePath();
      ctx.fill();

      // Cristal con cielo nocturno malva-violeta
      const winGrad = ctx.createLinearGradient(x, 140, x, 410);
      winGrad.addColorStop(0, '#4B3259');
      winGrad.addColorStop(0.55, '#8A5D7A');
      winGrad.addColorStop(1, '#C88B92');
      ctx.fillStyle = winGrad;
      ctx.beginPath();
      ctx.moveTo(x - 58, 410);
      ctx.lineTo(x - 58, 225);
      ctx.quadraticCurveTo(x, 145, x + 58, 225);
      ctx.lineTo(x + 58, 410);
      ctx.closePath();
      ctx.fill();

      // Parteluz orgánico
      ctx.strokeStyle = '#3B2336';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, 165); ctx.lineTo(x, 410);
      ctx.moveTo(x - 58, 290); ctx.lineTo(x + 58, 290);
      ctx.stroke();

      // Charco de luz lunar en el suelo
      ctx.fillStyle = 'rgba(200, 139, 146, 0.14)';
      ctx.beginPath();
      ctx.moveTo(x - 55, h * 0.62);
      ctx.lineTo(x + 55, h * 0.62);
      ctx.lineTo(x + 110, h * 0.88);
      ctx.lineTo(x - 110, h * 0.88);
      ctx.closePath();
      ctx.fill();
    }

    // Tapiz de escondite (esquina izquierda-centro)
    ctx.fillStyle = '#4F7462';
    ctx.fillRect(680, 170, 128, 275);
    ctx.strokeStyle = '#C98E54';
    ctx.lineWidth = 4;
    ctx.strokeRect(686, 176, 116, 263);

    // Retrato mágico parlante
    ctx.fillStyle = '#C98E54';
    ctx.fillRect(1040, 195, 110, 145);
    ctx.fillStyle = '#3E2232';
    ctx.fillRect(1050, 205, 90, 125);
    ctx.fillStyle = '#F6DAC8';
    ctx.beginPath();
    ctx.arc(1095, 255, 20, 0, Math.PI * 2);
    ctx.fill();

    // Puerta prohibida del tercer piso (extremo derecho)
    const doorX = w - 210;
    ctx.fillStyle = '#5E3B32';
    ctx.beginPath();
    ctx.moveTo(doorX, h * 0.63);
    ctx.lineTo(doorX, 240);
    ctx.quadraticCurveTo(doorX + 62, 180, doorX + 124, 240);
    ctx.lineTo(doorX + 124, h * 0.63);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#C98E54';
    ctx.lineWidth = 4;
    ctx.stroke();
    // Cerradura brillante
    ctx.fillStyle = '#C98E54';
    ctx.beginPath();
    ctx.arc(doorX + 26, 365, 9, 0, Math.PI * 2);
    ctx.fill();

    // Líneas suaves de baldosas
    ctx.strokeStyle = 'rgba(42, 23, 40, 0.22)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 5; row++) {
      const y = h * 0.64 + row * 54;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    tex.refresh();
  }

  static _paintPrivetDriveBackdrop(scene, key, w, h) {
    const tex = scene.textures.createCanvas(key, w, h);
    const ctx = tex.getContext();

    // Cielo nocturno color tinta-ciruela (sin negro)
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
    sky.addColorStop(0, '#241428');
    sky.addColorStop(0.55, '#3E2442');
    sky.addColorStop(1, '#71465E');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.62);

    // Estrellas suaves
    ctx.fillStyle = 'rgba(245, 237, 224, 0.65)';
    for (let i = 0; i < 60; i++) {
      const sx = (i * 197) % w;
      const sy = 24 + ((i * 83) % 210);
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 3 === 0) ? 2.2 : 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Casas adosadas simétricas de Privet Drive
    for (let x = 80; x < w - 180; x += 380) {
      ctx.fillStyle = '#583B45';
      ctx.fillRect(x, 190, 310, 260);
      // Tejado inclinado
      ctx.fillStyle = '#3B2332';
      ctx.beginPath();
      ctx.moveTo(x - 16, 195);
      ctx.lineTo(x + 155, 115);
      ctx.lineTo(x + 326, 195);
      ctx.closePath();
      ctx.fill();
      // Ventanas cálidas apagadas/tenues
      ctx.fillStyle = '#321E2D';
      ctx.fillRect(x + 42, 230, 72, 64);
      ctx.fillRect(x + 194, 230, 72, 64);
      // Puerta con número 4 en la segunda casa
      ctx.fillStyle = '#4F7462';
      ctx.fillRect(x + 132, 330, 56, 118);
      if (x > 400 && x < 800) {
        ctx.fillStyle = '#C98E54';
        ctx.font = 'bold 20px Georgia';
        ctx.fillText('4', x + 154, 362);
      }
    }

    // Muro de ladrillo y setos
    ctx.fillStyle = '#425B4C';
    ctx.fillRect(0, 420, w, 46);
    ctx.fillStyle = '#6D4447';
    ctx.fillRect(0, 448, w, 34);

    // Acera y calzada 2.5D
    ctx.fillStyle = '#5D4854';
    ctx.fillRect(0, 480, w, 130);
    ctx.fillStyle = '#3A2838';
    ctx.fillRect(0, 608, w, h - 608);

    // Farolas de hierro forjado
    [280, 760, 1240, 1680].forEach((lx) => {
      if (lx < w - 80) {
        ctx.fillStyle = '#352230';
        ctx.fillRect(lx - 4, 240, 8, 250);
        ctx.fillStyle = '#C98E54';
        ctx.fillRect(lx - 13, 218, 26, 26);
      }
    });

    tex.refresh();
  }

  static _paintProsceniumCurtain(scene, key, w, h, colorHex) {
    const tex = scene.textures.createCanvas(key, w, h);
    const ctx = tex.getContext();
    // Cortina teatral izquierda en primer plano (estilo álbum ilustrado)
    ctx.fillStyle = colorHex;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(145, 0);
    ctx.quadraticCurveTo(95, h * 0.45, 42, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Ribete dorado
    ctx.strokeStyle = '#C98E54';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(140, 0);
    ctx.quadraticCurveTo(90, h * 0.45, 38, h);
    ctx.stroke();

    // Silueta cálida esquina inferior derecha (velas/libros)
    ctx.fillStyle = '#3A2132';
    ctx.beginPath();
    ctx.ellipse(w - 65, h - 10, 120, 62, 0, Math.PI, 0);
    ctx.fill();

    tex.refresh();
  }
}
