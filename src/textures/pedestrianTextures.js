import * as THREE from 'three';

/**
 * Draws crisp Taisho-era dark ink silhouettes with a luminous gold-cream woodblock outline,
 * inspired directly by Reference 2 & Reference 3.
 */
function drawSilhouette(drawBodyFn) {
  const size = 256;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');

  // Draw solid silhouette onto offscreen canvas
  octx.fillStyle = '#120d0d';
  octx.strokeStyle = '#120d0d';
  octx.lineCap = 'round';
  octx.lineJoin = 'round';
  drawBodyFn(octx, size);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Create gold-cream rim outline by stamping offset silhouettes first
  const rimCanvas = document.createElement('canvas');
  rimCanvas.width = size;
  rimCanvas.height = size;
  const rctx = rimCanvas.getContext('2d');
  rctx.drawImage(off, 0, 0);
  rctx.globalCompositeOperation = 'source-in';
  rctx.fillStyle = '#e5cf94';
  rctx.fillRect(0, 0, size, size);

  const rimRadius = 3.2;
  for (let a = 0; a < 12; a++) {
    const ang = (a / 12) * Math.PI * 2;
    ctx.drawImage(rimCanvas, Math.cos(ang) * rimRadius, Math.sin(ang) * rimRadius);
  }
  // Inner ink core
  ctx.drawImage(off, 0, 0);

  return canvas;
}

