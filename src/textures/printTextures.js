import * as THREE from 'three';

const FONT_STACK = '"Shippori Mincho", "Noto Serif SC", "Yu Mincho", "MS PMincho", "STSong", serif';

/**
 * Red paper chochin lantern texture with horizontal bamboo ribs and crisp "桜" calligraphy.
 */
export function createLanternTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Rich glowing vermilion-amber body gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#5a1014');
  grad.addColorStop(0.16, '#c82b2e');
  grad.addColorStop(0.5, '#f2573e');
  grad.addColorStop(0.84, '#c82b2e');
  grad.addColorStop(1, '#5a1014');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Horizontal bamboo rib lines
  ctx.strokeStyle = 'rgba(40, 8, 10, 0.45)';
  ctx.lineWidth = 3;
  for (let y = 32; y < 230; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  // Top & bottom dark lacquer collars
  ctx.fillStyle = '#180f10';
  ctx.fillRect(0, 0, 256, 26);
  ctx.fillRect(0, 230, 256, 26);
  ctx.strokeStyle = '#e5cf94';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 25, 256, 206);

  // Repeat "桜" calligraphy twice around cylinder
  ctx.fillStyle = '#180b0b';
  ctx.strokeStyle = 'rgba(255, 228, 178, 0.55)';
  ctx.lineWidth = 4;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 84px ${FONT_STACK}`;
  for (const cx of [64, 192]) {
    ctx.strokeText('桜', cx, 130);
    ctx.fillText('桜', cx, 130);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

/**
 * Concentric halftone-dot radial glow sprite used for headlight halo, gas lamps, and red lantern auras.
 */
export function createHalftoneGlowTexture(innerHex = '#fff5cf', midHex = '#f5be6b', outerHex = '#c83334', size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size / 2;

  // Soft core radial glow
  const core = ctx.createRadialGradient(half, half, 2, half, half, half * 0.92);
  core.addColorStop(0, innerHex);
  core.addColorStop(0.25, midHex + 'aa');
  core.addColorStop(0.6, outerHex + '33');
  core.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, size, size);

  // Crisp halftone dots arranged in concentric/grid screen around core
  const step = 9;
  for (let y = step / 2; y < size; y += step) {
    for (let x = step / 2; x < size; x += step) {
      const dist = Math.hypot(x - half, y - half) / half;
      if (dist > 0.18 && dist < 0.96) {
        const falloff = 1 - (dist - 0.18) / 0.78;
        const r = Math.max(0.6, falloff * 3.1);
        ctx.fillStyle = dist < 0.52 ? innerHex : midHex;
        ctx.globalAlpha = falloff * 0.72;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Vintage Asakusa Tram front & rear face texture (Ref 3 exact styling).
 */
export function createTramFrontTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');

  // Lower dark espresso wooden hull
  ctx.fillStyle = '#171112';
  ctx.fillRect(0, 0, 512, 768);

  // Upper parchment cream window surround
  ctx.fillStyle = '#ede3cc';
  ctx.fillRect(16, 48, 480, 310);

  // Destination signboard ("浅草")
  ctx.fillStyle = '#140f10';
  ctx.fillRect(156, 60, 200, 56);
  ctx.strokeStyle = '#e5cf94';
  ctx.lineWidth = 3;
  ctx.strokeRect(160, 64, 192, 48);
  ctx.fillStyle = '#f8f0dc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 36px ${FONT_STACK}`;
  ctx.fillText('浅 草', 256, 89);

  // Three warm illuminated cab windows with subtle passenger/driver silhouettes
  const winBoxes = [
    [40, 134, 128, 192],
    [186, 134, 140, 192],
    [344, 134, 128, 192],
  ];
  for (let i = 0; i < winBoxes.length; i++) {
    const [wx, wy, ww, wh] = winBoxes[i];
    const g = ctx.createLinearGradient(wx, wy, wx, wy + wh);
    g.addColorStop(0, '#fff4ca');
    g.addColorStop(1, '#e6cb80');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(wx, wy, ww, wh, [10, 10, 4, 4]);
    ctx.fill();

    // Inner silhouette inside tram cab
    ctx.fillStyle = 'rgba(34, 24, 24, 0.35)';
    if (i === 1) {
      ctx.beginPath();
      ctx.arc(wx + ww * 0.52, wy + wh * 0.62, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(wx + ww * 0.32, wy + wh * 0.72, ww * 0.4, wh * 0.3);
    } else if (i === 2) {
      ctx.beginPath();
      ctx.arc(wx + ww * 0.44, wy + wh * 0.68, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(wx + ww * 0.25, wy + wh * 0.76, ww * 0.38, wh * 0.24);
    }

    ctx.strokeStyle = '#1b1414';
    ctx.lineWidth = 6;
    ctx.strokeRect(wx, wy, ww, wh);
  }

  // Crimson waist stripe + gold pinlines
  ctx.fillStyle = '#9e2326';
  ctx.fillRect(0, 358, 512, 42);
  ctx.fillStyle = '#e5cf94';
  ctx.fillRect(0, 354, 512, 5);
  ctx.fillRect(0, 400, 512, 5);

  // Lower hull cream framing & rivet details
  ctx.strokeStyle = '#d9cbb0';
  ctx.lineWidth = 5;
  ctx.strokeRect(18, 418, 476, 286);

  // Halftone shading around headlight bezel
  for (let y = 420; y < 640; y += 11) {
    for (let x = 110; x < 402; x += 11) {
      const dist = Math.hypot(x - 256, y - 515) / 145;
      if (dist < 1.0) {
        ctx.fillStyle = 'rgba(246, 224, 152, 0.38)';
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0.8, (1 - dist) * 3.4), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Route plaque "十" on lower left
  ctx.fillStyle = '#efe5ce';
  ctx.fillRect(62, 610, 86, 62);
  ctx.strokeStyle = '#171112';
  ctx.lineWidth = 3;
  ctx.strokeRect(66, 614, 78, 54);
  ctx.fillStyle = '#171112';
  ctx.font = `700 38px ${FONT_STACK}`;
  ctx.fillText('十', 105, 643);

  // Outer perimeter line
  ctx.strokeStyle = '#e2d5b8';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 506, 762);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Vintage Asakusa Tram side flank texture.
 */
export function createTramSideTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#171112';
  ctx.fillRect(0, 0, 1024, 512);

  // Upper cream panel
  ctx.fillStyle = '#ede3cc';
  ctx.fillRect(16, 34, 992, 224);

  // 6 passenger arched-top side windows
  for (let i = 0; i < 6; i++) {
    const wx = 52 + i * 156;
    const wy = 56;
    const ww = 128;
    const wh = 178;
    const g = ctx.createLinearGradient(wx, wy, wx, wy + wh);
    g.addColorStop(0, '#fff5cc');
    g.addColorStop(1, '#e4c778');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(wx, wy, ww, wh, [12, 12, 4, 4]);
    ctx.fill();

    // Passenger silhouettes
    if (i % 2 === 0 || i === 3) {
      ctx.fillStyle = 'rgba(30, 22, 22, 0.36)';
      ctx.beginPath();
      ctx.arc(wx + ww * 0.5, wy + wh * 0.65, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(wx + ww * 0.3, wy + wh * 0.74, ww * 0.4, wh * 0.26);
    }

    ctx.strokeStyle = '#1b1414';
    ctx.lineWidth = 5;
    ctx.strokeRect(wx, wy, ww, wh);
  }

  // Crimson waist stripe
  ctx.fillStyle = '#9e2326';
  ctx.fillRect(0, 258, 1024, 34);
  ctx.fillStyle = '#e5cf94';
  ctx.fillRect(0, 255, 1024, 4);
  ctx.fillRect(0, 292, 1024, 4);

  // Lower wooden paneling
  ctx.strokeStyle = '#d9cbb0';
  ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    ctx.strokeRect(40 + i * 160, 312, 144, 150);
  }

  // Side destination plate
  ctx.fillStyle = '#140f10';
  ctx.fillRect(422, 342, 180, 62);
  ctx.strokeStyle = '#e5cf94';
  ctx.lineWidth = 3;
  ctx.strokeRect(426, 346, 172, 54);
  ctx.fillStyle = '#f5ebd4';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 32px ${FONT_STACK}`;
  ctx.fillText('浅草 · 上野', 512, 374);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Crisp 5-petal ukiyo-e sakura blossom sprite for tree highlights & tram roof accents.
 */
export function createSakuraBlossomTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const cx = 64;
  const cy = 64;

  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i / 5) * Math.PI * 2);
    ctx.fillStyle = i % 2 === 0 ? '#ffeaf2' : '#f7c5d8';
    ctx.strokeStyle = '#8b3a59';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-18, -16, -20, -46, -5, -52);
    ctx.lineTo(0, -44);
    ctx.lineTo(5, -52);
    ctx.bezierCurveTo(20, -46, 18, -16, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Golden stamen center
  ctx.fillStyle = '#f3d286';
  ctx.beginPath();
  ctx.arc(cx, cy, 7, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Large warm cream-peach festival chochin lantern covered in crisp orange-vermilion halftone dots (New Ref #2).
 */
export function createFestivalLanternTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#c86a3a');
  grad.addColorStop(0.22, '#f9d4a2');
  grad.addColorStop(0.5, '#ffebca');
  grad.addColorStop(0.78, '#f5c08a');
  grad.addColorStop(1, '#bd5e32');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Orange-vermilion halftone dots across the lantern paper
  const step = 11;
  for (let y = 30; y < 226; y += step) {
    const offset = ((y / step) % 2) * (step * 0.5);
    for (let x = offset; x < 256; x += step) {
      const distMid = Math.abs(y - 128) / 100;
      const r = 2.0 + distMid * 1.45;
      ctx.fillStyle = 'rgba(196, 54, 34, 0.72)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Thin horizontal bamboo ribs
  ctx.strokeStyle = 'rgba(72, 22, 18, 0.45)';
  ctx.lineWidth = 2.2;
  for (let y = 34; y < 224; y += 21) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  // Bold black-lacquer top & bottom caps
  ctx.fillStyle = '#140e10';
  ctx.fillRect(0, 0, 256, 28);
  ctx.fillRect(0, 228, 256, 28);
  ctx.strokeStyle = '#e5cf94';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 27, 256, 202);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

/**
 * Vertical crimson festival nobori banner with golden trim and calligraphic kanji (New Ref #2).
 */
export function createNoboriBannerTexture(text = '千本桜') {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#9f2024');
  grad.addColorStop(0.5, '#c83334');
  grad.addColorStop(1, '#8c191d');
  ctx.fillStyle = grad;
  ctx.fillRect(4, 4, 120, 504);

  // Crisp gold-cream border
  ctx.strokeStyle = '#e8d7b0';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 116, 500);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(13, 13, 102, 486);

  // Subtle vertical halftone stripe
  ctx.fillStyle = 'rgba(255, 224, 184, 0.14)';
  for (let y = 26; y < 486; y += 14) {
    for (let x = 22; x < 108; x += 14) {
      ctx.beginPath();
      ctx.arc(x, y, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Vertical calligraphy characters
  const chars = [...text];
  const stepY = 390 / Math.max(chars.length, 1);
  const startY = 74 + stepY * 0.45;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fSize = chars.length <= 2 ? 64 : chars.length === 3 ? 56 : 48;
  ctx.font = `700 ${fSize}px ${FONT_STACK}`;

  for (let i = 0; i < chars.length; i++) {
    const cy = startY + i * stepY;
    ctx.strokeStyle = '#f8eed8';
    ctx.lineWidth = 5;
    ctx.strokeText(chars[i], 64, cy);
    ctx.fillStyle = '#1b1113';
    ctx.fillText(chars[i], 64, cy);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Deep indigo-slate Taisho festival alley tea-house & theater walls (New Ref #2):
 * Muted slate-parchment upper theater billboards with dark ink calligraphy (never blinding yellow)
 * and warm modest glowing shoji doorways on the ground floor.
 */
export function createAlleyFacadeTexture(variant = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1a233d';
  ctx.fillRect(0, 0, 512, 512);

  // Fine dark wood-plank lines
  ctx.strokeStyle = 'rgba(13, 17, 30, 0.55)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 512; y += 20) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Golden wood-frame moldings
  ctx.strokeStyle = '#d9c592';
  ctx.lineWidth = 5;
  ctx.strokeRect(6, 6, 500, 500);
  ctx.beginPath();
  ctx.moveTo(0, 246);
  ctx.lineTo(512, 246);
  ctx.stroke();

  const signTexts = ['演芸', '曲芸', '茶', '浅草'];
  const label = signTexts[variant % signTexts.length];

  // Upper muted slate-parchment theater billboard (matches New Ref #2 blue-wash murals!)
  const upGrad = ctx.createLinearGradient(32, 28, 32, 214);
  upGrad.addColorStop(0, '#7283aa');
  upGrad.addColorStop(0.55, '#596990');
  upGrad.addColorStop(1, '#394669');
  ctx.fillStyle = upGrad;
  ctx.fillRect(32, 28, 448, 186);
  ctx.strokeStyle = '#d9c592';
  ctx.lineWidth = 5;
  ctx.strokeRect(32, 28, 448, 186);

  // Decorative dark sumi-ink silhouette fan/sakura motif on mural
  ctx.fillStyle = 'rgba(20, 27, 48, 0.42)';
  ctx.beginPath();
  ctx.arc(135, 130, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(195, 165, 36, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#111626';
  ctx.strokeStyle = 'rgba(229, 207, 148, 0.35)';
  ctx.lineWidth = 3;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 84px ${FONT_STACK}`;
  ctx.strokeText(label, 315, 124);
  ctx.fillText(label, 315, 124);

  // Ground floor noren curtain + warm modest amber shoji shopfront
  const gGrad = ctx.createLinearGradient(36, 280, 36, 492);
  gGrad.addColorStop(0, '#e4be73');
  gGrad.addColorStop(1, '#9d763c');
  ctx.fillStyle = gGrad;
  ctx.fillRect(36, 280, 440, 212);

  ctx.strokeStyle = '#151b2d';
  ctx.lineWidth = 6;
  for (let gx = 36; gx <= 476; gx += 88) {
    ctx.beginPath();
    ctx.moveTo(gx, 280);
    ctx.lineTo(gx, 492);
    ctx.stroke();
  }
  for (let gy = 335; gy <= 460; gy += 54) {
    ctx.beginPath();
    ctx.moveTo(36, gy);
    ctx.lineTo(476, gy);
    ctx.stroke();
  }

  // Deep indigo noren valance across upper shopfront
  ctx.fillStyle = '#1e2847';
  ctx.fillRect(30, 272, 452, 92);
  ctx.strokeStyle = '#d9c592';
  ctx.lineWidth = 3;
  ctx.strokeRect(30, 272, 452, 92);
  ctx.fillStyle = '#d9c592';
  ctx.font = `700 44px ${FONT_STACK}`;
  ctx.fillText(variant % 2 === 0 ? '茶' : '宴', 256, 318);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Arched dark colonnade observation gallery texture for floors 11-12 of the Ryounkaku Tall Tower (New Ref #5).
 */
export function createTowerGalleryTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#171c2e';
  ctx.fillRect(0, 0, 512, 128);

  const cols = 4;
  const colW = 512 / cols;
  for (let c = 0; c < cols; c++) {
    const cx = c * colW;
    for (let w = 0; w < 3; w++) {
      const wx = cx + 14 + w * 35;
      const ww = 28;
      const wh = 82;
      const wy = 24;
      const rad = ww * 0.5;
      const g = ctx.createLinearGradient(wx, wy, wx, wy + wh);
      g.addColorStop(0, '#fff3c4');
      g.addColorStop(1, '#dcb35a');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(wx + rad, wy + rad, rad, Math.PI, 0);
      ctx.lineTo(wx + ww, wy + wh);
      ctx.lineTo(wx, wy + wh);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#e5d8bc';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  ctx.strokeStyle = '#e5d8bc';
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 2, 512, 124);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

/**
 * 12-story Ryounkaku Tall Tower indigo brick wall texture with 10 tiers of warm golden arched windows (New Ref #5).
 */
export function createTowerWallTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#171c2e';
  ctx.fillRect(0, 0, 512, 1024);

  // Subtle brick horizontal stone courses
  ctx.strokeStyle = 'rgba(226, 213, 184, 0.12)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 1024; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // 10 window tiers across 4 octagonal faces per texture wrap
  const rows = 10;
  const rowH = 1024 / rows;
  const cols = 4;
  const colW = 512 / cols;

  for (let r = 0; r < rows; r++) {
    const cy = r * rowH;
    // Horizontal cream stone cornice band
    ctx.fillStyle = '#232a42';
    ctx.fillRect(0, cy, 512, 10);
    ctx.strokeStyle = '#e2d5b8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, cy + 10);
    ctx.lineTo(512, cy + 10);
    ctx.stroke();

    for (let c = 0; c < cols; c++) {
      const cx = c * colW;
      // Vertical corner pilaster line
      ctx.strokeStyle = 'rgba(226, 213, 184, 0.48)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx, cy + rowH);
      ctx.stroke();

      // Pair of glowing arched brick windows per face
      for (let w = 0; w < 2; w++) {
        const wx = cx + 24 + w * 46;
        const wy = cy + 24;
        const ww = 34;
        const wh = rowH - 36;
        const rad = ww * 0.5;

        const g = ctx.createLinearGradient(wx, wy, wx, wy + wh);
        g.addColorStop(0, '#fff7d2');
        g.addColorStop(1, '#e6c675');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(wx + rad, wy + rad, rad, Math.PI, 0);
        ctx.lineTo(wx + ww, wy + wh);
        ctx.lineTo(wx, wy + wh);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#dfd2b5';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Dark cross mullion
        ctx.strokeStyle = '#171c2e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wx + rad, wy);
        ctx.lineTo(wx + rad, wy + wh);
        ctx.moveTo(wx, wy + wh * 0.55);
        ctx.lineTo(wx + ww, wy + wh * 0.55);
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.anisotropy = 4;
  return tex;
}

/**
 * Giant sakura petal ground texture with regular darker-rose halftone dots for the Tower Ring Plaza (New Ref #1).
 */
export function createSakuraPetalGardenTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#e29cb5';
  ctx.fillRect(0, 0, 512, 512);

  // Regular crisp halftone dot grid
  const step = 12;
  ctx.fillStyle = 'rgba(148, 66, 98, 0.52)';
  for (let y = step / 2; y < 512; y += step) {
    const off = ((Math.floor(y / step)) % 2) * (step * 0.5);
    for (let x = off; x < 512; x += step) {
      ctx.beginPath();
      ctx.arc(x, y, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(0.06, 0.06);
  return tex;
}

