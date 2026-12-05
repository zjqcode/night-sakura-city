import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import './style.css';
import { CAMERA_PRESETS } from './config/palette.js';
import { PrintPostProcessor } from './shaders/printPostProcess.js';
import { buildEnvironment } from './scene/buildEnvironment.js';
import { buildStreet } from './scene/buildStreet.js';
import { buildBuildings } from './scene/buildBuildings.js';
import { buildCityscape } from './scene/buildCityscape.js';
import { buildTram } from './scene/buildTram.js';
import { buildTreesAndLamps } from './scene/buildTreesAndLamps.js';
import { buildPedestrians } from './scene/buildPedestrians.js';
import { buildSakuraParticles } from './scene/buildSakuraParticles.js';
import { buildTowerAndPlaza } from './scene/buildTowerAndPlaza.js';
import { buildLakeAndBridge } from './scene/buildLakeAndBridge.js';
import { buildLanternAlley } from './scene/buildLanternAlley.js';
import { buildFireworks } from './scene/buildFireworks.js';
import { NightAudio } from './audio/nightAudio.js';

const container = document.getElementById('app');

// 1. Renderer & Scene
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#130f11');

const camera = new THREE.PerspectiveCamera(
  CAMERA_PRESETS.tram.fov,
  window.innerWidth / window.innerHeight,
  0.2,
  1450
);
camera.position.set(...CAMERA_PRESETS.tram.pos);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(...CAMERA_PRESETS.tram.target);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.maxPolarAngle = Math.PI * 0.495;
controls.minDistance = 5.5;
controls.maxDistance = 420;
controls.update();

// 2. Post-Processor, Audio & World Builders
const audio = new NightAudio();
const postProcessor = new PrintPostProcessor(renderer, window.innerWidth, window.innerHeight);
const envSystem = buildEnvironment(scene);
const streetSystem = buildStreet(scene);
const buildingsSystem = buildBuildings(scene);
const cityscapeSystem = buildCityscape(scene);
const tramSystem = buildTram(scene);
const floraSystem = buildTreesAndLamps(scene);
const pedestriansSystem = buildPedestrians(scene);
const sakuraSystem = buildSakuraParticles(scene);
const towerSystem = buildTowerAndPlaza(scene);
const lakeBridgeSystem = buildLakeAndBridge(scene);
const lanternAlleySystem = buildLanternAlley(scene);
const fireworksSystem = buildFireworks(scene, audio);

// 3. Interactive State & Style Parameters
const state = {
  activeView: 'tram',
  halftoneStrength: 0.85,
  outlineStrength: 0.9,
  paperGrain: 0.45,
  petalDensity: 1.0,
  tramSpeed: 1.0,
  tramPaused: false,
  skyMode: 'auto', // 'auto' | 'plum' | 'indigo'
  aerialBlend: 0.0,
  zenMode: false,
  audioOn: false,
  autoFireworks: true,
};

// Camera transition animation state
let transition = null;
function flyToPreset(key) {
  const preset = CAMERA_PRESETS[key];
  if (!preset) return;
  state.activeView = key;

  document.querySelectorAll('.view-pill').forEach((el) => {
    el.classList.toggle('active', el.dataset.view === key);
  });

  if (key === 'chase') {
    const tz = tramSystem.getZ();
    transition = {
      startPos: camera.position.clone(),
      startTarget: controls.target.clone(),
      endPos: new THREE.Vector3(3.8, 3.2, tz + 15.5),
      endTarget: new THREE.Vector3(0, 3.6, tz - 4.0),
      startFov: camera.fov,
      endFov: preset.fov,
      progress: 0,
      duration: 1.15,
    };
  } else {
    transition = {
      startPos: camera.position.clone(),
      startTarget: controls.target.clone(),
      endPos: new THREE.Vector3(...preset.pos),
      endTarget: new THREE.Vector3(...preset.target),
      startFov: camera.fov,
      endFov: preset.fov,
      progress: 0,
      duration: 1.35,
    };
  }

  // Launch celebratory salvo when flying into Tall Tower Fireworks view
  if (key === 'tower') {
    fireworksSystem.launchSalvo();
  }
}

controls.addEventListener('start', () => {
  transition = null;
  if (state.activeView === 'chase') {
    state.activeView = 'free';
    document.querySelectorAll('.view-pill').forEach((el) => el.classList.remove('active'));
  }
});

