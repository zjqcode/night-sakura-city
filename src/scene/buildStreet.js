import * as THREE from 'three';
import { STREET } from '../config/palette.js';
import { createRoadMaterial } from '../shaders/roadShader.js';

export function buildStreet(scene) {
  const streetGroup = new THREE.Group();
  const streetLength = 158;
  const centerZ = 14;

  // 1. Main Wet Boulevard Surface (terminates cleanly at Z = -65 Waterfront Esplanade)
  const roadGeo = new THREE.PlaneGeometry(STREET.ROAD_HALF_WIDTH * 2, streetLength, 1, 1);
  roadGeo.rotateX(-Math.PI / 2);
  const roadMat = createRoadMaterial();
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.position.set(0, 0, centerZ);
  roadMesh.name = 'boulevard_road';
  streetGroup.add(roadMesh);

  // Waterfront Stone Balustrade Esplanade overlooking Shinobazu Lake & Arch Bridge (Z = -65)
  const esplanadeMat = new THREE.MeshBasicMaterial({ color: '#1a1517' });
  const esplanadeDeck = new THREE.Mesh(new THREE.BoxGeometry(36, 0.35, 3.2), esplanadeMat);
  esplanadeDeck.position.set(0, 0.14, -64.5);
  esplanadeDeck.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(esplanadeDeck.geometry),
      new THREE.LineBasicMaterial({ color: '#dfd2b5', transparent: true, opacity: 0.65 })
    )
  );
  streetGroup.add(esplanadeDeck);

  // Low lakeside stone posts (leaving central view open)
  for (let bx = -16; bx <= 16; bx += 4) {
    if (Math.abs(bx) < 5) continue;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.95, 0.42), esplanadeMat);
    post.position.set(bx, 0.62, -65.7);
    post.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(post.geometry),
        new THREE.LineBasicMaterial({ color: '#dfd2b5', transparent: true, opacity: 0.6 })
      )
    );
    streetGroup.add(post);
  }

  // 2. Raised Stone Sidewalks & Curbs
  const sidewalkWidth = STREET.SIDEWALK_OUTER - STREET.ROAD_HALF_WIDTH + 2.0;
  const sidewalkGeo = new THREE.BoxGeometry(sidewalkWidth, 0.24, streetLength);
  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: '#1b1617',
    roughness: 0.82,
    metalness: 0.08,
  });
  const curbLineMat = new THREE.LineBasicMaterial({
    color: '#d8c9a8',
    transparent: true,
    opacity: 0.42,
  });

  for (const side of [-1, 1]) {
    const sw = new THREE.Mesh(sidewalkGeo, sidewalkMat);
    const sx = side * (STREET.ROAD_HALF_WIDTH + sidewalkWidth * 0.5);
    sw.position.set(sx, 0.1, centerZ);
    streetGroup.add(sw);

    // Subtle crisp cream curb line along road edge
    const edgePts = [
      new THREE.Vector3(side * STREET.ROAD_HALF_WIDTH, 0.23, centerZ - streetLength * 0.5),
      new THREE.Vector3(side * STREET.ROAD_HALF_WIDTH, 0.23, centerZ + streetLength * 0.5),
    ];
    const edgeGeo = new THREE.BufferGeometry().setFromPoints(edgePts);
    streetGroup.add(new THREE.Line(edgeGeo, curbLineMat));
  }

  // 3. Twin Gleaming 3D Steel Tram Rails + Sleepers
  const railGeo = new THREE.BoxGeometry(0.11, 0.09, streetLength);
  const railMat = new THREE.MeshBasicMaterial({ color: '#d7cab0' });
  const railDarkGeo = new THREE.BoxGeometry(0.22, 0.04, streetLength);
  const railDarkMat = new THREE.MeshBasicMaterial({ color: '#0f0b0c' });

  for (const side of [-1, 1]) {
    const rx = side * STREET.RAIL_GAUGE_HALF;
    const base = new THREE.Mesh(railDarkGeo, railDarkMat);
    base.position.set(rx, 0.02, centerZ);
    streetGroup.add(base);

    const topRail = new THREE.Mesh(railGeo, railMat);
    topRail.position.set(rx, 0.06, centerZ);
    streetGroup.add(topRail);
  }

  // Wooden rail sleepers (instanced along Z ∈ [-64, +92])
  const sleeperCount = 120;
  const sleeperGeo = new THREE.BoxGeometry(2.8, 0.03, 0.22);
  const sleeperMat = new THREE.MeshBasicMaterial({ color: '#221a1a' });
  const sleepers = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < sleeperCount; i++) {
    dummy.position.set(0, 0.016, -64 + i * 1.3);
    dummy.updateMatrix();
    sleepers.setMatrixAt(i, dummy.matrix);
  }
  sleepers.instanceMatrix.needsUpdate = true;
  streetGroup.add(sleepers);

  // 4. Instanced Fallen Pink Sakura Petals Resting Flat on Wet Street (Ref 3)
  const fallenCount = 420;
  const petalGeo = new THREE.CircleGeometry(0.14, 5);
  petalGeo.rotateX(-Math.PI / 2);
  const petalMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.88,
  });
  const fallenPetals = new THREE.InstancedMesh(petalGeo, petalMat, fallenCount);
  const palette = [
    new THREE.Color('#fff0f5'),
    new THREE.Color('#f4bad0'),
    new THREE.Color('#e899b8'),
  ];

  for (let i = 0; i < fallenCount; i++) {
    const rx = (Math.random() - 0.5) * 31.0;
    const rz = -62 + Math.random() * 145;
    const y = Math.abs(rx) > STREET.ROAD_HALF_WIDTH ? 0.235 : 0.025;
    dummy.position.set(rx, y, rz);
    dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
    const s = 0.65 + Math.random() * 1.15;
    dummy.scale.set(s, 1, s * 1.35);
    dummy.updateMatrix();
    fallenPetals.setMatrixAt(i, dummy.matrix);
    fallenPetals.setColorAt(i, palette[i % palette.length]);
  }
  fallenPetals.instanceMatrix.needsUpdate = true;
  if (fallenPetals.instanceColor) fallenPetals.instanceColor.needsUpdate = true;
  streetGroup.add(fallenPetals);

  scene.add(streetGroup);

  return {
    roadMat,
    update(time, tramZ, halftoneStrength) {
      roadMat.uniforms.uTime.value = time;
      roadMat.uniforms.uTramZ.value = tramZ;
      roadMat.uniforms.uHalftoneStrength.value = halftoneStrength;
    },
  };
}