function addHandLantern(ctx, x, y) {
  ctx.save();
  // Stick
  ctx.strokeStyle = '#e5cf94';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 16);
  ctx.lineTo(x + 2, y - 6);
  ctx.stroke();

  // Warm glow
  const grad = ctx.createRadialGradient(x + 2, y + 6, 2, x + 2, y + 6, 18);
  grad.addColorStop(0, 'rgba(255, 224, 150, 0.95)');
  grad.addColorStop(0.45, 'rgba(205, 52, 48, 0.85)');
  grad.addColorStop(1, 'rgba(205, 52, 48, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x + 2, y + 6, 18, 0, Math.PI * 2);
  ctx.fill();

  // Red paper lantern body
  ctx.fillStyle = '#c83334';
  ctx.strokeStyle = '#e5cf94';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(x + 2, y + 6, 7, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function createPedestrianTextures() {
  const poses = [];

  // 0: Kimono woman with open wagasa parasol
  {
    const canvas = drawSilhouette((ctx) => {
      // Parasol canopy
      ctx.beginPath();
      ctx.moveTo(76, 74);
      ctx.quadraticCurveTo(132, 34, 192, 66);
      ctx.lineTo(76, 74);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(132, 56);
      ctx.lineTo(138, 128);
      ctx.stroke();
      // Head + hair bun
      ctx.beginPath();
      ctx.arc(124, 92, 12, 0, Math.PI * 2);
      ctx.arc(112, 92, 7, 0, Math.PI * 2);
      ctx.fill();
      // Flowing kimono + obi
      ctx.beginPath();
      ctx.moveTo(114, 104);
      ctx.lineTo(136, 104);
      ctx.lineTo(148, 178);
      ctx.lineTo(144, 236);
      ctx.lineTo(100, 236);
      ctx.lineTo(108, 165);
      ctx.closePath();
      ctx.fill();
      // Hanging kimono sleeve
      ctx.beginPath();
      ctx.moveTo(114, 112);
      ctx.quadraticCurveTo(92, 138, 98, 164);
      ctx.lineTo(118, 150);
      ctx.fill();
    });
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    poses.push(tex);
  }

  // 1: Taisho Gentleman in bowler hat & overcoat walking
  {
    const canvas = drawSilhouette((ctx) => {
      // Bowler hat
      ctx.fillRect(110, 74, 34, 5);
      ctx.beginPath();
      ctx.arc(127, 74, 13, Math.PI, 0);
      ctx.fill();
      // Head
      ctx.beginPath();
      ctx.arc(127, 89, 11, 0, Math.PI * 2);
      ctx.fill();
      // Coat torso
      ctx.beginPath();
      ctx.moveTo(111, 101);
      ctx.lineTo(143, 101);
      ctx.lineTo(148, 178);
      ctx.lineTo(106, 178);
      ctx.closePath();
      ctx.fill();
      // Striding legs
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(118, 176);
      ctx.lineTo(104, 236);
      ctx.moveTo(136, 176);
      ctx.lineTo(152, 236);
      ctx.stroke();
      // Cane
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(145, 145);
      ctx.lineTo(164, 236);
      ctx.stroke();
    });
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    poses.push(tex);
  }

  // 2: Kimono Maiden holding glowing red chochin lantern
  {
    const canvas = drawSilhouette((ctx) => {
      ctx.beginPath();
      ctx.arc(118, 86, 12, 0, Math.PI * 2);
      ctx.arc(105, 86, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(106, 98);
      ctx.lineTo(130, 98);
      ctx.lineTo(146, 236);
      ctx.lineTo(94, 236);
      ctx.closePath();
      ctx.fill();
      // Extended arm
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(126, 116);
      ctx.lineTo(158, 134);
      ctx.stroke();
    });
    const ctx = canvas.getContext('2d');
    addHandLantern(ctx, 168, 148);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    poses.push(tex);
  }

  // 3: Taisho Hakama Student with cape & cap
  {
    const canvas = drawSilhouette((ctx) => {
      // Student cap
      ctx.fillRect(114, 74, 30, 6);
      ctx.fillRect(116, 66, 22, 10);
      ctx.beginPath();
      ctx.arc(126, 88, 11, 0, Math.PI * 2);
      ctx.fill();
      // Flowing student cape + hakama
      ctx.beginPath();
      ctx.moveTo(110, 100);
      ctx.lineTo(144, 100);
      ctx.lineTo(156, 160);
      ctx.lineTo(144, 236);
      ctx.lineTo(102, 236);
      ctx.lineTo(96, 152);
      ctx.closePath();
      ctx.fill();
    });
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    poses.push(tex);
  }

  // 4: Parent holding child's hand
  {
    const canvas = drawSilhouette((ctx) => {
      // Adult
      ctx.beginPath();
      ctx.arc(102, 86, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(88, 98);
      ctx.lineTo(116, 98);
      ctx.lineTo(124, 236);
      ctx.lineTo(80, 236);
      ctx.closePath();
      ctx.fill();
      // Joined arms
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(114, 126);
      ctx.lineTo(140, 156);
      ctx.stroke();
      // Child
      ctx.beginPath();
      ctx.arc(154, 142, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(143, 153);
      ctx.lineTo(165, 153);
      ctx.lineTo(170, 236);
      ctx.lineTo(138, 236);
      ctx.closePath();
      ctx.fill();
    });
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    poses.push(tex);
  }

  // 5: Strolling Taisho Couple
  {
    const canvas = drawSilhouette((ctx) => {
      // Person A (suit)
      ctx.beginPath();
      ctx.arc(96, 84, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(82, 96, 28, 76);
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(89, 170);
      ctx.lineTo(82, 236);
      ctx.moveTo(103, 170);
      ctx.lineTo(110, 236);
      ctx.stroke();
      // Person B (kimono + ribbon)
      ctx.beginPath();
      ctx.arc(150, 92, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(138, 104);
      ctx.lineTo(162, 104);
      ctx.lineTo(174, 236);
      ctx.lineTo(128, 236);
      ctx.closePath();
      ctx.fill();
      // Linked arm
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(108, 122);
      ctx.lineTo(142, 126);
      ctx.stroke();
    });
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    poses.push(tex);
  }

  // 6: Taisho Lady in ribbon & flowing skirt
  {
    const canvas = drawSilhouette((ctx) => {
      // Hair ribbon
      ctx.beginPath();
      ctx.moveTo(104, 72);
      ctx.lineTo(122, 82);
      ctx.lineTo(108, 92);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(128, 90, 12, 0, Math.PI * 2);
      ctx.fill();
      // Blouse + flared hakama skirt
      ctx.beginPath();
      ctx.moveTo(115, 102);
      ctx.lineTo(140, 102);
      ctx.lineTo(160, 224);
      ctx.lineTo(96, 224);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(118, 220);
      ctx.lineTo(114, 236);
      ctx.moveTo(138, 220);
      ctx.lineTo(144, 236);
      ctx.stroke();
    });
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    poses.push(tex);
  }

  return poses;
}