// 4. Click Raycasting Interactions
const raycaster = new THREE.Raycaster();
const pointerDownPos = new THREE.Vector2();
const pointerNDC = new THREE.Vector2();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -2.5);

renderer.domElement.addEventListener('pointerdown', (e) => {
  pointerDownPos.set(e.clientX, e.clientY);
});

renderer.domElement.addEventListener('pointerup', (e) => {
  if (e.button !== 0) return;
  const moveDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (moveDist > 6) return;

  pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);

  const hits = raycaster.intersectObjects(
    [tramSystem.group, envSystem.moonMesh, floraSystem.group, lanternAlleySystem.group, towerSystem.towerGroup],
    true
  );

  for (const hit of hits) {
    if (hit.object.name === 'asakusa_tram') {
      tramSystem.triggerBellReaction();
      audio.ringTramBell();
      sakuraSystem.triggerGust(new THREE.Vector3(0, 5.5, tramSystem.getZ()), 1.3);
      return;
    }
    if (hit.object.name === 'ryounkaku_tower') {
      fireworksSystem.launchSalvo();
      audio.playChime(0.88);
      return;
    }
    if (hit.object.name === 'moon_halo') {
      envSystem.triggerMoonPulse();
      audio.playChime(1.15);
      fireworksSystem.launch(hit.point.x * 0.25, 86, -240);
      return;
    }
    if (hit.object.name === 'sakura_lantern') {
      if (hit.object.userData.lanternIndex !== undefined) {
        floraSystem.swingLantern(hit.object.userData.lanternIndex);
      }
      audio.playChime(0.95);
      sakuraSystem.triggerGust(hit.point, 0.75);
      return;
    }
  }

  // Click open sky (ray pointing above horizon) -> launch a firework toward that sky column
  if (raycaster.ray.direction.y > 0.12) {
    const fx = THREE.MathUtils.clamp(camera.position.x + raycaster.ray.direction.x * 180, -140, 140);
    const fz = THREE.MathUtils.clamp(camera.position.z + raycaster.ray.direction.z * 180, -290, -140);
    fireworksSystem.launch(fx, 68 + Math.random() * 34, fz);
    return;
  }

  // Otherwise summon interactive 3D Sakura Wind Vortex
  const gustPoint = new THREE.Vector3();
  if (raycaster.ray.intersectPlane(groundPlane, gustPoint)) {
    gustPoint.x = THREE.MathUtils.clamp(gustPoint.x, -80, 80);
    gustPoint.z = THREE.MathUtils.clamp(gustPoint.z, -210, 75);
    sakuraSystem.triggerGust(gustPoint, 1.25);
  } else {
    sakuraSystem.triggerGust(new THREE.Vector3(0, 4, tramSystem.getZ() + 4), 1.15);
  }
});

// 5. UI & Keyboard Bindings
document.querySelectorAll('.view-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    flyToPreset(btn.dataset.view);
  });
});

document.getElementById('btn-gust').addEventListener('click', () => {
  const targetZ = state.activeView === 'panorama' || state.activeView === 'topdown' ? -150 : tramSystem.getZ() + 4;
  sakuraSystem.triggerGust(new THREE.Vector3(0, 4.5, targetZ), 1.45);
});

document.getElementById('btn-firework').addEventListener('click', () => {
  fireworksSystem.launchSalvo();
});

document.getElementById('btn-bell').addEventListener('click', () => {
  tramSystem.triggerBellReaction();
  audio.ringTramBell();
  sakuraSystem.triggerGust(new THREE.Vector3(0, 5.8, tramSystem.getZ()), 1.0);
});

const btnAudio = document.getElementById('btn-audio');
function toggleAudio(forceOn = null) {
  state.audioOn = forceOn !== null ? forceOn : !state.audioOn;
  audio.setAmbientEnabled(state.audioOn);
  btnAudio.classList.toggle('active', state.audioOn);
  btnAudio.classList.toggle('ink-btn--music-pulse', !state.audioOn);
  btnAudio.textContent = state.audioOn ? '♪ 夜樱乐曲 · 奏' : '♪ 夜樱乐曲 · 静';
}
btnAudio.addEventListener('click', () => toggleAudio());

