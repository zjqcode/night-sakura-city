import * as THREE from 'three';
import { STREET } from '../config/palette.js';
import { createWaterMaterial } from '../shaders/waterShader.js';
import { createHalftoneGlowTexture } from '../textures/printTextures.js';
import { createSakuraClusterTextures } from '../textures/sakuraFoliageTextures.js';

function createBridgeObserverTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');

  const drawBody = (c, color, expand = 0) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(64, 44, 14 + expand, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(46 - expand, 58);
    c.lineTo(82 + expand, 58);
    c.quadraticCurveTo(96 + expand, 128, 88 + expand, 184);
    c.lineTo(38 - expand, 184);
    c.quadraticCurveTo(30 - expand, 128, 46 - expand, 58);
    c.closePath();
    c.fill();
  };

  drawBody(ctx, '#f7f0df', 4.0);
  drawBody(ctx, '#120d0f', 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds Shinobazu Night Lake (湖泊), Eastern Sumida Canal, Benten Island, Floating Water Lanterns,
 * the Sleek Moonlit Arch Bridge (月見大橋, with NO protruding black pier slab!),
 * Sakura-lined Lakeside Embankments, and the Distant Blue Multi-Arch Bridge (New Ref #3 & #1).
 */
export function buildLakeAndBridge(scene) {
  const group = new THREE.Group();
  const waterMat = createWaterMaterial();
  const outlineMaterials = [];
  const { pinkClusters, indigoCluster } = createSakuraClusterTextures();

  function addEdges(mesh, opacity = 0.85, color = '#e5d8bc') {
    const edges = new THREE.EdgesGeometry(mesh.geometry, 18);
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
    outlineMaterials.push(mat);
    mesh.add(new THREE.LineSegments(edges, mat));
  }

  // =========================================================================
  // 1. NIGHT LAKE BASIN + EASTERN SUMIDA CANAL
  // =========================================================================
  const lakeGeo = new THREE.PlaneGeometry(332, 88);
  lakeGeo.rotateX(-Math.PI / 2);
  const lakeMesh = new THREE.Mesh(lakeGeo, waterMat);
  lakeMesh.position.set(0, -0.35, -109);
  group.add(lakeMesh);

  // Eastern curving River Canal running north-south
  const canalCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(156, -0.35, -390),
    new THREE.Vector3(144, -0.35, -220),
    new THREE.Vector3(160, -0.35, -110),
    new THREE.Vector3(172, -0.35, 30),
    new THREE.Vector3(162, -0.35, 220),
  ]);
  const canalPts = canalCurve.getPoints(48);
  const leftSide = [];
  const rightSide = [];
  for (let i = 0; i < canalPts.length; i++) {
    const p = canalPts[i];
    const next = canalPts[Math.min(i + 1, canalPts.length - 1)];
    const prev = canalPts[Math.max(i - 1, 0)];
    const tangent = new THREE.Vector3().subVectors(next, prev).normalize();
    const perp = new THREE.Vector3(-tangent.z, 0, tangent.x).multiplyScalar(13.5);
    leftSide.push(new THREE.Vector3().addVectors(p, perp));
    rightSide.push(new THREE.Vector3().subVectors(p, perp));
  }
  const canalVerts = [];
  const canalIndices = [];
  for (let i = 0; i < leftSide.length; i++) {
    canalVerts.push(leftSide[i].x, -0.35, leftSide[i].z);
    canalVerts.push(rightSide[i].x, -0.35, rightSide[i].z);
    if (i < leftSide.length - 1) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      canalIndices.push(a, b, c, b, d, c);
    }
  }
  const canalGeo = new THREE.BufferGeometry();
  canalGeo.setAttribute('position', new THREE.Float32BufferAttribute(canalVerts, 3));
  canalGeo.setIndex(canalIndices);
  canalGeo.computeVertexNormals();
  group.add(new THREE.Mesh(canalGeo, waterMat));

  // Cream shoreline coping outlines along south (-66) & north (-152) lake banks
  const bankMat = new THREE.MeshBasicMaterial({ color: '#171316' });
  for (const bankZ of [-65.5, -152.5]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(330, 1.1, 1.4), bankMat);
    wall.position.set(0, -0.05, bankZ);
    addEdges(wall, 0.72);
    group.add(wall);
  }

  // Western Wooded Benten Island (弁天島) using layered hand-painted indigo foliage tufts
  const islandGroup = new THREE.Group();
  islandGroup.position.set(-86, 0.05, -110);
  const islShape = new THREE.Shape();
  islShape.moveTo(-22, -4);
  islShape.bezierCurveTo(-24, 14, -6, 18, 12, 13);
  islShape.bezierCurveTo(28, 9, 25, -12, 6, -14);
  islShape.bezierCurveTo(-10, -16, -20, -12, -22, -4);
  const islGeo = new THREE.ShapeGeometry(islShape, 24);
  islGeo.rotateX(-Math.PI / 2);
  islandGroup.add(new THREE.Mesh(islGeo, new THREE.MeshBasicMaterial({ color: '#1b2033' })));

  const islPts = islShape.getPoints(36).map((pt) => new THREE.Vector3(pt.x, 0.14, -pt.y));
  const islOutlineMat = new THREE.LineBasicMaterial({ color: '#d8ccb4', transparent: true, opacity: 0.78 });
  outlineMaterials.push(islOutlineMat);
  islandGroup.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(islPts), islOutlineMat));

  const islFoliageMat = new THREE.MeshBasicMaterial({
    map: indigoCluster,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
  });
  const cardGeo = new THREE.PlaneGeometry(1, 1);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const fx = Math.cos(a) * 9.5;
    const fz = Math.sin(a) * 5.8;
    const cardV = new THREE.Mesh(cardGeo, islFoliageMat);
    cardV.position.set(fx, 2.4, fz);
    cardV.rotation.y = a + 0.5;
    cardV.scale.set(6.8, 5.2, 1);
    islandGroup.add(cardV);

    const cardH = new THREE.Mesh(cardGeo, islFoliageMat);
    cardH.position.set(fx, 2.6, fz);
    cardH.rotation.set(-1.15, a, 0);
    cardH.scale.set(6.4, 5.4, 1);
    islandGroup.add(cardH);
  }

  const shrineBase = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 2.6, 3.6),
    new THREE.MeshBasicMaterial({ color: '#9e2326' })
  );
  shrineBase.position.set(0, 1.3, 0);
  addEdges(shrineBase, 0.9);
  islandGroup.add(shrineBase);
  const shrineRoof = new THREE.Mesh(
    new THREE.ConeGeometry(3.5, 2.2, 4),
    new THREE.MeshBasicMaterial({ color: '#161b2c' })
  );
  shrineRoof.rotation.y = Math.PI / 4;
  shrineRoof.position.set(0, 3.6, 0);
  addEdges(shrineRoof, 0.9);
  islandGroup.add(shrineRoof);
  group.add(islandGroup);

  // Floating Water Lanterns (灯籠流し) drifting across the mirror lake
  const waterLanterns = [];
  const wlGeo = new THREE.BoxGeometry(0.62, 0.72, 0.62);
  const wlMat = new THREE.MeshBasicMaterial({ color: '#ffdf9e' });
  const glowTex = createHalftoneGlowTexture('#fff8d6', '#f4bd67', '#c83334', 128);
  const wlHaloMat = new THREE.SpriteMaterial({
    map: glowTex,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  for (let i = 0; i < 36; i++) {
    const wx = -135 + (i / 35) * 270;
    const wz = -144 + ((i * 29) % 70);
    if (Math.hypot(wx + 86, wz + 110) < 26) continue;

    const wl = new THREE.Group();
    wl.position.set(wx, -0.02, wz);
    const cube = new THREE.Mesh(wlGeo, wlMat);
    addEdges(cube, 0.7, '#8c2224');
    wl.add(cube);

    const halo = new THREE.Sprite(wlHaloMat);
    halo.scale.set(2.2, 2.2, 1);
    wl.add(halo);

    group.add(wl);
    waterLanterns.push({ group: wl, baseX: wx, baseZ: wz, phase: i * 1.13 });
  }

  // =========================================================================
  // 2. SLEEK GRAND MOONLIT ARCH BRIDGE (月見大橋, Z = -108, X ∈ [-46, +46])
  // =========================================================================
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(0, 0, STREET.BRIDGE_Z);

  const bridgeY = (x) => 1.5 + 12.6 * (1 - Math.pow(x / 46, 2));
  const bridgeDarkMat = new THREE.MeshBasicMaterial({ color: '#171215' });
  const globeMat = new THREE.MeshBasicMaterial({ color: '#fff4cb' });
  const globeHaloMat = new THREE.SpriteMaterial({
    map: glowTex,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const segs = 40;
  const xMin = -46;
  const xMax = 46;
  const stepX = (xMax - xMin) / segs;

  for (let i = 0; i < segs; i++) {
    const x0 = xMin + i * stepX;
    const x1 = x0 + stepX;
    const xm = (x0 + x1) * 0.5;
    const y0 = bridgeY(x0);
    const y1 = bridgeY(x1);
    const ym = (y0 + y1) * 0.5;
    const slope = Math.atan2(y1 - y0, stepX);
    const segLen = Math.hypot(stepX, y1 - y0) + 0.06;

    // Slender deck segment
    const deckSeg = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.48, 5.8), bridgeDarkMat);
    deckSeg.position.set(xm, ym, 0);
    deckSeg.rotation.z = slope;
    addEdges(deckSeg, 0.78);
    bridgeGroup.add(deckSeg);

    // Slender lower parabolic structural arch rib
    const ribSeg = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.36, 5.2), bridgeDarkMat);
    ribSeg.position.set(xm, ym - 1.35, 0);
    ribSeg.rotation.z = slope;
    addEdges(ribSeg, 0.72);
    bridgeGroup.add(ribSeg);

    // Fine vertical balustrade stanchions
    for (const rz of [-2.7, 2.7]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.25, 0.16), bridgeDarkMat);
      post.position.set(xm, ym + 0.85, rz);
      addEdges(post, 0.65);
      bridgeGroup.add(post);
    }
  }

  for (const rz of [-2.7, 2.7]) {
    const railPts = [];
    for (let i = 0; i <= segs; i++) {
      const x = xMin + i * stepX;
      railPts.push(new THREE.Vector3(x, bridgeY(x) + 1.48, rz));
    }
    const railMat = new THREE.LineBasicMaterial({ color: '#e5d8bc', transparent: true, opacity: 0.9 });
    outlineMaterials.push(railMat);
    bridgeGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(railPts), railMat));
  }

  // 22 Glowing Golden Globe Lamps along the Bridge curve (11 per side)
  const globeGeo = new THREE.SphereGeometry(0.44, 14, 12);
  for (let i = 0; i < 11; i++) {
    const gx = -42 + i * 8.4;
    const gy = bridgeY(gx) + 1.75;
    for (const gz of [-2.7, 2.7]) {
      const globe = new THREE.Mesh(globeGeo, globeMat);
      globe.position.set(gx, gy, gz);
      bridgeGroup.add(globe);

      const halo = new THREE.Sprite(globeHaloMat);
      halo.position.set(gx, gy, gz);
      halo.scale.set(3.4, 3.4, 1);
      bridgeGroup.add(halo);
    }
  }

  // Poetic Lone White-Rimmed Silhouette at the Arch Apex
  const obsTex = createBridgeObserverTexture();
  const obsMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 2.65),
    new THREE.MeshBasicMaterial({ map: obsTex, alphaTest: 0.45, side: THREE.DoubleSide })
  );
  obsMesh.position.set(0, bridgeY(0) + 1.45, 2.0);
  bridgeGroup.add(obsMesh);

  // Crimson Halftone Mist Curtain under the Parabolic Arch
  const archMistMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uHalftoneStrength: { value: 0.85 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uHalftoneStrength;
      void main() {
        float xNorm = (vUv.x - 0.5) * 2.0;
        float archMaxY = 1.0 - xNorm * xNorm;
        if (vUv.y > archMaxY) discard;

        vec2 px = gl_FragCoord.xy;
        float s = 0.70710678;
        vec2 rot = mat2(s, -s, s, s) * px;
        vec2 cell = fract(rot / 7.5) - 0.5;
        float grad = (1.0 - vUv.y / max(archMaxY, 0.05)) * (1.0 - abs(xNorm) * 0.45);
        float dotR = clamp(grad * 0.44 * uHalftoneStrength, 0.05, 0.44);
        float dMask = 1.0 - smoothstep(dotR - 0.08, dotR + 0.08, length(cell));

        vec3 col = mix(vec3(0.45, 0.08, 0.12), vec3(0.75, 0.16, 0.20), grad);
        float alpha = dMask * grad * 0.62;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const archMist = new THREE.Mesh(new THREE.PlaneGeometry(86, 12.2), archMistMat);
  archMist.position.set(0, 5.8, -0.4);
  bridgeGroup.add(archMist);

  // NOTE: Ugly protruding southPier slab intentionally REMOVED so the lake is a pure mirror!

  // =========================================================================
  // 3. DISTANT BLUE MULTI-ARCH STONE BRIDGE AT Z = -151 & LAKESHORE SAKURA BANKS
  // =========================================================================
  const blueBridgeGroup = new THREE.Group();
  blueBridgeGroup.position.set(0, 0, -151);
  const blueBridgeMat = new THREE.MeshBasicMaterial({ color: '#243a73' });
  const blueDeck = new THREE.Mesh(new THREE.BoxGeometry(76, 1.6, 8.5), blueBridgeMat);
  blueDeck.position.y = 2.6;
  addEdges(blueDeck, 0.82, '#c5d6ff');
  blueBridgeGroup.add(blueDeck);

  for (let i = -3; i <= 3; i++) {
    const px = i * 11;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.8, 8.8), blueBridgeMat);
    pier.position.set(px, 1.0, 0);
    addEdges(pier, 0.78, '#c5d6ff');
    blueBridgeGroup.add(pier);

    const bLamp = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), globeMat);
    bLamp.position.set(px, 3.85, 4.1);
    blueBridgeGroup.add(bLamp);
  }

  // Painted sakura tree banks along the distant north shore flanking the blue bridge (New Ref #3!)
  const shoreFoliageMats = pinkClusters.map(
    (tex) =>
      new THREE.MeshBasicMaterial({
        map: tex,
        color: '#88687e', // Deeper silhouetted evening rose tone for distance depth
        alphaTest: 0.42,
        side: THREE.DoubleSide,
      })
  );
  for (const side of [-1, 1]) {
    for (let k = 0; k < 10; k++) {
      const sx = side * (36 + k * 7.2);
      const sz = 4 + k * 1.4;
      const card = new THREE.Mesh(cardGeo, shoreFoliageMats[k % shoreFoliageMats.length]);
      card.position.set(sx, 4.2, sz);
      card.scale.set(7.5, 5.8, 1);
      blueBridgeGroup.add(card);
    }
  }

  group.add(blueBridgeGroup);
  group.add(bridgeGroup);

  scene.add(group);

  return {
    group,
    update(time, aerialBlend, outlineStrength, halftoneStrength) {
      waterMat.uniforms.uTime.value = time;
      waterMat.uniforms.uAerialBlend.value = aerialBlend;
      waterMat.uniforms.uHalftoneStrength.value = halftoneStrength;

      archMistMat.uniforms.uTime.value = time;
      archMistMat.uniforms.uHalftoneStrength.value = halftoneStrength;

      for (const mat of outlineMaterials) {
        mat.opacity = 0.85 * outlineStrength;
      }

      for (const wl of waterLanterns) {
        wl.group.position.x = wl.baseX + Math.sin(time * 0.45 + wl.phase) * 0.9;
        wl.group.position.y = -0.04 + Math.sin(time * 2.1 + wl.phase) * 0.05;
        wl.group.rotation.y = Math.sin(time * 0.6 + wl.phase) * 0.25;
      }
    },
  };
}
