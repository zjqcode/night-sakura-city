import * as THREE from 'three';
import { createPedestrianTextures } from '../textures/pedestrianTextures.js';

/**
 * Animated Taisho-era gold-rimmed pedestrian cutouts strolling along both sidewalks (Ref 2 & Ref 3).
 * Uses alphaTest: 0.45 and crisp silhouettes oriented neatly toward the street/viewer.
 */
export function buildPedestrians(scene) {
  const group = new THREE.Group();
  const poseTextures = createPedestrianTextures();
  const materials = poseTextures.map(
    (tex) =>
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: false,
        alphaTest: 0.45,
        side: THREE.DoubleSide,
      })
  );

  const cardGeo = new THREE.PlaneGeometry(2.0, 2.25);
  const walkers = [];
  const totalCount = 54;

  for (let i = 0; i < totalCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const poseIdx = i % materials.length;
    const mesh = new THREE.Mesh(cardGeo, materials[poseIdx]);

    const laneX = side * (12.6 + ((i * 17) % 10) * 0.42);
    const zPos = -58 + (i / totalCount) * 134;
    const scale = poseIdx === 4 || poseIdx === 5 ? 1.12 : 0.94 + (i % 3) * 0.06;
    const isCluster = i % 5 === 0;
    const dir = i % 3 === 0 ? -1 : 1;
    const speed = isCluster ? 0 : (1.1 + (i % 4) * 0.35) * dir;

    mesh.position.set(laneX, 0.22 + (2.25 * scale) * 0.48, zPos);
    mesh.scale.set(scale * (dir < 0 ? -1 : 1), scale, 1);

    // Angle slightly inward toward the street axis so silhouettes read cleanly in BOTH View 1 & View 2!
    mesh.rotation.y = side > 0 ? -Math.PI * 0.34 : Math.PI * 0.34;

    group.add(mesh);
    walkers.push({
      mesh,
      baseY: mesh.position.y,
      speed,
      phase: i * 1.37,
    });
  }

  scene.add(group);

  return {
    group,
    update(time, dt) {
      for (const w of walkers) {
        if (w.speed !== 0) {
          w.mesh.position.z += w.speed * dt;
          if (w.mesh.position.z > 76) w.mesh.position.z = -59;
          if (w.mesh.position.z < -59) w.mesh.position.z = 76;
          // Gentle geta-sandal walking bob & tilt
          w.mesh.position.y = w.baseY + Math.abs(Math.sin(time * 5.2 + w.phase)) * 0.055;
          w.mesh.rotation.z = Math.sin(time * 2.6 + w.phase) * 0.025;
        } else {
          w.mesh.position.y = w.baseY + Math.sin(time * 1.8 + w.phase) * 0.012;
        }
      }
    },
  };
}
