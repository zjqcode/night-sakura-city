import * as THREE from 'three';

/**
 * 3,500-petal 3D Sakura Snowstorm (花吹雪) + Interactive Wind Vortex & Moon Halo Scatter.
 */
export function buildSakuraParticles(scene) {
  const maxPetals = 3500;

  // Curved 5-vertex tapered petal geometry
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(-0.08, 0.08, -0.09, 0.22, -0.02, 0.27);
  shape.lineTo(0, 0.22);
  shape.lineTo(0.02, 0.27);
  shape.bezierCurveTo(0.09, 0.22, 0.08, 0.08, 0, 0);
  const geo = new THREE.ShapeGeometry(shape, 4);

  const mat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.94,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, maxPetals);
  mesh.frustumCulled = false;

  const palette = [
    new THREE.Color('#fff2f6'),
    new THREE.Color('#f7c3d6'),
    new THREE.Color('#f3a8c3'),
    new THREE.Color('#ffe8ef'),
  ];

  // State arrays for zero-GC updates
  const px = new Float32Array(maxPetals);
  const py = new Float32Array(maxPetals);
  const pz = new Float32Array(maxPetals);
  const vx = new Float32Array(maxPetals);
  const vy = new Float32Array(maxPetals);
  const vz = new Float32Array(maxPetals);
  const rx = new Float32Array(maxPetals);
  const ry = new Float32Array(maxPetals);
  const rz = new Float32Array(maxPetals);
  const pScale = new Float32Array(maxPetals);
  const role = new Uint8Array(maxPetals); // 0: boulevard, 1: moon scatter (Ref 1), 2: tram roof trail

  for (let i = 0; i < maxPetals; i++) {
    if (i < 350) {
      // High-altitude blossoms drifting across the giant moon face
      role[i] = 1;
      px[i] = (Math.random() - 0.35) * 90;
      py[i] = 66 + Math.random() * 68;
      pz[i] = -390 - Math.random() * 55;
      pScale[i] = 3.2 + Math.random() * 3.4;
      vx[i] = 0.8 + Math.random() * 1.4;
      vy[i] = -0.35 - Math.random() * 0.55;
      vz[i] = (Math.random() - 0.5) * 0.4;
    } else if (i < 650) {
      // Tram roof blossom swirl
      role[i] = 2;
      px[i] = (Math.random() - 0.5) * 5.0;
      py[i] = 4.5 + Math.random() * 4.5;
      pz[i] = 1.5 + (Math.random() - 0.5) * 14.0;
      pScale[i] = 0.7 + Math.random() * 0.7;
      vx[i] = (Math.random() - 0.5) * 1.2;
      vy[i] = -0.6 - Math.random() * 0.8;
      vz[i] = -0.8 - Math.random() * 1.4;
    } else {
      // Expanded boulevard, Lantern Alley, Lake, and Plaza sakura snowfall
      role[i] = 0;
      px[i] = (Math.random() - 0.5) * 140;
      py[i] = 0.3 + Math.random() * 32;
      pz[i] = -245 + Math.random() * 325;
      pScale[i] = 0.65 + Math.random() * 0.95;
      vx[i] = (Math.random() - 0.5) * 1.1;
      vy[i] = -0.75 - Math.random() * 1.05;
      vz[i] = (Math.random() - 0.5) * 0.9;
    }

    rx[i] = Math.random() * Math.PI * 2;
    ry[i] = Math.random() * Math.PI * 2;
    rz[i] = Math.random() * Math.PI * 2;
    mesh.setColorAt(i, palette[i % palette.length]);
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  scene.add(mesh);

  const gustPos = new THREE.Vector3(0, -100, 0);
  let gustStrength = 0;
  const dummy = new THREE.Object3D();

  function triggerGust(worldPos, strength = 1.0) {
    gustPos.copy(worldPos);
    gustStrength = Math.max(gustStrength, strength);

    // Sweep nearby boulevard petals into an upward spiral
    for (let i = 350; i < maxPetals; i++) {
      const dx = px[i] - gustPos.x;
      const dy = py[i] - gustPos.y;
      const dz = pz[i] - gustPos.z;
      const distSq = dx * dx + dy * dy + dz * dz;
      if (distSq < 900) {
        const dist = Math.sqrt(distSq) + 0.5;
        const force = (1.0 - dist / 30.0) * 10.5 * strength;
        // Swirl tangentially + lift up
        vx[i] += (-dz / dist) * force + (Math.random() - 0.5) * 2.2;
        vz[i] += (dx / dist) * force + (Math.random() - 0.5) * 2.2;
        vy[i] += (2.5 + Math.random() * 3.5) * (1.0 - dist / 34.0) * strength;
      }
    }
  }

  return {
    mesh,
    getGustPos: () => gustPos,
    getGustStrength: () => gustStrength,
    triggerGust,
    update(time, dt, tramZ, densityScale = 1.0) {
      if (gustStrength > 0) {
        gustStrength = Math.max(0, gustStrength - dt * 0.72);
      }

      const activeCount = Math.max(350, Math.floor(maxPetals * THREE.MathUtils.clamp(densityScale, 0.15, 1.0)));
      mesh.count = activeCount;

      const windX = Math.sin(time * 0.45) * 0.9 + Math.cos(time * 0.92) * 0.45;
      const windZ = Math.cos(time * 0.38) * 0.5;

      for (let i = 0; i < activeCount; i++) {
        // Gentle air drag back toward calm fall velocity
        vx[i] += (windX * 0.55 - vx[i]) * dt * 0.75;
        vz[i] += (windZ * 0.45 - vz[i]) * dt * 0.75;
        const targetVy = role[i] === 1 ? -0.45 : -1.05;
        vy[i] += (targetVy - vy[i]) * dt * 0.6;

        px[i] += vx[i] * dt + Math.sin(time * 2.1 + i) * 0.015;
        py[i] += vy[i] * dt;
        pz[i] += vz[i] * dt;

        rx[i] += dt * (1.6 + (i % 5) * 0.25);
        ry[i] += dt * (1.2 + (i % 7) * 0.18);
        rz[i] += dt * 0.9;

        if (role[i] === 1) {
          if (py[i] < 54 || px[i] > 75) {
            px[i] = -40 + Math.random() * 75;
            py[i] = 128 + Math.random() * 18;
            pz[i] = -390 - Math.random() * 55;
            vy[i] = -0.35 - Math.random() * 0.45;
          }
        } else if (role[i] === 2) {
          if (py[i] < 0.2 || Math.abs(pz[i] - tramZ) > 14) {
            px[i] = (Math.random() - 0.5) * 3.4;
            py[i] = 5.4 + Math.random() * 1.1;
            pz[i] = tramZ + (Math.random() - 0.5) * 8.6;
            vx[i] = (Math.random() - 0.5) * 1.8;
            vy[i] = 0.4 + Math.random() * 1.2;
            vz[i] = -1.2 - Math.random() * 1.5;
          }
        } else {
          if (py[i] < 0.15) {
            px[i] = (Math.random() - 0.5) * 140;
            py[i] = 20 + Math.random() * 14;
            pz[i] = -245 + Math.random() * 325;
          }
        }

        dummy.position.set(px[i], py[i], pz[i]);
        dummy.rotation.set(rx[i], ry[i], rz[i]);
        dummy.scale.setScalar(pScale[i]);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }

      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
