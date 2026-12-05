import * as THREE from 'three';
import { STREET } from '../config/palette.js';
import { createCityRoofMaterial } from '../shaders/cityRoofShader.js';
import { createSakuraClusterTextures } from '../textures/sakuraFoliageTextures.js';

/**
 * Builds a clean custom BufferGeometry for a traditional pitched gable-roofed machiya house (切妻屋根)
 * with `aPart` attribute (0 = wall, 1 = roof slope, 2 = gable triangle) and rectangular slope UVs
 * so there are ZERO diagonal ConeGeometry UV seams!
 */
function createGableHouseGeometry() {
  const pos = [];
  const uvs = [];
  const parts = [];

  const pushQuad = (a, b, c, d, part) => {
    // a--b
    // |  |
    // d--c
    pos.push(...a, ...d, ...c, ...a, ...c, ...b);
    uvs.push(0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1);
    for (let i = 0; i < 6; i++) parts.push(part);
  };

  const pushTri = (a, b, c, part) => {
    pos.push(...a, ...b, ...c);
    uvs.push(0.5, 1, 0, 0, 1, 0);
    for (let i = 0; i < 3; i++) parts.push(part);
  };

  const hw = 0.5;
  const hd = 0.5;
  const wallH = 0.72;
  const ridgeH = 1.04;
  const eaveW = 0.56;
  const eaveD = 0.55;

  // 4 Vertical Walls (part 0)
  pushQuad([-hw, wallH, hd], [hw, wallH, hd], [hw, 0, hd], [-hw, 0, hd], 0); // +Z
  pushQuad([hw, wallH, -hd], [-hw, wallH, -hd], [-hw, 0, -hd], [hw, 0, -hd], 0); // -Z
  pushQuad([hw, wallH, hd], [hw, wallH, -hd], [hw, 0, -hd], [hw, 0, hd], 0); // +X
  pushQuad([-hw, wallH, -hd], [-hw, wallH, hd], [-hw, 0, hd], [-hw, 0, -hd], 0); // -X

  // 2 Pitched Roof Slopes (ridge running along Z, part 1)
  // Left slope (-X eave to ridge)
  pushQuad([0, ridgeH, -eaveD], [0, ridgeH, eaveD], [-eaveW, wallH - 0.03, eaveD], [-eaveW, wallH - 0.03, -eaveD], 1);
  // Right slope (+X eave to ridge)
  pushQuad([0, ridgeH, eaveD], [0, ridgeH, -eaveD], [eaveW, wallH - 0.03, -eaveD], [eaveW, wallH - 0.03, eaveD], 1);

  // 2 Gable End Triangles (part 2)
  pushTri([0, ridgeH, hd], [-hw, wallH, hd], [hw, wallH, hd], 2);
  pushTri([0, ridgeH, -hd], [hw, wallH, -hd], [-hw, wallH, -hd], 2);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('aPart', new THREE.Float32BufferAttribute(parts, 1));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Continuous 1400×1400 Midnight-Indigo Urban Ground Plane (eliminates blank background voids!)
 * with crisp pale-cream city street grid lines and fine halftone print texture.
 * Automatically discards pixels inside the Lake basin and Eastern River Canal.
 */
function createUrbanGroundMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uOutlineStrength: { value: 0.9 },
      uHalftoneStrength: { value: 0.85 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vWorldPos;
      uniform float uOutlineStrength;
      uniform float uHalftoneStrength;

      void main() {
        vec2 p = vWorldPos.xz;

        // Discard inside Shinobazu Lake basin & Eastern River Canal so water stays clean
        if (abs(p.x) < 166.0 && p.y > -153.5 && p.y < -65.0) discard;
        float riverX = 158.0 + sin(p.y * 0.008) * 16.0;
        if (abs(p.x - riverX) < 14.5) discard;
        // Also discard inside hero boulevard footprint
        if (abs(p.x) < 18.0 && p.y > -66.0 && p.y < 92.0) discard;

        // Base midnight-indigo urban print ground
        vec3 col = vec3(0.082, 0.112, 0.205);

        // Fine 45-deg halftone print texture across city ground
        float s = 0.70710678;
        vec2 rot = mat2(s, -s, s, s) * (p * 0.9);
        vec2 cell = fract(rot / 1.4) - 0.5;
        float dotMask = 1.0 - smoothstep(0.18, 0.30, length(cell));
        col += vec3(0.028, 0.038, 0.065) * dotMask * clamp(uHalftoneStrength, 0.0, 1.2);

        // Crisp pale-cream major arterial street grid lines (New Ref #1!)
        float gx = abs(fract((p.x + 25.0) / 88.0) - 0.5) * 88.0;
        float gz = abs(fract((p.y + 30.0) / 84.0) - 0.5) * 84.0;
        float gridLine = 1.0 - smoothstep(0.35, 0.85, min(gx, gz));
        col = mix(col, vec3(0.62, 0.65, 0.72), gridLine * 0.42 * clamp(uOutlineStrength, 0.0, 1.2));

        // Distance fade into horizon indigo
        float dist = length(p);
        float fog = smoothstep(260.0, 560.0, dist);
        col = mix(col, vec3(0.115, 0.165, 0.295), fog * 0.7);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Expanded 960×960 Taisho Mega-Metropolis (Ref 1 & New Ref #1/#4):
 * - Continuous textured midnight-indigo urban ground plane (zero empty black void!)
 * - 3,800+ dense low-rise pitched gable-roofed machiya houses
 * - Organic lacy painted sakura cluster ribbons along crisscrossing avenues
 * - 5,500+ crisp city lights & 12 clean scalloped ukiyo-e cloud banks
 */
export function buildCityscape(scene) {
  const group = new THREE.Group();

  // 1. Continuous Urban Ground Plane
  const groundMat = createUrbanGroundMaterial();
  const groundGeo = new THREE.PlaneGeometry(1380, 1380);
  groundGeo.rotateX(-Math.PI / 2);
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.position.set(0, -0.06, -95);
  group.add(groundMesh);

  // Exclusion helpers
  const cosA = Math.cos(-STREET.ALLEY_YAW);
  const sinA = Math.sin(-STREET.ALLEY_YAW);
  function isInLanternAlley(wx, wz) {
    const dx = wx - STREET.ALLEY_ORIGIN[0];
    const dz = wz - STREET.ALLEY_ORIGIN[2];
    const lx = dx * cosA - dz * sinA;
    const lz = dx * sinA + dz * cosA;
    // Also clear sightline from alley northern exit directly to lake shore (-65)
    return Math.abs(lx) < 16 && lz > -120 && lz < 10;
  }

  function isInRiverCanal(wx, wz) {
    const riverX = 158 + Math.sin(wz * 0.008) * 16;
    return Math.abs(wx - riverX) < 19;
  }

  function isInExcludedZone(wx, wz) {
    if (Math.abs(wx) < 33 && wz > -68 && wz < 92) return true;
    if (isInLanternAlley(wx, wz)) return true;
    if (Math.abs(wx) < 168 && wz > -156 && wz < -63) return true;
    if (isInRiverCanal(wx, wz)) return true;
    if (Math.hypot(wx, wz + 195) < 54) return true;
    if (Math.abs(wx + 138) < 7.5 || Math.abs(wx - 92) < 7.5) return true;
    if (Math.abs(wz + 265) < 7.5 || Math.abs(wz - 62) < 7.5) return true;
    if (Math.abs(wz + 195) < 7.5 && Math.abs(wx) >= 54) return true;
    return false;
  }

  // 2. Dense 3,800+ True Gable-Roofed Machiya Houses
  const roofMat = createCityRoofMaterial();
  const houseGeo = createGableHouseGeometry();
  const maxHouses = 3800;
  const houseMesh = new THREE.InstancedMesh(houseGeo, roofMat, maxHouses);

  const dummy = new THREE.Object3D();
  let count = 0;

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let gx = -445; gx <= 445 && count < maxHouses; gx += 13.5) {
    for (let gz = 225; gz >= -415 && count < maxHouses; gz -= 12.5) {
      const wx = gx + (rand() - 0.5) * 3.4;
      const wz = gz + (rand() - 0.5) * 3.2;
      if (isInExcludedZone(wx, wz)) continue;

      const sx = 7.4 + rand() * 4.2;
      const sz = 7.6 + rand() * 4.4;
      const sy = 4.2 + rand() * 5.6 + (Math.hypot(wx, wz + 150) < 120 ? 1.8 : 0);

      dummy.position.set(wx, 0, wz);
      dummy.rotation.set(0, (Math.floor(rand() * 4) * Math.PI) / 2, 0);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      houseMesh.setMatrixAt(count, dummy.matrix);
      count++;
    }
  }
  houseMesh.count = count;
  houseMesh.instanceMatrix.needsUpdate = true;
  group.add(houseMesh);

  // 3. Organic Painted Pink Sakura Boulevards (crossed foliage cluster cards, NO ping-pong balls!)
  const { pinkClusters, indigoCluster } = createSakuraClusterTextures();
  const pinkAvenueMat = new THREE.MeshBasicMaterial({
    map: pinkClusters[0],
    alphaTest: 0.42,
    side: THREE.DoubleSide,
  });
  const cardGeo = new THREE.PlaneGeometry(1, 1);
  const maxPinkCards = 1400;
  const pinkAvenueTrees = new THREE.InstancedMesh(cardGeo, pinkAvenueMat, maxPinkCards);
  let pCount = 0;

  const pushPinkTuft = (x, z, scaleBase = 7.2) => {
    if (pCount + 2 >= maxPinkCards) return;
    if (Math.abs(x) < 168 && z > -156 && z < -63) return;
    if (isInRiverCanal(x, z)) return;
    const sc = scaleBase + rand() * 2.8;
    const cx = x + (rand() - 0.5) * 3.2;
    const cz = z + (rand() - 0.5) * 3.2;
    const cy = 4.6 + rand() * 1.4;

    // Horizontal top crown card (for Top-Down & Panorama)
    dummy.position.set(cx, cy + 0.4, cz);
    dummy.rotation.set(-Math.PI * 0.43, rand() * Math.PI * 2, 0);
    dummy.scale.set(sc, sc * 0.85, 1);
    dummy.updateMatrix();
    pinkAvenueTrees.setMatrixAt(pCount++, dummy.matrix);

    // Upright crossed card (for street/horizon angles)
    dummy.position.set(cx, cy, cz);
    dummy.rotation.set(0.08, rand() * Math.PI, 0);
    dummy.scale.set(sc * 0.95, sc * 0.78, 1);
    dummy.updateMatrix();
    pinkAvenueTrees.setMatrixAt(pCount++, dummy.matrix);
  };

  for (let z = -395; z <= 195; z += 7.5) {
    pushPinkTuft(-138, z, 7.5);
    pushPinkTuft(92, z, 7.5);
  }
  for (let x = -430; x <= 430; x += 8.0) {
    pushPinkTuft(x, -265, 7.6);
    if (Math.abs(x) > 54) pushPinkTuft(x, -195, 7.4);
    if (Math.abs(x) > 34) pushPinkTuft(x, 62, 7.2);
  }

  pinkAvenueTrees.count = pCount;
  pinkAvenueTrees.instanceMatrix.needsUpdate = true;
  group.add(pinkAvenueTrees);

  // Dark Indigo painted foliage clusters along outer south park belt
  const darkTreeMat = new THREE.MeshBasicMaterial({
    map: indigoCluster,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
  });
  const maxDarkCards = 320;
  const darkTrees = new THREE.InstancedMesh(cardGeo, darkTreeMat, maxDarkCards);
  let dCount = 0;
  for (let x = -380; x <= 380 && dCount + 1 < maxDarkCards; x += 12) {
    if (Math.abs(x) < 34 || isInRiverCanal(x, 86)) continue;
    const sc = 8.5 + rand() * 3.0;
    dummy.position.set(x, 4.2, 92 + (rand() - 0.5) * 5);
    dummy.rotation.set(-1.1, rand() * Math.PI, 0);
    dummy.scale.set(sc, sc * 0.85, 1);
    dummy.updateMatrix();
    darkTrees.setMatrixAt(dCount++, dummy.matrix);
  }
  darkTrees.count = dCount;
  darkTrees.instanceMatrix.needsUpdate = true;
  group.add(darkTrees);

  // 4. Clean Floating Scalloped Indigo Ukiyo-e Cloud Banks (zero interior chord lines!)
  const cloudMat = new THREE.MeshBasicMaterial({
    color: '#3c4b70',
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const cloudEdgeMat = new THREE.LineBasicMaterial({
    color: '#ebe0c5',
    transparent: true,
    opacity: 0.85,
  });
  const floatingClouds = [];

  function createScallopedCloud(width, height, bumps) {
    const shape = new THREE.Shape();
    const hw = width * 0.5;
    shape.moveTo(-hw, 0);
    const step = width / bumps;
    for (let i = 0; i < bumps; i++) {
      const x0 = -hw + i * step;
      const x1 = x0 + step;
      const xm = (x0 + x1) * 0.5;
      const peak = height * (0.75 + Math.sin((i / Math.max(1, bumps - 1)) * Math.PI) * 0.45);
      shape.quadraticCurveTo(xm, peak, x1, 0);
    }
    shape.lineTo(hw, -height * 0.22);
    shape.lineTo(-hw, -height * 0.22);
    shape.closePath();

    const cloudGrp = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape, 12), cloudMat);
    cloudGrp.add(mesh);

    const topPts = [new THREE.Vector3(-hw, 0, 0.08)];
    for (let i = 0; i < bumps; i++) {
      const x0 = -hw + i * step;
      const x1 = x0 + step;
      const xm = (x0 + x1) * 0.5;
      const peak = height * (0.75 + Math.sin((i / Math.max(1, bumps - 1)) * Math.PI) * 0.45);
      for (let s = 1; s <= 8; s++) {
        const t = s / 8;
        const omt = 1 - t;
        const bx = omt * omt * x0 + 2 * omt * t * xm + t * t * x1;
        const by = 2 * omt * t * peak;
        topPts.push(new THREE.Vector3(bx, by, 0.08));
      }
    }
    cloudGrp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(topPts), cloudEdgeMat));
    return cloudGrp;
  }

  const cloudPositions = [
    [-210, 56, -240, 125, 16, 6],
    [195, 62, -260, 138, 17, 7],
    [-125, 48, -110, 95, 13, 5],
    [135, 52, -145, 110, 14, 6],
    [-265, 68, -320, 145, 18, 7],
    [260, 66, -340, 150, 18, 7],
    [-160, 46, 20, 92, 13, 5],
    [165, 48, -25, 98, 13, 5],
    [-75, 158, -190, 44, 10, 4],
    [82, 158, -195, 46, 10, 4],
    [-78, 158, -265, 46, 10, 4],
    [80, 158, -265, 46, 10, 4],
  ];

  for (let i = 0; i < cloudPositions.length; i++) {
    const [cx, cy, cz, cw, ch, bumps] = cloudPositions[i];
    const c = createScallopedCloud(cw, ch, bumps);
    c.position.set(cx, cy, cz);
    if (cy > 140) {
      c.rotation.x = -Math.PI * 0.42;
    }
    group.add(c);
    floatingClouds.push({ node: c, baseX: cx, speed: (i % 2 === 0 ? 1 : -1) * 1.4, phase: i * 1.2 });
  }

  // 5. 5,500+ Crisp Distant City Avenue & Horizon Lights
  const ptCount = 5500;
  const positions = new Float32Array(ptCount * 3);
  const colors = new Float32Array(ptCount * 3);
  const cGold = new THREE.Color('#faeeb8');
  const cWarm = new THREE.Color('#f5c97a');
  const cPink = new THREE.Color('#f4b4ca');
  const cRed = new THREE.Color('#d93b3b');

  for (let i = 0; i < ptCount; i++) {
    let lx, ly, lz;
    if (i < 1600) {
      const pick = i % 4;
      if (pick === 0) {
        lx = -138 + (rand() - 0.5) * 9;
        lz = -410 + rand() * 620;
      } else if (pick === 1) {
        lx = 92 + (rand() - 0.5) * 9;
        lz = -410 + rand() * 620;
      } else if (pick === 2) {
        lx = (rand() - 0.5) * 880;
        lz = -265 + (rand() - 0.5) * 9;
      } else {
        lx = (rand() - 0.5) * 880;
        lz = -365 + (rand() - 0.5) * 12;
      }
      ly = 2.0 + rand() * 4.5;
    } else {
      lx = (rand() - 0.5) * 880;
      lz = -420 + rand() * 640;
      if (isInExcludedZone(lx, lz)) {
        lx += lx > 0 ? 60 : -60;
      }
      ly = 1.8 + rand() * 9.5;
    }

    positions[i * 3] = lx;
    positions[i * 3 + 1] = ly;
    positions[i * 3 + 2] = lz;

    const r = rand();
    const c = r > 0.88 ? cRed : r > 0.65 ? cPink : r > 0.35 ? cGold : cWarm;
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  const ptsGeo = new THREE.BufferGeometry();
  ptsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  ptsGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const ptsMat = new THREE.PointsMaterial({
    size: 1.65,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    sizeAttenuation: true,
  });
  group.add(new THREE.Points(ptsGeo, ptsMat));

  scene.add(group);

  return {
    group,
    update(time, outlineStrength, halftoneStrength) {
      roofMat.uniforms.uTime.value = time;
      roofMat.uniforms.uOutlineStrength.value = outlineStrength;
      groundMat.uniforms.uOutlineStrength.value = outlineStrength;
      groundMat.uniforms.uHalftoneStrength.value = halftoneStrength;
      cloudEdgeMat.opacity = 0.85 * outlineStrength;

      for (const fc of floatingClouds) {
        fc.node.position.x = fc.baseX + Math.sin(time * 0.09 + fc.phase) * 9.0 * Math.sign(fc.speed);
      }
    },
  };
}