const drawer = document.getElementById('style-drawer');
const btnDrawer = document.getElementById('btn-drawer');
btnDrawer.addEventListener('click', () => {
  const isHidden = drawer.classList.toggle('hidden');
  btnDrawer.classList.toggle('active', !isHidden);
});
document.getElementById('btn-drawer-close').addEventListener('click', () => {
  drawer.classList.add('hidden');
  btnDrawer.classList.remove('active');
});

function setZenMode(enabled) {
  state.zenMode = enabled;
  document.body.classList.toggle('zen-mode', enabled);
  document.getElementById('btn-zen-exit').classList.toggle('hidden', !enabled);
}
document.getElementById('btn-zen').addEventListener('click', () => setZenMode(true));
document.getElementById('btn-zen-exit').addEventListener('click', () => setZenMode(false));

const bindSlider = (id, valId, suffix, onChange) => {
  const input = document.getElementById(id);
  const out = document.getElementById(valId);
  input.addEventListener('input', () => {
    const v = parseFloat(input.value);
    out.textContent = suffix ? `${v.toFixed(1)}${suffix}` : v.toFixed(2);
    onChange(v);
  });
};

bindSlider('ctrl-halftone', 'val-halftone', '', (v) => (state.halftoneStrength = v));
bindSlider('ctrl-outline', 'val-outline', '', (v) => (state.outlineStrength = v));
bindSlider('ctrl-grain', 'val-grain', '', (v) => (state.paperGrain = v));
bindSlider('ctrl-petals', 'val-petals', '', (v) => (state.petalDensity = v));
bindSlider('ctrl-tram-speed', 'val-tram-speed', 'x', (v) => (state.tramSpeed = v));
bindSlider('ctrl-bgm-vol', 'val-bgm-vol', '', (v) => audio.setVolume(v));

document.querySelectorAll('#ctrl-sky-mode .seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.skyMode = btn.dataset.mode;
    document.querySelectorAll('#ctrl-sky-mode .seg-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
  });
});

document.getElementById('ctrl-auto-fireworks').addEventListener('change', (e) => {
  state.autoFireworks = e.target.checked;
});

document.getElementById('ctrl-poster').addEventListener('change', (e) => {
  document.getElementById('poster-overlay').classList.toggle('visible', e.target.checked);
});

document.getElementById('btn-chase-view').addEventListener('click', () => {
  flyToPreset('chase');
});

// Keyboard shortcuts
const keysDown = new Set();
window.addEventListener('keydown', (e) => {
  keysDown.add(e.code);
  if (e.key === '1') flyToPreset('tram');
  if (e.key === '2') flyToPreset('lanternAlley');
  if (e.key === '3') flyToPreset('bridge');
  if (e.key === '4') flyToPreset('tower');
  if (e.key === '5') flyToPreset('panorama');
  if (e.key === '6') flyToPreset('topdown');
  if (e.key === '7') flyToPreset('chase');
  if (e.code === 'Space') {
    e.preventDefault();
    sakuraSystem.triggerGust(new THREE.Vector3(0, 4.5, tramSystem.getZ() + 4), 1.45);
  }
  if (e.key === 'f' || e.key === 'F') fireworksSystem.launchSalvo();
  if (e.key === 't' || e.key === 'T') state.tramPaused = !state.tramPaused;
  if (e.key === 'b' || e.key === 'B') {
    tramSystem.triggerBellReaction();
    audio.ringTramBell();
  }
  if (e.key === 'h' || e.key === 'H') setZenMode(!state.zenMode);
});
window.addEventListener('keyup', (e) => keysDown.delete(e.code));

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  postProcessor.setSize(w, h);
});

