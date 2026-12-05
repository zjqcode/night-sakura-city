import * as THREE from 'three';

const FONT_STACK = '"Shippori Mincho", "Noto Serif SC", "Yu Mincho", "MS PMincho", "STSong", "SimSun", serif';

function drawHalftoneWindowGlow(ctx, x, y, w, h, dotColor = 'rgba(250, 238, 184, 0.24)') {
  ctx.save();
  const pad = 18;
  const step = 10;
  ctx.fillStyle = dotColor;
  for (let gx = x - pad; gx <= x + w + pad; gx += step) {
    for (let gy = y - pad; gy <= y + h + pad; gy += step) {
      if (gx >= x && gx <= x + w && gy >= y && gy <= y + h) continue;
      const dx = Math.max(0, x - gx, gx - (x + w));
      const dy = Math.max(0, y - gy, gy - (y + h));
      const dist = Math.hypot(dx, dy);
      if (dist < pad) {
        const r = Math.max(0.8, (1 - dist / pad) * 3.1);
        ctx.beginPath();
        ctx.arc(gx, gy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawArchedWindow(ctx, x, y, w, h, lit = true, mullions = 3) {
  const radius = w * 0.5;
  const rectY = y + radius;
  const rectH = Math.max(8, h - radius);

  if (lit) {
    drawHalftoneWindowGlow(ctx, x, y, w, h);
  }

  ctx.save();
  ctx.beginPath();
  ctx.arc(x + radius, rectY, radius, Math.PI, 0);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();

  if (lit) {
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, '#fff7d4');
    grad.addColorStop(0.55, '#faeeb8');
    grad.addColorStop(1, '#e8d08e');
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = '#201919';
  }
  ctx.fill();

  ctx.lineWidth = 5;
  ctx.strokeStyle = '#dfd2b5';
  ctx.stroke();

  // Inner mullions
  ctx.clip();
  ctx.strokeStyle = '#1d1514';
  ctx.lineWidth = 4;
  for (let i = 1; i < mullions; i++) {
    const mx = x + (w * i) / mullions;
    ctx.beginPath();
    ctx.moveTo(mx, y);
    ctx.lineTo(mx, y + h);
    ctx.stroke();
  }
  const rows = 3;
  for (let r = 1; r < rows; r++) {
    const my = y + (h * r) / rows;
    ctx.beginPath();
    ctx.moveTo(x, my);
    ctx.lineTo(x + w, my);
    ctx.stroke();
  }

  // Subtle silhouette curtain/figure inside lit windows
  if (lit) {
    ctx.fillStyle = 'rgba(34, 24, 24, 0.28)';
    ctx.beginPath();
    ctx.arc(x + w * 0.35, y + h * 0.72, w * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x + w * 0.22, y + h * 0.76, w * 0.26, h * 0.28);
  }

  ctx.restore();
}

function drawRectWindow(ctx, x, y, w, h, lit = true, cols = 2, rows = 2) {
  if (lit) {
    drawHalftoneWindowGlow(ctx, x, y, w, h, 'rgba(250, 238, 184, 0.20)');
  }
  ctx.save();
  if (lit) {
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, '#fff6cf');
    grad.addColorStop(1, '#e4ca82');
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = '#1d1717';
  }
  ctx.fillRect(x, y, w, h);

  ctx.lineWidth = 4.5;
  ctx.strokeStyle = '#dfd2b5';
  ctx.strokeRect(x, y, w, h);

  ctx.strokeStyle = '#1b1414';
  ctx.lineWidth = 3.5;
  for (let c = 1; c < cols; c++) {
    const mx = x + (w * c) / cols;
    ctx.beginPath();
    ctx.moveTo(mx, y);
    ctx.lineTo(mx, y + h);
    ctx.stroke();
  }
  for (let r = 1; r < rows; r++) {
    const my = y + (h * r) / rows;
    ctx.beginPath();
    ctx.moveTo(x, my);
    ctx.lineTo(x + w, my);
    ctx.stroke();
  }
  ctx.restore();
}

function drawShopfrontArch(ctx, x, y, w, h) {
  drawHalftoneWindowGlow(ctx, x, y, w, h, 'rgba(243, 223, 158, 0.16)');
  ctx.save();
  // Recessed warm amber shop interior (toned down so street stays velvety & refined)
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#f3df9e');
  g.addColorStop(0.65, '#cfa95c');
  g.addColorStop(1, '#36271d');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, [w * 0.14, w * 0.14, 0, 0]);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#dfd2b5';
  ctx.stroke();

  // Interior dark wainscoting, silhouette shelves & warm pendant shadows
  ctx.clip();
  ctx.fillStyle = 'rgba(22, 16, 17, 0.62)';
  ctx.fillRect(x, y + h * 0.72, w, h * 0.28);
  ctx.fillStyle = 'rgba(28, 20, 20, 0.36)';
  ctx.fillRect(x + w * 0.18, y + h * 0.45, w * 0.14, h * 0.28);
  ctx.fillRect(x + w * 0.64, y + h * 0.48, w * 0.16, h * 0.25);

  // Transom & heavy dark wooden mullions
  ctx.strokeStyle = '#161010';
  ctx.lineWidth = 7;
  const transomY = y + h * 0.26;
  ctx.beginPath();
  ctx.moveTo(x, transomY);
  ctx.lineTo(x + w, transomY);
  ctx.stroke();

  for (let i = 1; i <= 3; i++) {
    const lx = x + (w * i) / 4;
    ctx.beginPath();
    ctx.moveTo(lx, y);
    ctx.lineTo(lx, y + h);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBrickQuoinsAndCornices(ctx, w, h, corniceYs) {
  ctx.save();
  ctx.strokeStyle = '#d9cbb0';
  ctx.lineWidth = 3;

  // Vertical side pilasters / stone quoins
  for (let qy = 40; qy < h - 20; qy += 42) {
    ctx.strokeRect(10, qy, 26, 26);
    ctx.strokeRect(w - 36, qy, 26, 26);
  }

  // Horizontal decorative frieze lines
  for (const cy of corniceYs) {
    ctx.fillStyle = '#1d1616';
    ctx.fillRect(0, cy - 10, w, 20);
    ctx.strokeStyle = '#e2d5b8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, cy - 10);
    ctx.lineTo(w, cy - 10);
    ctx.moveTo(0, cy + 10);
    ctx.lineTo(w, cy + 10);
    ctx.stroke();

    // Dentil ticks
    ctx.fillStyle = '#e2d5b8';
    for (let dx = 18; dx < w - 18; dx += 26) {
      ctx.fillRect(dx, cy - 4, 10, 8);
    }
  }
  ctx.restore();
}

function addWallTextureDots(ctx, w, h) {
  ctx.save();
  // Subtle woodblock horizontal ink grain + corner halftone
  ctx.fillStyle = 'rgba(226, 213, 184, 0.05)';
  for (let y = 0; y < h; y += 6) {
    ctx.fillRect(0, y, w, 1.5);
  }
  ctx.fillStyle = 'rgba(226, 213, 184, 0.07)';
  for (let x = 24; x < w - 24; x += 18) {
    for (let y = 24; y < h * 0.45; y += 18) {
      ctx.beginPath();
      ctx.arc(x, y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function createBuildingFacadeTextures() {
  const textures = [];
  const size = 1024;

  for (let style = 0; style < 5; style++) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // Deep ink-espresso facade base
    const bgGrad = ctx.createLinearGradient(0, 0, 0, size);
    bgGrad.addColorStop(0, '#140f11');
    bgGrad.addColorStop(0.5, '#191314');
    bgGrad.addColorStop(1, '#120d0e');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, size, size);

    addWallTextureDots(ctx, size, size);

    // Outer frame line
    ctx.strokeStyle = '#dfd2b5';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, size - 8, size - 8);

    if (style === 0) {
      // Style 0: Dutch Stepped-Gable Grand Department / Café
      drawBrickQuoinsAndCornices(ctx, size, size, [290, 580]);
      // Top circular oculus + pair of arched windows
      ctx.save();
      ctx.fillStyle = '#faeeb8';
      ctx.beginPath();
      ctx.arc(size / 2, 120, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#e2d5b8';
      ctx.stroke();
      ctx.restore();

      for (let i = 0; i < 3; i++) {
        drawArchedWindow(ctx, 115 + i * 290, 330, 175, 200, true, 3);
      }
      drawShopfrontArch(ctx, 90, 645, 390, 360);
      drawShopfrontArch(ctx, 540, 645, 390, 360);
    } else if (style === 1) {
      // Style 1: Western Classical Theater / Cinema Emporium
      drawBrickQuoinsAndCornices(ctx, size, size, [210, 520]);
      // Row of circular rosette windows on 3rd floor
      for (let i = 0; i < 4; i++) {
        const cx = 160 + i * 235;
        drawHalftoneWindowGlow(ctx, cx - 42, 85, 84, 84);
        ctx.save();
        ctx.fillStyle = '#faeeb8';
        ctx.beginPath();
        ctx.arc(cx, 125, 42, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#e2d5b8';
        ctx.stroke();
        ctx.strokeStyle = '#1b1414';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx - 42, 125);
        ctx.lineTo(cx + 42, 125);
        ctx.moveTo(cx, 83);
        ctx.lineTo(cx, 167);
        ctx.stroke();
        ctx.restore();
      }
      // Tall arched 2nd floor windows
      for (let i = 0; i < 4; i++) {
        drawArchedWindow(ctx, 95 + i * 225, 260, 155, 215, i !== 2, 2);
      }
      // Ground arcade
      for (let i = 0; i < 3; i++) {
        drawShopfrontArch(ctx, 75 + i * 305, 590, 255, 410);
      }
    } else if (style === 2) {
      // Style 2: Taisho Brick Haberdashery / Café (3-bay symmetry)
      drawBrickQuoinsAndCornices(ctx, size, size, [250, 560]);
      for (let i = 0; i < 4; i++) {
        drawRectWindow(ctx, 90 + i * 225, 70, 155, 145, i % 2 === 0, 2, 2);
      }
      for (let i = 0; i < 3; i++) {
        drawRectWindow(ctx, 100 + i * 295, 295, 220, 220, true, 3, 3);
      }
      // Ground floor wide glass display windows + central doorway
      drawShopfrontArch(ctx, 70, 620, 270, 380);
      drawShopfrontArch(ctx, 375, 620, 270, 380);
      drawShopfrontArch(ctx, 680, 620, 270, 380);
    } else if (style === 3) {
      // Style 3: Machiya / Retro Taisho Bookshop & Confectionery
      drawBrickQuoinsAndCornices(ctx, size, size, [320, 610]);
      // Second floor wooden lattice (koushi) style windows
      for (let i = 0; i < 3; i++) {
        drawRectWindow(ctx, 90 + i * 295, 360, 230, 200, true, 5, 2);
      }
      // Subtle shoji upper strip
      for (let i = 0; i < 4; i++) {
        drawRectWindow(ctx, 95 + i * 220, 120, 165, 150, i !== 1, 3, 2);
      }
      // Ground noren curtain & warm lattice storefront
      drawShopfrontArch(ctx, 80, 665, 405, 340);
      drawShopfrontArch(ctx, 535, 665, 405, 340);
      // Red noren accent band
      ctx.fillStyle = '#9e2326';
      ctx.fillRect(85, 660, 395, 58);
      ctx.strokeStyle = '#e2d5b8';
      ctx.lineWidth = 3;
      ctx.strokeRect(85, 660, 395, 58);
    } else {
      // Style 4: Corner Clock-Tower / Western Bank & Music Hall
      drawBrickQuoinsAndCornices(ctx, size, size, [240, 540]);
      for (let i = 0; i < 3; i++) {
        drawArchedWindow(ctx, 110 + i * 290, 55, 180, 155, true, 2);
        drawArchedWindow(ctx, 110 + i * 290, 280, 180, 215, true, 3);
      }
      drawShopfrontArch(ctx, 85, 600, 395, 400);
      drawShopfrontArch(ctx, 540, 600, 395, 400);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    textures.push(tex);
  }

  return textures;
}

/**
 * Generates crisp retro Taisho signboard texture (black lacquered board, cream double-border, crisp Mincho kanji).
 */
export function createSignboardTexture(text, variant = 'dark') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 176;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Lacquered board
  ctx.fillStyle = variant === 'vermilion' ? '#8c1e22' : '#130e10';
  ctx.fillRect(8, 8, canvas.width - 16, canvas.height - 16);

  // Double parchment border
  ctx.strokeStyle = '#e8dcc0';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

  // Crisp lettering
  ctx.fillStyle = '#f5ebd4';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontSize = text.length <= 2 ? 78 : text.length <= 4 ? 62 : 50;
  ctx.font = `700 ${fontSize}px ${FONT_STACK}`;
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
