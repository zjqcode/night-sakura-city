import * as THREE from 'three';
import { STREET } from '../config/palette.js';
import {
  createFestivalLanternTexture,
  createNoboriBannerTexture,
  createAlleyFacadeTexture,
  createHalftoneGlowTexture,
} from '../textures/printTextures.js';
import { createPedestrianTextures } from '../textures/pedestrianTextures.js';

/**
 * Builds the bustling Festival Lantern Alley ("此処は宴 · 提灯横丁", New Ref #2):
 * Anchored at (-56, 0, +42) angled diagonally toward the Ryounkaku Tall Tower (0, 0, -195),
 * filled with dense rows of giant orange-halftone chochin lanterns, vertical crimson nobori banners,
 * illuminated indigo tea-house facades, and bustling lantern-carrying festival crowds.
 */
export function buildLanternAlley(scene) {
  const alleyGroup = new THREE.Group();
  alleyGroup.position.set(...STREET.ALLEY_ORIGIN);
  alleyGroup.rotation.y = STREET.ALLEY_YAW;

  const alleyWidth = 11.4;
  const alleyLength = 94;
  const outlineMaterials = [];

  function addEdges(mesh, opacity = 0.85, color = '#e8dcb9') {
    const edges = new THREE.EdgesGeometry(mesh.geometry, 18);
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
    outlineMaterials.push(mat);
    mesh.add(new THREE.LineSegments(edges, mat));
  }

  // 1. Alley Wet Indigo-Stone Floor
  const floorGeo = new THREE.PlaneGeometry(alleyWidth + 2.0, alleyLength);
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = new THREE.MeshBasicMaterial({ color: '#1b2136' });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.set(0, 0.04, -alleyLength * 0.5 + 2);
  alleyGroup.add(floor);

  // Subtle golden sidewalk edge borders
  for (const sx of [-alleyWidth * 0.5 + 0.6, alleyWidth * 0.5 - 0.6]) {
    const curb = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(sx, 0.08, 2),
        new THREE.Vector3(sx, 0.08, -alleyLength + 2),
      ]),
      new THREE.LineBasicMaterial({ color: '#d8c598', transparent: true, opacity: 0.45 })
    );
    alleyGroup.add(curb);
  }

  // 2. Left & Right Traditional Indigo-Gold Wooden Tea-Houses & Theaters
  const facadeMats = [0, 1, 2, 3].map(
    (v) => new THREE.MeshBasicMaterial({ map: createAlleyFacadeTexture(v) })
  );
  const darkWallMat = new THREE.MeshBasicMaterial({ color: '#161c30' });
  const roofMat = new THREE.MeshBasicMaterial({ color: '#1d2642' });

  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const lenZ = 11.4;
      const depthX = 8.2;
      const hY = 10.6 + (i % 3) * 1.4;
      const cz = -4 - i * lenZ;
      const cx = side * (alleyWidth * 0.5 + depthX * 0.5);

      const boxGeo = new THREE.BoxGeometry(depthX, hY, lenZ - 0.25);
      const faceMat = facadeMats[(i + (side > 0 ? 1 : 0)) % facadeMats.length];
      const mats = [
        side < 0 ? faceMat : darkWallMat,
        side > 0 ? faceMat : darkWallMat,
        roofMat,
        darkWallMat,
        darkWallMat,
        darkWallMat,
      ];
      const bldg = new THREE.Mesh(boxGeo, mats);
      bldg.position.set(cx, hY * 0.5, cz);
      addEdges(bldg, 0.86, '#e5cf94');
      alleyGroup.add(bldg);

      // Protruding wooden eave canopy over sidewalk
      const eave = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.28, lenZ - 0.3), roofMat);
      eave.position.set(side * (alleyWidth * 0.5 - 0.85), 4.85, cz);
      eave.rotation.z = side * 0.2;
      addEdges(eave, 0.78, '#e5cf94');
      alleyGroup.add(eave);
    }
  }

  // 3. Dense Overhead Rows of Giant Orange-Halftone Chochin Lanterns (New Ref #2!)
  const lanternTex = createFestivalLanternTexture();
  const lanternMat = new THREE.MeshBasicMaterial({ map: lanternTex });
  const lanternGlowTex = createHalftoneGlowTexture('#ffe9bf', '#f28c4b', '#c83334', 128);
  const lanternHaloMat = new THREE.SpriteMaterial({
    map: lanternGlowTex,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const lanternGeo = new THREE.SphereGeometry(0.62, 14, 12);
  lanternGeo.scale(0.86, 1.24, 0.86);

  const wireMat = new THREE.LineBasicMaterial({ color: '#140e10' });
  const lanternPivots = [];
  const xs = [-4.4, -2.9, -1.45, 0, 1.45, 2.9, 4.4];

  for (let row = 0; row < 12; row++) {
    const rz = -4.5 - row * 7.3;

    // Sagging dark cross-wire
    const wirePts = [];
    for (let k = 0; k <= 16; k++) {
      const t = k / 16;
      const x = -5.8 + t * 11.6;
      const sag = 1.25 * (1 - Math.pow((t - 0.5) * 2, 2));
      wirePts.push(new THREE.Vector3(x, 8.25 - sag, rz));
    }
    alleyGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(wirePts), wireMat));

    for (let j = 0; j < xs.length; j++) {
      const lx = xs[j];
      const t = (lx + 5.8) / 11.6;
      const sag = 1.25 * (1 - Math.pow((t - 0.5) * 2, 2));

      const pivot = new THREE.Group();
      pivot.position.set(lx, 8.25 - sag, rz);

      const body = new THREE.Mesh(lanternGeo, lanternMat);
      body.position.y = -0.82;
      body.name = 'sakura_lantern';
      pivot.add(body);

      const halo = new THREE.Sprite(lanternHaloMat);
      halo.position.y = -0.82;
      halo.scale.set(2.8, 2.8, 1);
      pivot.add(halo);

      alleyGroup.add(pivot);
      lanternPivots.push({ pivot, phase: row * 0.9 + j * 0.6 });
    }
  }

  // Side eave lantern rows at lower level (Y = 4.3)
  for (const side of [-1, 1]) {
    for (let k = 0; k < 20; k++) {
      const lz = -3.0 - k * 4.4;
      const pivot = new THREE.Group();
      pivot.position.set(side * 4.95, 4.65, lz);
      const smallBody = new THREE.Mesh(lanternGeo, lanternMat);
      smallBody.scale.setScalar(0.68);
      smallBody.position.y = -0.55;
      pivot.add(smallBody);
      alleyGroup.add(pivot);
      lanternPivots.push({ pivot, phase: k * 0.7 + side });
    }
  }

  // 4. Vertical Crimson Festival Nobori Banners along both walls (New Ref #2!)
  const bannerLabels = ['浅草', '演芸', '人形焼', '千本桜', '花宴', '曲芸'];
  const bannerMats = bannerLabels.map(
    (txt) => new THREE.MeshBasicMaterial({ map: createNoboriBannerTexture(txt), side: THREE.DoubleSide })
  );
  const bannerGeo = new THREE.PlaneGeometry(1.15, 4.8);

  for (const side of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const bMesh = new THREE.Mesh(bannerGeo, bannerMats[(i + (side > 0 ? 2 : 0)) % bannerMats.length]);
      bMesh.position.set(side * 4.45, 5.2, -5.5 - i * 6.2);
      bMesh.rotation.y = side * Math.PI * 0.08;
      alleyGroup.add(bMesh);
    }
  }

  // 5. Bustling Festival Crowd in the Alley (carrying lanterns, New Ref #2!)
  const poseTextures = createPedestrianTextures();
  const poseMats = poseTextures.map(
    (tex) => new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.45, side: THREE.DoubleSide })
  );
  const pedGeo = new THREE.PlaneGeometry(1.85, 2.15);
  const crowd = [];

  for (let i = 0; i < 72; i++) {
    const poseIdx = i % poseMats.length;
    const ped = new THREE.Mesh(pedGeo, poseMats[poseIdx]);
    const px = -4.5 + ((i * 37) % 100) * 0.09;
    const pz = -2.5 - (i / 72) * 86;
    const dir = i % 2 === 0 ? 1 : -1;
    const sc = 0.86 + (i % 3) * 0.08;

    ped.position.set(px, 2.15 * sc * 0.48, pz);
    ped.scale.set(sc * dir, sc, 1);
    ped.rotation.y = (i % 5 === 0 ? 0.28 : -0.18);
    alleyGroup.add(ped);

    crowd.push({
      mesh: ped,
      baseY: ped.position.y,
      speed: (0.65 + (i % 4) * 0.25) * dir,
      phase: i * 1.17,
    });
  }

  scene.add(alleyGroup);

  return {
    group: alleyGroup,
    update(time, dt, outlineStrength) {
      for (const mat of outlineMaterials) {
        mat.opacity = 0.86 * outlineStrength;
      }
      for (const lp of lanternPivots) {
        lp.pivot.rotation.z = Math.sin(time * 1.6 + lp.phase) * 0.055;
      }
      for (const c of crowd) {
        c.mesh.position.z += c.speed * dt;
        if (c.mesh.position.z > -1.5) c.mesh.position.z = -90;
        if (c.mesh.position.z < -90) c.mesh.position.z = -1.5;
        c.mesh.position.y = c.baseY + Math.abs(Math.sin(time * 4.8 + c.phase)) * 0.045;
      }
    },
  };
}
