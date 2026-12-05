import * as THREE from 'three';
import { STREET } from '../config/palette.js';
import { createSakuraClusterTextures } from '../textures/sakuraFoliageTextures.js';
import { createLanternTexture, createHalftoneGlowTexture, createSakuraBlossomTexture } from '../textures/printTextures.js';

/**
 * Builds the Taisho boulevard flora & illumination:
 * - Sculptural gnarled ink-trunk Sakura trees with layered hand-painted ukiyo-e blossom cluster cards
 *   (zero smooth spheres, lacy botanical silhouettes, keeps central tram corridor |X| < 4.8 clear!)
 * - Ornate cast-iron Gas Streetlamps with glowing octagonal glass & halftone halo
 * - Sagging parabolic overhead catenary wires strung with swaying red "桜" paper lanterns
 */
export function buildTreesAndLamps(scene) {
  const group = new THREE.Group();
  const { pinkClusters } = createSakuraClusterTextures();

  const clusterMats = pinkClusters.map(
    (tex) =>
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: false,
        alphaTest: 0.42,
        side: THREE.DoubleSide,
      })
  );

  const trunkMat = new THREE.MeshBasicMaterial({ color: '#140e10' });
  const trunkEdgeMat = new THREE.LineBasicMaterial({ color: '#d8c8a8', transparent: true, opacity: 0.48 });

  const blossomTex = createSakuraBlossomTexture();
  const blossomSpriteMat = new THREE.SpriteMaterial({
    map: blossomTex,
    transparent: true,
    alphaTest: 0.35,
  });

  const canopyGroups = [];
  const cardGeo = new THREE.PlaneGeometry(1, 1);

  // 1. Alternating Sidewalk Sakura Trees (X = ±13.5, Z = 63 down to -58 step 18)
  function createSakuraTree(xPos, zPos, side, seed) {
    const tree = new THREE.Group();
    tree.position.set(xPos, 0.2, zPos);

    // Sculpted crooked main trunk
    const lowerTrunkGeo = new THREE.CylinderGeometry(0.28, 0.44, 2.7, 7);
    const lowerTrunk = new THREE.Mesh(lowerTrunkGeo, trunkMat);
    lowerTrunk.position.y = 1.35;
    lowerTrunk.rotation.z = side * 0.06;
    lowerTrunk.add(new THREE.LineSegments(new THREE.EdgesGeometry(lowerTrunkGeo, 28), trunkEdgeMat));
    tree.add(lowerTrunk);

    const upperTrunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 2.3, 7);
    const upperTrunk = new THREE.Mesh(upperTrunkGeo, trunkMat);
    upperTrunk.position.set(-side * 0.22, 3.4, 0.05);
    upperTrunk.rotation.z = side * 0.16;
    tree.add(upperTrunk);

    // Gnarled forked branches reaching gracefully over sidewalk (kept outside |X| < 5.0)
    const limbSpecs = [
      { rx: 0.18, rz: side * 0.62, len: 3.6, y: 4.1 },
      { rx: -0.38, rz: side * 0.32, len: 3.0, y: 4.35 },
      { rx: 0.45, rz: -side * 0.34, len: 2.8, y: 4.2 },
      { rx: -0.22, rz: side * 0.78, len: 2.6, y: 4.55 },
    ];
    for (const lb of limbSpecs) {
      const lGeo = new THREE.CylinderGeometry(0.08, 0.17, lb.len, 6);
      const limb = new THREE.Mesh(lGeo, trunkMat);
      limb.position.set(-side * Math.sin(lb.rz) * lb.len * 0.36, lb.y + 0.55, Math.sin(lb.rx) * lb.len * 0.36);
      limb.rotation.set(lb.rx, 0, lb.rz);
      tree.add(limb);
    }

    // Layered 3D painted sakura cluster cards (crossed planes & tilted boughs)
    const canopy = new THREE.Group();
    const boughs = [
      { dx: -side * 1.9, dy: 6.1, dz: 0.2, w: 5.2, h: 4.3, ry: 0.2, rx: -0.15 },
      { dx: -side * 1.9, dy: 6.1, dz: 0.2, w: 5.0, h: 4.1, ry: 1.75, rx: 0.12 },
      { dx: -side * 3.1, dy: 5.5, dz: -0.9, w: 4.1, h: 3.5, ry: -0.4, rx: -0.18 },
      { dx: -side * 3.1, dy: 5.5, dz: -0.9, w: 3.9, h: 3.3, ry: 1.2, rx: 0.15 },
      { dx: -side * 0.4, dy: 6.8, dz: 1.1, w: 4.6, h: 3.8, ry: 0.65, rx: -0.1 },
      { dx: -side * 0.4, dy: 6.8, dz: 1.1, w: 4.4, h: 3.6, ry: 2.2, rx: 0.12 },
      { dx: side * 1.1, dy: 6.0, dz: -1.1, w: 4.2, h: 3.6, ry: 0.1, rx: -0.12 },
      { dx: side * 1.1, dy: 6.0, dz: -1.1, w: 4.0, h: 3.4, ry: 1.6, rx: 0.14 },
      { dx: -side * 2.3, dy: 4.9, dz: 1.4, w: 3.5, h: 3.0, ry: -0.7, rx: 0.2 },
      { dx: -side * 1.1, dy: 5.6, dz: -1.6, w: 3.8, h: 3.2, ry: 0.9, rx: -0.2 },
      // Soft top crown horizontal layer for aerial view volume
      { dx: -side * 1.4, dy: 6.4, dz: 0.0, w: 5.6, h: 5.2, ry: 0.4, rx: -1.22 },
      { dx: -side * 2.6, dy: 5.8, dz: -0.6, w: 4.4, h: 4.0, ry: 1.1, rx: -1.18 },
    ];

    for (let i = 0; i < boughs.length; i++) {
      const b = boughs[i];
      const mat = clusterMats[(seed + i) % clusterMats.length];
      const card = new THREE.Mesh(cardGeo, mat);
      card.position.set(b.dx, b.dy, b.dz);
      card.rotation.set(b.rx, b.ry + (seed % 3) * 0.25, 0);
      card.scale.set(b.w, b.h, 1);
      canopy.add(card);
    }

    // Crisp accent 5-petal blossom cards around outer drooping tips
    for (let k = 0; k < 12; k++) {
      const sp = new THREE.Sprite(blossomSpriteMat);
      const ang = (k / 12) * Math.PI * 2 + seed;
      sp.position.set(
        -side * 1.3 + Math.cos(ang) * (2.1 + (k % 3) * 0.45),
        4.9 + Math.sin(ang * 2) * 1.35,
        Math.sin(ang) * (2.1 + (k % 2) * 0.5)
      );
      const sc = 0.48 + (k % 3) * 0.14;
      sp.scale.set(sc, sc, 1);
      canopy.add(sp);
    }

    tree.add(canopy);
    canopyGroups.push({ canopy, phase: seed * 0.8 + zPos * 0.1, xPos, zPos });
    return tree;
  }

  let treeIdx = 0;
  for (let z = 63; z >= -58; z -= STREET.LAMP_SPACING) {
    group.add(createSakuraTree(-13.5, z, -1, treeIdx++));
    group.add(createSakuraTree(13.5, z, 1, treeIdx++));
  }

  // Delicate foreground overhanging blossom sprigs along building eaves
  const overhangGroup = new THREE.Group();
  for (let i = 0; i < 32; i++) {
    const sp = new THREE.Sprite(blossomSpriteMat);
    sp.position.set(
      9.2 + (i % 6) * 1.35 + Math.sin(i) * 0.5,
      10.6 + Math.cos(i * 1.7) * 1.05,
      -12 + (i / 32) * 42
    );
    const sc = 0.52 + (i % 4) * 0.16;
    sp.scale.set(sc, sc, 1);
    overhangGroup.add(sp);
  }
  group.add(overhangGroup);

  // 2. Ornate Cast-Iron Gas Streetlamps (X = ±11.2, Z = 72 down to -60 step 18)
  const lampMetalMat = new THREE.MeshBasicMaterial({ color: '#140f10' });
  const lampEdgeMat = new THREE.LineBasicMaterial({ color: '#d5c6a6', transparent: true, opacity: 0.72 });
  const lampGlassMat = new THREE.MeshBasicMaterial({ color: '#fff3c6' });
  const warmGlowTex = createHalftoneGlowTexture('#fff8d8', '#f5cb75', '#d48d3a', 256);
  const lampHaloMat = new THREE.SpriteMaterial({
    map: warmGlowTex,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const postBaseGeo = new THREE.CylinderGeometry(0.22, 0.34, 1.1, 8);
  const postShaftGeo = new THREE.CylinderGeometry(0.11, 0.16, 4.3, 8);
  const lanternHeadGeo = new THREE.CylinderGeometry(0.42, 0.26, 0.78, 6);
  const capGeo = new THREE.ConeGeometry(0.5, 0.45, 6);

  function createGasLamp(x, z) {
    const lamp = new THREE.Group();
    lamp.position.set(x, 0.2, z);

    const base = new THREE.Mesh(postBaseGeo, lampMetalMat);
    base.position.y = 0.55;
    base.add(new THREE.LineSegments(new THREE.EdgesGeometry(postBaseGeo, 25), lampEdgeMat));
    lamp.add(base);

    const shaft = new THREE.Mesh(postShaftGeo, lampMetalMat);
    shaft.position.y = 3.2;
    lamp.add(shaft);

    const head = new THREE.Mesh(lanternHeadGeo, lampGlassMat);
    head.position.y = 5.75;
    head.add(new THREE.LineSegments(new THREE.EdgesGeometry(lanternHeadGeo, 15), lampEdgeMat));
    lamp.add(head);

    const cap = new THREE.Mesh(capGeo, lampMetalMat);
    cap.position.y = 6.36;
    cap.add(new THREE.LineSegments(new THREE.EdgesGeometry(capGeo, 15), lampEdgeMat));
    lamp.add(cap);

    const halo = new THREE.Sprite(lampHaloMat);
    halo.position.y = 5.78;
    halo.scale.set(3.8, 3.8, 1);
    lamp.add(halo);

    return lamp;
  }

  for (let z = 72; z >= -60; z -= STREET.LAMP_SPACING) {
    group.add(createGasLamp(-11.2, z));
    group.add(createGasLamp(11.2, z));
  }

  // 3. Central Trolley Overhead Wire (Y = 6.9) & Parabolic Lantern Swags
  const wireMat = new THREE.LineBasicMaterial({
    color: '#c9bba0',
    transparent: true,
    opacity: 0.42,
  });

  const trolleyWireGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 6.9, 85),
    new THREE.Vector3(0, 6.9, -62),
  ]);
  group.add(new THREE.Line(trolleyWireGeo, wireMat));

  const lanternTex = createLanternTexture();
  const lanternBodyMat = new THREE.MeshBasicMaterial({ map: lanternTex });
  const redGlowTex = createHalftoneGlowTexture('#ffd9b5', '#e8523f', '#a81e24', 256);
  const redHaloMat = new THREE.SpriteMaterial({
    map: redGlowTex,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const lanternGeo = new THREE.SphereGeometry(0.46, 12, 10);
  lanternGeo.scale(0.86, 1.24, 0.86);

  const lanternPivots = [];
  const lanternXs = [-13.2, -9.0, -4.6, 4.6, 9.0, 13.2];

  for (let z = 68; z >= -58; z -= 18) {
    const curvePts = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const x = -17.8 + t * 35.6;
      const sag = 1.85 * (1 - Math.pow((t - 0.5) * 2, 2));
      curvePts.push(new THREE.Vector3(x, 12.1 - sag, z));
    }
    const swagGeo = new THREE.BufferGeometry().setFromPoints(curvePts);
    group.add(new THREE.Line(swagGeo, wireMat));

    for (let j = 0; j < lanternXs.length; j++) {
      const lx = lanternXs[j];
      const t = (lx + 17.8) / 35.6;
      const sag = 1.85 * (1 - Math.pow((t - 0.5) * 2, 2));
      const wireY = 12.1 - sag;

      const pivot = new THREE.Group();
      pivot.position.set(lx, wireY, z);

      const cordGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, -0.45, 0),
      ]);
      pivot.add(new THREE.Line(cordGeo, wireMat));

      const body = new THREE.Mesh(lanternGeo, lanternBodyMat);
      body.position.y = -0.95;
      body.name = 'sakura_lantern';
      body.userData.lanternIndex = lanternPivots.length;
      pivot.add(body);

      const aura = new THREE.Sprite(redHaloMat);
      aura.position.y = -0.95;
      aura.scale.set(3.0, 3.0, 1);
      pivot.add(aura);

      group.add(pivot);
      lanternPivots.push({
        pivot,
        phase: lx * 0.7 + z * 0.3,
        impulse: 0,
      });
    }
  }

  scene.add(group);

  return {
    group,
    swingLantern(index) {
      const item = lanternPivots[index];
      if (item) {
        item.impulse = 1.0;
      }
    },
    update(time, dt, halftoneStrength, outlineStrength, gustPos, gustStrength) {
      trunkEdgeMat.opacity = 0.48 * outlineStrength;
      lampEdgeMat.opacity = 0.75 * outlineStrength;

      // Gentle breeze + interactive gust sway on sakura foliage canopies
      for (const cg of canopyGroups) {
        const dist = Math.hypot(cg.xPos - gustPos.x, cg.zPos - gustPos.z);
        const gustPull = Math.exp(-dist * 0.06) * gustStrength * 0.16;
        cg.canopy.rotation.z = Math.sin(time * 1.4 + cg.phase) * 0.022 + Math.sin(time * 8.0) * gustPull;
        cg.canopy.rotation.x = Math.cos(time * 1.1 + cg.phase) * 0.015;
      }

      for (const lp of lanternPivots) {
        if (lp.impulse > 0) {
          lp.impulse = Math.max(0, lp.impulse - dt * 0.55);
        }
        const gentleSway = Math.sin(time * 1.45 + lp.phase) * 0.06;
        const kickSway = Math.sin(time * 9.0 + lp.phase) * 0.42 * lp.impulse;
        lp.pivot.rotation.z = gentleSway + kickSway;
        lp.pivot.rotation.x = Math.cos(time * 1.15 + lp.phase) * 0.03;
      }
    },
  };
}
