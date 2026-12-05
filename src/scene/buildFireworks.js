import * as THREE from 'three';

/**
 * Ukiyo-e Halftone Fireworks System (New Ref #5):
 * Launches rising beaded golden trails that burst into crisp circular woodblock rings,
 * double peonies, and drooping sakura-petal spark showers over the city & Tall Tower.
 */
export function buildFireworks(scene, audio) {
  const MAX_POINTS = 3600;
  const positions = new Float32Array(MAX_POINTS * 3);
  const colors = new Float32Array(MAX_POINTS * 3);
  const sizes = new Float32Array(MAX_POINTS);
  const alphas = new Float32Array(MAX_POINTS);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aAlpha;
      varying vec3 vColor;
      varying float vAlpha;
      uniform float uPixelRatio;

      void main() {
        vColor = aColor;
        vAlpha = aAlpha;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * (340.0 / max(1.0, -mv.z));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        if (vAlpha <= 0.01) discard;
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        if (d > 0.5) discard;

        // Crisp halftone dot core + luminous golden aura (New Ref #5!)
        float core = 1.0 - smoothstep(0.18, 0.30, d);
        float halo = (1.0 - smoothstep(0.15, 0.5, d)) * 0.45;
        vec3 col = mix(vColor, vec3(1.0, 0.98, 0.90), core * 0.55);
        gl_FragColor = vec4(col, (core + halo) * vAlpha);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);

  // Active particle pool
  const particles = [];
  const rockets = [];

  const goldCol = new THREE.Color('#fff1bd');
  const warmCol = new THREE.Color('#f7c66c');
  const sakuraCol = new THREE.Color('#f7b5cd');
  const cyanCol = new THREE.Color('#d2e8ff');
  const vermilionCol = new THREE.Color('#f06359');

  function spawnParticle(x, y, z, vx, vy, vz, color, size, life, drag = 0.96, grav = 4.8) {
    if (particles.length >= MAX_POINTS) return;
    particles.push({ x, y, z, vx, vy, vz, color, size, life, maxLife: life, drag, grav });
  }

  function burstRocket(r) {
    if (audio) audio.playFireworkBurst();
    const pattern = r.pattern;

    if (pattern === 'chrysanthemum') {
      // Crisp expanding ring + spherical crown (New Ref #5!)
      const ringN = 64;
      const ringRadius = 24 + Math.random() * 10;
      const tiltX = (Math.random() - 0.5) * 0.35;
      const tiltZ = (Math.random() - 0.5) * 0.35;
      for (let i = 0; i < ringN; i++) {
        const a = (i / ringN) * Math.PI * 2;
        const vx = Math.cos(a) * ringRadius;
        const vy = Math.sin(a) * ringRadius * Math.cos(tiltX);
        const vz = Math.sin(a) * ringRadius * Math.sin(tiltZ);
        spawnParticle(r.x, r.y, r.z, vx, vy, vz, i % 3 === 0 ? goldCol : warmCol, 3.2, 2.4, 0.94, 3.2);
      }
      // Inner smaller bright pearl ring
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        spawnParticle(
          r.x,
          r.y,
          r.z,
          Math.cos(a) * ringRadius * 0.55,
          Math.sin(a) * ringRadius * 0.55,
          (Math.random() - 0.5) * 4,
          cyanCol,
          2.6,
          2.0,
          0.93,
          2.6
        );
      }
    } else if (pattern === 'sakura') {
      // 5-petal ukiyo-e sakura burst!
      const petalSparks = 140;
      for (let i = 0; i < petalSparks; i++) {
        const a = (i / petalSparks) * Math.PI * 2;
        const lobe = 0.62 + 0.38 * Math.cos(5 * a);
        const speed = (16 + Math.random() * 14) * lobe;
        spawnParticle(
          r.x,
          r.y,
          r.z,
          Math.cos(a) * speed,
          Math.sin(a) * speed,
          (Math.random() - 0.5) * 6,
          i % 4 === 0 ? goldCol : sakuraCol,
          3.3,
          2.6,
          0.93,
          2.4
        );
      }
    } else {
      // Peony willow sphere
      const count = 130;
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const sp = 16 + Math.random() * 16;
        const col = i % 5 === 0 ? vermilionCol : i % 2 === 0 ? goldCol : warmCol;
        spawnParticle(
          r.x,
          r.y,
          r.z,
          Math.sin(phi) * Math.cos(theta) * sp,
          Math.cos(phi) * sp,
          Math.sin(phi) * Math.sin(theta) * sp,
          col,
          3.1,
          2.5,
          0.94,
          4.1
        );
      }
    }
  }

  function launch(tx, ty, tz) {
    if (rockets.length >= 12) return;
    const x = tx ?? (Math.random() > 0.5 ? 1 : -1) * (24 + Math.random() * 68);
    const yTarget = ty ?? 50 + Math.random() * 32;
    const z = tz ?? -190 - Math.random() * 65;
    const patterns = ['chrysanthemum', 'sakura', 'peony'];
    const pattern = patterns[Math.floor(Math.random() * patterns.length)];

    rockets.push({
      x,
      y: 8,
      z,
      vy: 42 + (yTarget - 50) * 0.4,
      targetY: yTarget,
      pattern,
      trailTimer: 0,
    });
    if (audio) audio.playFireworkLaunch();
  }

  function launchSalvo() {
    // Immediate multi-ring ukiyo-e bursts framed cleanly inside the sky (Y = 54..78)
    burstRocket({ x: -34, y: 74, z: -212, pattern: 'chrysanthemum' });
    burstRocket({ x: 38, y: 68, z: -208, pattern: 'sakura' });
    launch(-42, 74, -210);
    setTimeout(() => launch(42, 76, -212), 220);
    setTimeout(() => launch(-18, 82, -220), 450);
    setTimeout(() => launch(22, 64, -200), 680);
  }

  let autoTimer = 1.2;

  return {
    launch,
    launchSalvo,
    update(time, dt, autoEnabled = true) {
      if (autoEnabled) {
        autoTimer -= dt;
        if (autoTimer <= 0) {
          launch();
          autoTimer = 2.4 + Math.random() * 2.2;
        }
      }

      // Update rising rockets + leave crisp beaded trail (New Ref #5!)
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.y += r.vy * dt;
        r.vy = Math.max(18, r.vy - dt * 11);
        r.trailTimer += dt;
        if (r.trailTimer > 0.025) {
          r.trailTimer = 0;
          spawnParticle(r.x, r.y, r.z, (Math.random() - 0.5) * 1.2, -2.5, (Math.random() - 0.5) * 1.2, goldCol, 1.55, 0.85, 0.96, 1.2);
        }
        if (r.y >= r.targetY) {
          burstRocket(r);
          rockets.splice(i, 1);
        }
      }

      // Update burst particles & write GPU buffers
      let count = 0;
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        const damp = Math.pow(p.drag, dt * 60);
        p.vx *= damp;
        p.vy = p.vy * damp - p.grav * dt;
        p.vz *= damp;

        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;

        const t = p.life / p.maxLife;
        positions[count * 3] = p.x;
        positions[count * 3 + 1] = p.y;
        positions[count * 3 + 2] = p.z;
        colors[count * 3] = p.color.r;
        colors[count * 3 + 1] = p.color.g;
        colors[count * 3 + 2] = p.color.b;
        sizes[count] = p.size * (0.55 + 0.45 * t);
        alphas[count] = Math.min(1.0, t * 1.6);
        count++;
      }

      geo.setDrawRange(0, count);
      geo.attributes.position.needsUpdate = true;
      geo.attributes.aColor.needsUpdate = true;
      geo.attributes.aSize.needsUpdate = true;
      geo.attributes.aAlpha.needsUpdate = true;
    },
  };
}
