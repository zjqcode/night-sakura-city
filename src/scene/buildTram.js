import * as THREE from 'three';
import {
  createTramFrontTexture,
  createTramSideTexture,
  createHalftoneGlowTexture,
  createSakuraBlossomTexture,
} from '../textures/printTextures.js';
import { createSakuraClusterTextures } from '../textures/sakuraFoliageTextures.js';

/**
 * Vintage Asakusa Tram (Ref 3 centerpiece):
 * - Centered on rails at X = 0, riding Z ∈ [-135, +62] (starts at Z = +8)
 * - Front/rear "浅草" destination boards, "十" route plate, crimson waist stripe, glowing cabin
 * - Bright brass headlight with additive concentric halftone halo
 * - Lush pink halftone-shaded sakura blossom mounds piled across the roof
 */
export function buildTram(scene) {
  const tramGroup = new THREE.Group();
  tramGroup.name = 'asakusa_tram';
  tramGroup.position.set(0, 0, 1.5);

  const width = 3.25;
  const bodyHeight = 4.35;
  const length = 9.4;

  const frontTex = createTramFrontTexture();
  const sideTex = createTramSideTexture();
  const darkMat = new THREE.MeshBasicMaterial({ color: '#140f10' });
  const frontMat = new THREE.MeshBasicMaterial({ map: frontTex });
  const sideMat = new THREE.MeshBasicMaterial({ map: sideTex });

  // Main carriage box: +x, -x, +y, -y, +z, -z
  const bodyGeo = new THREE.BoxGeometry(width, bodyHeight, length);
  const bodyMesh = new THREE.Mesh(bodyGeo, [sideMat, sideMat, darkMat, darkMat, frontMat, frontMat]);
  bodyMesh.position.y = 0.72 + bodyHeight * 0.5;
  bodyMesh.name = 'asakusa_tram';
  tramGroup.add(bodyMesh);

  // Cream woodblock edges around hull
  const bodyEdges = new THREE.EdgesGeometry(bodyGeo, 20);
  const edgeMat = new THREE.LineBasicMaterial({
    color: '#e5d8bc',
    transparent: true,
    opacity: 0.82,
  });
  bodyMesh.add(new THREE.LineSegments(bodyEdges, edgeMat));

  // Curved Clerestory Roof
  const roofGeo = new THREE.BoxGeometry(width + 0.24, 0.36, length + 0.35);
  const roofMat = new THREE.MeshBasicMaterial({ color: '#191315' });
  const roofMesh = new THREE.Mesh(roofGeo, roofMat);
  roofMesh.position.y = 0.72 + bodyHeight + 0.16;
  tramGroup.add(roofMesh);

  const upperMonitorGeo = new THREE.BoxGeometry(width * 0.58, 0.38, length * 0.72);
  const upperMonitor = new THREE.Mesh(upperMonitorGeo, roofMat);
  upperMonitor.position.y = 0.72 + bodyHeight + 0.5;
  upperMonitor.add(new THREE.LineSegments(new THREE.EdgesGeometry(upperMonitorGeo), edgeMat));
  tramGroup.add(upperMonitor);

  // Undercarriage Bogies, Wheels & Fender
  const bogieGeo = new THREE.BoxGeometry(width * 0.86, 0.52, length * 0.86);
  const bogieMat = new THREE.MeshBasicMaterial({ color: '#0d090a' });
  const bogie = new THREE.Mesh(bogieGeo, bogieMat);
  bogie.position.y = 0.44;
  tramGroup.add(bogie);

  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.16, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshBasicMaterial({ color: '#261e20' });
  const wheelRimMat = new THREE.LineBasicMaterial({ color: '#cbbd9f', transparent: true, opacity: 0.5 });

  for (const wz of [-3.1, -1.8, 1.8, 3.1]) {
    for (const wx of [-1.15, 1.15]) {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat);
      wheel.position.set(wx, 0.38, wz);
      wheel.add(new THREE.LineSegments(new THREE.EdgesGeometry(wheelGeo, 25), wheelRimMat));
      tramGroup.add(wheel);
    }
  }

  // Pantograph / Trolley Pole reaching overhead wire at Y = 6.9
  const poleMat = new THREE.LineBasicMaterial({ color: '#dfd2b5' });
  const pantoPts = [
    new THREE.Vector3(-0.6, 5.55, -0.8),
    new THREE.Vector3(-0.6, 6.3, 0.2),
    new THREE.Vector3(-0.6, 6.9, -0.4),
    new THREE.Vector3(0.6, 6.9, -0.4),
    new THREE.Vector3(0.6, 6.3, 0.2),
    new THREE.Vector3(0.6, 5.55, -0.8),
  ];
  tramGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pantoPts), poleMat));

  // Front Brass Headlight + Additive Halftone Halo
  const lampHousingGeo = new THREE.CylinderGeometry(0.28, 0.3, 0.22, 16);
  lampHousingGeo.rotateX(Math.PI / 2);
  const lampHousing = new THREE.Mesh(lampHousingGeo, new THREE.MeshBasicMaterial({ color: '#1b1414' }));
  lampHousing.position.set(0, 2.22, length * 0.5 + 0.08);
  tramGroup.add(lampHousing);

  const bulbGeo = new THREE.CircleGeometry(0.24, 16);
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#fff8d9' });
  const bulb = new THREE.Mesh(bulbGeo, bulbMat);
  bulb.position.set(0, 2.22, length * 0.5 + 0.2);
  tramGroup.add(bulb);

  const glowTex = createHalftoneGlowTexture('#fff8da', '#f7cb74', '#d9913b', 256);
  const haloMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: '#fff1c4',
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const headHalo = new THREE.Sprite(haloMat);
  headHalo.position.set(0, 2.22, length * 0.5 + 0.32);
  headHalo.scale.set(3.8, 3.8, 1);
  tramGroup.add(headHalo);

  // Subtle warm point light on the tram front
  const tramLight = new THREE.PointLight('#fae4a5', 2.2, 18, 1.5);
  tramLight.position.set(0, 2.3, length * 0.5 + 1.2);
  tramGroup.add(tramLight);

  // Roof Sakura Blossom Clusters: layered hand-painted ukiyo-e foliage cards (no smooth spheres!)
  const { pinkClusters } = createSakuraClusterTextures();
  const roofClusterMats = pinkClusters.map(
    (tex) =>
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: false,
        alphaTest: 0.42,
        side: THREE.DoubleSide,
      })
  );
  const cardGeo = new THREE.PlaneGeometry(1, 1);
  const roofBoughs = [
    [0, 5.75, 3.3, 3.2, 2.3, 0.1, -0.1],
    [0, 5.75, 3.3, 3.0, 2.1, 1.55, 0.12],
    [-0.9, 5.6, 2.2, 2.4, 1.9, -0.4, 0.18],
    [0.9, 5.65, 2.0, 2.5, 1.95, 0.45, -0.15],
    [0.15, 5.95, 0.9, 3.3, 2.4, 0.25, -0.1],
    [0.15, 5.95, 0.9, 3.1, 2.2, 1.8, 0.12],
    [-0.6, 5.8, -0.6, 2.8, 2.1, -0.3, 0.1],
    [0.7, 5.75, -1.4, 2.6, 2.0, 0.6, -0.1],
    [-0.2, 5.85, -2.5, 3.0, 2.2, 0.15, 0.08],
    [-0.2, 5.85, -2.5, 2.8, 2.0, 1.65, -0.12],
    [0, 5.72, 0.2, 3.5, 4.4, 0.1, -1.35],
    [0, 5.7, 2.8, 3.2, 2.8, 0.2, -1.2],
  ];
  for (let i = 0; i < roofBoughs.length; i++) {
    const [px, py, pz, w, h, ry, rx] = roofBoughs[i];
    const card = new THREE.Mesh(cardGeo, roofClusterMats[i % roofClusterMats.length]);
    card.position.set(px, py, pz);
    card.rotation.set(rx, ry, 0);
    card.scale.set(w, h, 1);
    card.name = 'asakusa_tram';
    tramGroup.add(card);
  }

  // Crisp accent 5-petal blossom cards around roof eaves
  const blossomTex = createSakuraBlossomTexture();
  const blossomMat = new THREE.SpriteMaterial({
    map: blossomTex,
    transparent: true,
    alphaTest: 0.35,
  });
  for (let i = 0; i < 30; i++) {
    const sp = new THREE.Sprite(blossomMat);
    const angle = (i / 30) * Math.PI * 2;
    sp.position.set(
      Math.sin(angle * 2.3) * 1.48,
      5.48 + Math.random() * 0.85,
      -4.1 + (i / 30) * 8.4
    );
    const sc = 0.4 + (i % 3) * 0.12;
    sp.scale.set(sc, sc, 1);
    tramGroup.add(sp);
  }

  scene.add(tramGroup);

  let tramZ = 1.5;
  let bellSquash = 0;

  return {
    group: tramGroup,
    getZ: () => tramZ,
    triggerBellReaction() {
      bellSquash = 1.0;
    },
    update(time, dt, speedScale, isPaused, outlineStrength, halftoneStrength) {
      if (!isPaused) {
        tramZ += dt * 3.1 * speedScale;
        if (tramZ > 64) {
          tramZ = -54;
        }
      }

      const railBob = isPaused ? 0 : Math.abs(Math.sin(tramZ * 1.8)) * 0.032;
      if (bellSquash > 0) {
        bellSquash = Math.max(0, bellSquash - dt * 2.5);
      }
      const squashBounce = Math.sin(bellSquash * Math.PI * 3.0) * bellSquash * 0.08;

      tramGroup.position.z = tramZ;
      tramGroup.position.y = railBob + Math.max(0, squashBounce);

      const haloScale = 3.6 + Math.sin(time * 5.0) * 0.18 + bellSquash * 1.2;
      headHalo.scale.set(haloScale, haloScale, 1);

      edgeMat.opacity = 0.82 * outlineStrength;
    },
  };
}
