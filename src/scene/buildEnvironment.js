import * as THREE from 'three';
import { STREET } from '../config/palette.js';
import { createSkyDomeMaterial, createMoonHaloMaterial } from '../shaders/skyAndMoonShaders.js';

export function buildEnvironment(scene) {
  // Subtle ambient + directional moonlight + warm street glow
  const hemi = new THREE.HemisphereLight('#5c527a', '#241819', 0.85);
  scene.add(hemi);

  const moonLight = new THREE.DirectionalLight('#f2e6cf', 0.8);
  moonLight.position.set(18, 95, -140);
  scene.add(moonLight);

  // 1. Sky Dome (expanded for 960x960 mega-town)
  const skyGeo = new THREE.SphereGeometry(860, 48, 32);
  const skyMat = createSkyDomeMaterial();
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.frustumCulled = false;
  scene.add(skyMesh);

  // 2. Giant Moon & Radial Halftone Sakura Ring Halo
  const moonGeo = new THREE.PlaneGeometry(215, 215);
  const moonMat = createMoonHaloMaterial();
  const moonMesh = new THREE.Mesh(moonGeo, moonMat);
  moonMesh.position.set(STREET.MOON_POS[0], STREET.MOON_POS[1], STREET.MOON_POS[2]);
  moonMesh.name = 'moon_halo';
  scene.add(moonMesh);

  // 3. Stylized Dark Maroon Ukiyo-e Clouds (Ref 1 tribute)
  const cloudGroup = new THREE.Group();
  const cloudMat = new THREE.MeshBasicMaterial({
    color: '#38222a',
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });

  const cloudSpecs = [
    { x: -230, y: 158, z: -435, w: 175, h: 12.5, speed: 0.45 },
    { x: -185, y: 146, z: -432, w: 115, h: 8.5, speed: 0.35 },
    { x: 205, y: 142, z: -430, w: 185, h: 13.0, speed: -0.4 },
    { x: 255, y: 128, z: -428, w: 130, h: 9.0, speed: -0.28 },
  ];

  const clouds = [];
  for (const spec of cloudSpecs) {
    const shape = new THREE.Shape();
    const hw = spec.w * 0.5;
    const hh = spec.h * 0.5;
    shape.absarc(-hw + hh, 0, hh, Math.PI * 0.5, Math.PI * 1.5, false);
    shape.lineTo(hw - hh, -hh);
    shape.absarc(hw - hh, 0, hh, -Math.PI * 0.5, Math.PI * 0.5, false);
    shape.closePath();

    const geo = new THREE.ShapeGeometry(shape);
    const mesh = new THREE.Mesh(geo, cloudMat);
    mesh.position.set(spec.x, spec.y, spec.z);
    cloudGroup.add(mesh);
    clouds.push({ mesh, baseX: spec.x, speed: spec.speed });
  }
  scene.add(cloudGroup);

  // 4. Distant Horizon Ridge Silhouette (frames the expanded city skyline)
  const ridgeShape = new THREE.Shape();
  ridgeShape.moveTo(-760, -40);
  ridgeShape.lineTo(-760, 16);
  for (let x = -740; x <= 740; x += 40) {
    const y = 15 + Math.sin(x * 0.011) * 4.2 + Math.cos(x * 0.025) * 2.1;
    ridgeShape.lineTo(x, y);
  }
  ridgeShape.lineTo(760, 16);
  ridgeShape.lineTo(760, -40);
  ridgeShape.closePath();

  const ridgeGeo = new THREE.ShapeGeometry(ridgeShape);
  const ridgeMat = new THREE.MeshBasicMaterial({ color: '#141724' });
  const ridgeMesh = new THREE.Mesh(ridgeGeo, ridgeMat);
  ridgeMesh.position.set(0, 0, -448);
  scene.add(ridgeMesh);

  // Crisp ivory horizon edge line
  const linePts = [];
  for (let x = -740; x <= 740; x += 20) {
    const y = 15 + Math.sin(x * 0.011) * 4.2 + Math.cos(x * 0.025) * 2.1;
    linePts.push(new THREE.Vector3(x, y + 0.15, -447.5));
  }
  const ridgeLineGeo = new THREE.BufferGeometry().setFromPoints(linePts);
  const ridgeLineMat = new THREE.LineBasicMaterial({
    color: '#8f9bb8',
    transparent: true,
    opacity: 0.45,
  });
  scene.add(new THREE.Line(ridgeLineGeo, ridgeLineMat));

  let pulseTimer = 0;

  return {
    skyMat,
    moonMat,
    moonMesh,
    triggerMoonPulse() {
      pulseTimer = 1.0;
    },
    update(time, dt, aerialBlend, halftoneStrength) {
      skyMat.uniforms.uTime.value = time;
      skyMat.uniforms.uAerialBlend.value = aerialBlend;
      skyMat.uniforms.uHalftoneStrength.value = halftoneStrength;

      moonMat.uniforms.uTime.value = time;
      moonMat.uniforms.uAerialBlend.value = aerialBlend;
      moonMat.uniforms.uHalftoneStrength.value = halftoneStrength;

      if (pulseTimer > 0) {
        pulseTimer = Math.max(0, pulseTimer - dt * 0.85);
        moonMat.uniforms.uPulse.value = 1.0 - pulseTimer;
      } else {
        moonMat.uniforms.uPulse.value = 0.0;
      }

      for (const c of clouds) {
        c.mesh.position.x = c.baseX + Math.sin(time * 0.08 * Math.sign(c.speed) + c.baseX) * 14.0;
      }
    },
  };
}