// 6. Animation Loop
const clock = new THREE.Clock();
const forwardVec = new THREE.Vector3();
const rightVec = new THREE.Vector3();
let prevTramZ = tramSystem.getZ();

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  tramSystem.update(
    elapsed,
    dt,
    state.tramSpeed,
    state.tramPaused,
    state.outlineStrength,
    state.halftoneStrength
  );
  const currentTramZ = tramSystem.getZ();
  const tramDeltaZ = currentTramZ - prevTramZ;
  prevTramZ = currentTramZ;

  if (transition) {
    transition.progress = Math.min(1, transition.progress + dt / transition.duration);
    const t = transition.progress;
    const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    camera.position.lerpVectors(transition.startPos, transition.endPos, ease);
    controls.target.lerpVectors(transition.startTarget, transition.endTarget, ease);
    camera.fov = THREE.MathUtils.lerp(transition.startFov, transition.endFov, ease);
    camera.updateProjectionMatrix();

    if (transition.progress >= 1) {
      transition = null;
    }
  } else if (state.activeView === 'chase') {
    if (Math.abs(tramDeltaZ) < 20) {
      camera.position.z += tramDeltaZ;
      controls.target.z += tramDeltaZ;
    } else {
      camera.position.set(3.8, 3.2, currentTramZ + 15.5);
      controls.target.set(0, 3.6, currentTramZ - 4.0);
    }
  }

  const moveSpeed = 22 * dt;
  if (keysDown.has('KeyW') || keysDown.has('ArrowUp')) {
    camera.getWorldDirection(forwardVec);
    forwardVec.y = 0;
    forwardVec.normalize();
    camera.position.addScaledVector(forwardVec, moveSpeed);
    controls.target.addScaledVector(forwardVec, moveSpeed);
  }
  if (keysDown.has('KeyS') || keysDown.has('ArrowDown')) {
    camera.getWorldDirection(forwardVec);
    forwardVec.y = 0;
    forwardVec.normalize();
    camera.position.addScaledVector(forwardVec, -moveSpeed);
    controls.target.addScaledVector(forwardVec, -moveSpeed);
  }
  if (keysDown.has('KeyA') || keysDown.has('ArrowLeft')) {
    camera.getWorldDirection(forwardVec);
    rightVec.crossVectors(forwardVec, camera.up).normalize();
    camera.position.addScaledVector(rightVec, -moveSpeed);
    controls.target.addScaledVector(rightVec, -moveSpeed);
  }
  if (keysDown.has('KeyD') || keysDown.has('ArrowRight')) {
    camera.getWorldDirection(forwardVec);
    rightVec.crossVectors(forwardVec, camera.up).normalize();
    camera.position.addScaledVector(rightVec, moveSpeed);
    controls.target.addScaledVector(rightVec, moveSpeed);
  }

  controls.update();

  // Compute sky mood blend (Plum night on tram/bridge, Prussian Indigo in lanternAlley/tower/aerial)
  let targetAerial;
  if (state.skyMode === 'indigo') {
    targetAerial = 1.0;
  } else if (state.skyMode === 'plum') {
    targetAerial = 0.0;
  } else if (state.activeView === 'lanternAlley' || state.activeView === 'tower') {
    targetAerial = 0.92;
  } else if (state.activeView === 'bridge') {
    targetAerial = 0.08;
  } else {
    targetAerial = THREE.MathUtils.smoothstep(camera.position.y, 14, 54);
  }
  state.aerialBlend = THREE.MathUtils.lerp(state.aerialBlend, targetAerial, Math.min(1, dt * 3.5));

  // Update all world systems
  envSystem.update(elapsed, dt, state.aerialBlend, state.halftoneStrength);
  streetSystem.update(elapsed, currentTramZ, state.halftoneStrength);
  buildingsSystem.update(state.outlineStrength);
  cityscapeSystem.update(elapsed, state.outlineStrength, state.halftoneStrength);
  floraSystem.update(
    elapsed,
    dt,
    state.halftoneStrength,
    state.outlineStrength,
    sakuraSystem.getGustPos(),
    sakuraSystem.getGustStrength()
  );
  pedestriansSystem.update(elapsed, dt);
  sakuraSystem.update(elapsed, dt, currentTramZ, state.petalDensity);
  towerSystem.update(elapsed, state.outlineStrength, state.halftoneStrength);
  lakeBridgeSystem.update(elapsed, state.aerialBlend, state.outlineStrength, state.halftoneStrength);
  lanternAlleySystem.update(elapsed, dt, state.outlineStrength);
  fireworksSystem.update(elapsed, dt, state.autoFireworks);

  postProcessor.compositeMat.uniforms.uHalftoneStrength.value = state.halftoneStrength;
  postProcessor.compositeMat.uniforms.uPaperGrain.value = state.paperGrain;
  postProcessor.render(scene, camera, elapsed);
}

animate();
