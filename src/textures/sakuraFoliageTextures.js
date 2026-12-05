import * as THREE from 'three';

/**
 * Generates hand-painted ukiyo-e botanical sakura & indigo foliage cluster textures (512x512)
 * with organic multi-lobe silhouettes, risograph halftone dots across shaded lower lobes,
 * and 180+ hand-drawn 5-petal florets + delicate drifting outer petals.
 * Replaces all smooth geometric spheres so trees read like authentic anime woodblock prints.
 */
function drawTinyFloret(ctx, x, y, r, rot, fill, stroke = '#7c324f', stamen = '#f7da8c') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = Math.max(0.8, r * 0.14);

  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i / 5) * Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-r * 0.42, -r * 0.32, -r * 0.46, -r * 0.92, -r * 0.12, -r);
    ctx.lineTo(0, -r * 0.82);
    ctx.lineTo(r * 0.12, -r);
    ctx.bezierCurveTo(r * 0.46, -r * 0.92, r * 0.42, -r * 0.32, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (stamen) {
    ctx.fillStyle = stamen;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.2, r * 0.16), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function createClusterCanvas(variant = 0, isIndigo = false) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Deterministic PRNG
  let seed = 419 + variant * 137 + (isIndigo ? 900 : 0);
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Organic scalloped multi-lobe silhouette centers
  const lobes = [];
  const lobeCount = 16;
  for (let i = 0; i < lobeCount; i++) {
    const a = (i / lobeCount) * Math.PI * 2 + variant * 0.4;
    const rad = 76 + rand() * 58;
    const dist = 42 + rand() * 78;
    lobes.push({
      x: 256 + Math.cos(a) * dist * 1.15,
      y: 266 + Math.sin(a) * dist * 0.82,
      r: rad,
    });
  }
  // Core lobes
  lobes.push({ x: 256, y: 245, r: 108 }, { x: 210, y: 270, r: 85 }, { x: 304, y: 265, r: 88 });

  // 1. Paint base clipped organic cloud gradient
  ctx.save();
  ctx.beginPath();
  for (const lb of lobes) {
    ctx.moveTo(lb.x + lb.r, lb.y);
    ctx.arc(lb.x, lb.y, lb.r, 0, Math.PI * 2);
  }
  ctx.clip();

  const grad = ctx.createLinearGradient(0, 90, 0, 420);
  if (isIndigo) {
    grad.addColorStop(0, '#465c91');
    grad.addColorStop(0.45, '#273862');
    grad.addColorStop(1, '#151f38');
  } else {
    grad.addColorStop(0, '#fff4f8');
    grad.addColorStop(0.38, '#f6bfd2');
    grad.addColorStop(0.74, '#db82a2');
    grad.addColorStop(1, '#a9486d');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // 2. Crisp fine risograph halftone dots printed across lower shaded lobes (y > 210)
  const step = 11;
  for (let y = 185; y < 445; y += step) {
    const normY = Math.max(0, Math.min(1, (y - 185) / 230));
    const offset = ((Math.floor(y / step)) % 2) * (step * 0.5);
    for (let x = 40 + offset; x < 472; x += step) {
      const r = 1.0 + normY * 2.4;
      ctx.fillStyle = isIndigo
        ? `rgba(148, 172, 224, ${0.14 + normY * 0.24})`
        : `rgba(128, 36, 70, ${0.12 + normY * 0.34})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 3. Layer 185 hand-drawn crisp 5-petal florets across interior & lacy rim
  const pinkPalette = ['#fff7fa', '#ffe8f0', '#f7c1d5', '#eb9bb9', '#df7fa4'];
  const indigoPalette = ['#4b6298', '#364a78', '#27375d', '#627bb5'];

  for (let i = 0; i < 190; i++) {
    const lb = lobes[Math.floor(rand() * lobes.length)];
    const a = rand() * Math.PI * 2;
    // Bias toward rim for lacy botanical breakup!
    const distBias = Math.pow(rand(), 0.45);
    const fx = lb.x + Math.cos(a) * lb.r * distBias;
    const fy = lb.y + Math.sin(a) * lb.r * distBias;
    const heightNorm = Math.max(0, Math.min(1, (fy - 110) / 290));

    let fill;
    if (isIndigo) {
      fill = indigoPalette[Math.floor(rand() * indigoPalette.length)];
    } else {
      const idx = Math.min(
        pinkPalette.length - 1,
        Math.floor(heightNorm * 3.5 + rand() * 1.8)
      );
      fill = pinkPalette[idx];
    }

    const r = 9 + rand() * 11;
    drawTinyFloret(
      ctx,
      fx,
      fy,
      r,
      rand() * Math.PI * 2,
      fill,
      isIndigo ? '#11182c' : 'rgba(116, 44, 72, 0.72)',
      isIndigo ? null : '#f6dc96'
    );
  }

  // 4. Delicate detached floating florets & petals around outer crown
  for (let i = 0; i < 16; i++) {
    const a = rand() * Math.PI * 2;
    const dist = 165 + rand() * 58;
    const fx = 256 + Math.cos(a) * dist;
    const fy = 256 + Math.sin(a) * dist * 0.78;
    drawTinyFloret(
      ctx,
      fx,
      fy,
      7 + rand() * 6,
      rand() * Math.PI * 2,
      isIndigo ? '#4b6298' : '#ffeef4',
      isIndigo ? '#11182c' : 'rgba(116, 44, 72, 0.75)',
      isIndigo ? null : '#f6dc96'
    );
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

let cached = null;
export function createSakuraClusterTextures() {
  if (cached) return cached;
  cached = {
    pinkClusters: [
      createClusterCanvas(0, false),
      createClusterCanvas(1, false),
      createClusterCanvas(2, false),
    ],
    indigoCluster: createClusterCanvas(0, true),
  };
  return cached;
}
