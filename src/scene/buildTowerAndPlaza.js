import * as THREE from 'three';
import { STREET } from '../config/palette.js';
import {
  createTowerWallTexture,
  createTowerGalleryTexture,
  createSakuraPetalGardenTexture,
  createHalftoneGlowTexture,
  createSakuraBlossomTexture,
} from '../textures/printTextures.js';
import { createSakuraClusterTextures } from '../textures/sakuraFoliageTextures.js';

/**
 * Builds the slender 12-Story Octagonal Ryounkaku Tall Tower (浅草凌雲閣, Height ≈ 66)
 * and the Giant Sakura-Petal Ring Plaza (桜輪の広場, New Ref #1 & #5).
 */
export function buildTowerAndPlaza(scene) {
  const group = new THREE.Group();
  const [tx, , tz] = STREET.TOWER_POS;
  group.position.set(tx, 0, tz);

  const outlineMaterials = [];
  function addEdges(mesh, opacity = 0.88, color = '#e5d8bc') {
    const edges = new THREE.EdgesGeometry(mesh.geometry, 18);
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
    outlineMaterials.push(mat);
    mesh.add(new THREE.LineSegments(edges, mat));
  }

  // =========================================================================
  // 1. SLENDER 12-STORY OCTAGONAL TALL TOWER (浅草凌雲閣, Height ≈ 66 units)
  // =========================================================================
  const towerGroup = new THREE.Group();
  towerGroup.name = 'ryounkaku_tower';

  const darkBrickMat = new THREE.MeshBasicMaterial({ color: '#171c2e' });
  const roofMat = new THREE.MeshBasicMaterial({ color: '#1b2747' });
  const wallTex = createTowerWallTexture();
  const wallMat = new THREE.MeshBasicMaterial({ map: wallTex });
  const galleryTex = createTowerGalleryTexture();
  const galleryMat = new THREE.MeshBasicMaterial({ map: galleryTex });

  // Ground octagonal stone plinth
  const plinthGeo = new THREE.CylinderGeometry(5.15, 5.75, 5.2, 8);
  const plinth = new THREE.Mesh(plinthGeo, darkBrickMat);
  plinth.position.y = 2.6;
  plinth.name = 'ryounkaku_tower';
  addEdges(plinth, 0.9);
  towerGroup.add(plinth);

  // Slender 10-story tapered octagonal brick shaft (Y: 5.2 -> 46.7)
  const shaftGeo = new THREE.CylinderGeometry(3.45, 4.65, 41.5, 8, 1, true);
  const shaft = new THREE.Mesh(shaftGeo, wallMat);
  shaft.position.y = 25.95;
  shaft.name = 'ryounkaku_tower';
  addEdges(shaft, 0.72);
  towerGroup.add(shaft);

  // 10 protruding octagonal cornice balconies
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const r = THREE.MathUtils.lerp(4.85, 3.65, t);
    const cGeo = new THREE.CylinderGeometry(r, r + 0.14, 0.32, 8);
    const cornice = new THREE.Mesh(cGeo, darkBrickMat);
    cornice.position.y = 5.2 + t * 41.5;
    addEdges(cornice, 0.85);
    towerGroup.add(cornice);
  }

  // 11th & 12th Observation Arched Colonnade Galleries (delicate dark pillars over warm amber glass!)
  const obs1Geo = new THREE.CylinderGeometry(3.35, 3.45, 4.3, 8, 1, true);
  const obs1 = new THREE.Mesh(obs1Geo, galleryMat);
  obs1.position.y = 48.85;
  obs1.name = 'ryounkaku_tower';
  addEdges(obs1, 0.88);
  towerGroup.add(obs1);

  const obs1CapGeo = new THREE.CylinderGeometry(3.7, 3.7, 0.42, 8);
  const obs1Cap = new THREE.Mesh(obs1CapGeo, darkBrickMat);
  obs1Cap.position.y = 51.2;
  addEdges(obs1Cap, 0.9);
  towerGroup.add(obs1Cap);

  const obs2Geo = new THREE.CylinderGeometry(2.75, 2.9, 3.8, 8, 1, true);
  const obs2 = new THREE.Mesh(obs2Geo, galleryMat);
  obs2.position.y = 53.3;
  obs2.name = 'ryounkaku_tower';
  addEdges(obs2, 0.88);
  towerGroup.add(obs2);

  // Steep Octagonal Cupola Roof + Cream Ribs + Spire Beacon (Y: 55.2 -> 66.8)
  const cupolaGeo = new THREE.ConeGeometry(3.35, 7.2, 8);
  const cupola = new THREE.Mesh(cupolaGeo, roofMat);
  cupola.position.y = 58.8;
  cupola.name = 'ryounkaku_tower';
  addEdges(cupola, 0.92);
  towerGroup.add(cupola);

  const spireGeo = new THREE.CylinderGeometry(0.07, 0.2, 4.6, 6);
  const spire = new THREE.Mesh(spireGeo, new THREE.MeshBasicMaterial({ color: '#f2e4bd' }));
  spire.position.y = 64.6;
  towerGroup.add(spire);

  const glowTex = createHalftoneGlowTexture('#fff9db', '#f5cb75', '#d97c3b', 256);
  const beaconMat = new THREE.SpriteMaterial({
    map: glowTex,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const beaconSprite = new THREE.Sprite(beaconMat);
  beaconSprite.position.y = 67.0;
  beaconSprite.scale.set(6.8, 6.8, 1);
  towerGroup.add(beaconSprite);

  group.add(towerGroup);

  // =========================================================================
  // 2. GIANT SAKURA-PETAL RING PLAZA (桜輪の広場, New Ref #1!)
  // =========================================================================
  const plazaPadGeo = new THREE.CircleGeometry(49.5, 64);
  plazaPadGeo.rotateX(-Math.PI / 2);
  // Harmonize plaza stone color with the midnight-indigo city grid
  const plazaPadMat = new THREE.MeshBasicMaterial({ color: '#1a233d' });
  const plazaPad = new THREE.Mesh(plazaPadGeo, plazaPadMat);
  plazaPad.position.y = 0.08;
  group.add(plazaPad);

  // Double Golden Promenade Rings
  const ring1Geo = new THREE.RingGeometry(42.8, 45.2, 80);
  ring1Geo.rotateX(-Math.PI / 2);
  const ring1 = new THREE.Mesh(
    ring1Geo,
    new THREE.MeshBasicMaterial({ color: '#d8be82', transparent: true, opacity: 0.85 })
  );
  ring1.position.y = 0.14;
  group.add(ring1);

  const ring2Geo = new THREE.RingGeometry(46.0, 46.7, 80);
  ring2Geo.rotateX(-Math.PI / 2);
  const ring2 = new THREE.Mesh(
    ring2Geo,
    new THREE.MeshBasicMaterial({ color: '#f3e5c0', transparent: true, opacity: 0.92 })
  );
  ring2.position.y = 0.15;
  group.add(ring2);

  // Orbiting Golden Comet Beacon gliding smoothly around the Ring
  const orbitGroup = new THREE.Group();
  const orbitCore = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 16, 12),
    new THREE.MeshBasicMaterial({ color: '#fff7d4' })
  );
  orbitCore.position.set(0, 1.3, 44.0);
  orbitGroup.add(orbitCore);

  const orbitHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  orbitHalo.position.set(0, 1.3, 44.0);
  orbitHalo.scale.set(16, 16, 1);
  orbitGroup.add(orbitHalo);
  group.add(orbitGroup);

  // 5 Symmetrical Giant Halftone-Pink Notched Sakura-Petal Park Islands around the Tower
  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, 10.5);
  petalShape.bezierCurveTo(-11.5, 18.0, -11.5, 34.0, -3.5, 39.5);
  petalShape.lineTo(0, 34.5);
  petalShape.lineTo(3.5, 39.5);
  petalShape.bezierCurveTo(11.5, 34.0, 11.5, 18.0, 0, 10.5);

  const petalGeo = new THREE.ShapeGeometry(petalShape, 20);
  petalGeo.rotateX(-Math.PI / 2);
  const petalTex = createSakuraPetalGardenTexture();
  const petalParkMat = new THREE.MeshBasicMaterial({ map: petalTex });
  const petalBorderMat = new THREE.LineBasicMaterial({ color: '#f0dfc0', transparent: true, opacity: 0.9 });

  const miniLanternGeo = new THREE.SphereGeometry(0.95, 12, 10);
  const miniLanternMat = new THREE.MeshBasicMaterial({ color: '#f6d178' });
  const petalLanternHaloMat = new THREE.SpriteMaterial({
    map: glowTex,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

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
  const cardGeo = new THREE.PlaneGeometry(1, 1);
  const trunkMat = new THREE.MeshBasicMaterial({ color: '#140e10' });

  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const pMesh = new THREE.Mesh(petalGeo, petalParkMat);
    pMesh.position.y = 0.22;
    pMesh.rotation.y = ang;
    const borderPts = petalShape.getPoints(48).map((pt) => new THREE.Vector3(pt.x, 0.28, -pt.y));
    const borderGeo = new THREE.BufferGeometry().setFromPoints(borderPts);
    const borderLine = new THREE.LineLoop(borderGeo, petalBorderMat);
    borderLine.rotation.y = ang;
    group.add(pMesh);
    group.add(borderLine);

    const d = 27.5;
    const lx = -Math.sin(ang) * d;
    const lz = -Math.cos(ang) * d;
    const lantern = new THREE.Mesh(miniLanternGeo, miniLanternMat);
    lantern.position.set(lx, 1.1, lz);
    group.add(lantern);

    const lHalo = new THREE.Sprite(petalLanternHaloMat);
    lHalo.position.set(lx, 1.2, lz);
    lHalo.scale.set(6.5, 6.5, 1);
    group.add(lHalo);
  }

  // Ring of 22 Lacy Painted Sakura Trees around the Plaza perimeter (leave South entry open)
  const blossomTex = createSakuraBlossomTexture();
  const blossomCardMat = new THREE.SpriteMaterial({ map: blossomTex, transparent: true, alphaTest: 0.35 });

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    if (Math.cos(a) > 0.85) continue;
    const rx = Math.sin(a) * 48.5;
    const rz = Math.cos(a) * 48.5;

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 3.8, 6), trunkMat);
    trunk.position.set(rx, 1.9, rz);
    group.add(trunk);

    const cMat = clusterMats[i % clusterMats.length];
    for (let p = 0; p < 3; p++) {
      const card = new THREE.Mesh(cardGeo, cMat);
      card.position.set(rx, 4.9 + (p % 2) * 0.5, rz);
      card.rotation.set(p === 2 ? -1.2 : 0.1, a + p * 1.05, 0);
      card.scale.set(5.4, 4.4, 1);
      group.add(card);
    }

    const sp = new THREE.Sprite(blossomCardMat);
    sp.position.set(rx, 5.9, rz);
    sp.scale.set(1.15, 1.15, 1);
    group.add(sp);
  }

  scene.add(group);

  return {
    group,
    towerGroup,
    update(time, outlineStrength) {
      for (const mat of outlineMaterials) {
        mat.opacity = 0.88 * outlineStrength;
      }
      petalBorderMat.opacity = 0.9 * outlineStrength;

      orbitGroup.rotation.y = time * 0.16;
      const bScale = 6.5 + Math.sin(time * 3.2) * 0.95;
      beaconSprite.scale.set(bScale, bScale, 1);
    },
  };
}
