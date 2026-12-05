import * as THREE from 'three';

/**
 * PrintPostProcessor:
 * Renders the 3D scene into a crisp full-res target (with WebGL2 MSAA when available),
 * extracts bright emissive regions (windows, lamps, lanterns, headlight, moon), blurs them
 * in 2 separable Gaussian passes, and composites:
 *  - Crisp scene ink + woodblock outlines
 *  - 45°-rotated Halftone-Modulated Bloom around lights
 *  - Subtle Washi paper grain + vignette
 */
export class PrintPostProcessor {
  constructor(renderer, width, height) {
    this.renderer = renderer;
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);

    const isWebGL2 = renderer.capabilities.isWebGL2;
    const dpr = renderer.getPixelRatio();
    const rtW = Math.max(1, Math.floor(this.width * dpr));
    const rtH = Math.max(1, Math.floor(this.height * dpr));

    this.sceneTarget = new THREE.WebGLRenderTarget(rtW, rtH, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType,
      samples: isWebGL2 ? 4 : 0,
    });

    const halfW = Math.max(1, Math.floor(rtW * 0.5));
    const halfH = Math.max(1, Math.floor(rtH * 0.5));

    const bloomOpts = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType,
    };

    this.brightTarget = new THREE.WebGLRenderTarget(halfW, halfH, bloomOpts);
    this.blurTargetA = new THREE.WebGLRenderTarget(halfW, halfH, bloomOpts);
    this.blurTargetB = new THREE.WebGLRenderTarget(halfW, halfH, bloomOpts);

    this.quadScene = new THREE.Scene();
    this.quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quadGeo = new THREE.PlaneGeometry(2, 2);

    this.brightMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tDiffuse: { value: null },
        uThreshold: { value: 0.68 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        uniform sampler2D tDiffuse;
        uniform float uThreshold;
        void main() {
          vec3 c = texture2D(tDiffuse, vUv).rgb;
          float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
          // Also catch saturated vermilion lanterns even if luminance is moderate
          float redBoost = max(0.0, c.r - max(c.g, c.b)) * 0.55;
          float w = smoothstep(uThreshold, uThreshold + 0.35, lum + redBoost);
          gl_FragColor = vec4(c * w, 1.0);
        }
      `,
    });

    this.blurMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tDiffuse: { value: null },
        uTexelStep: { value: new THREE.Vector2(1 / halfW, 0) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        uniform sampler2D tDiffuse;
        uniform vec2 uTexelStep;
        void main() {
          vec3 sum = texture2D(tDiffuse, vUv).rgb * 0.227027;
          sum += texture2D(tDiffuse, vUv + uTexelStep * 1.384615).rgb * 0.316216;
          sum += texture2D(tDiffuse, vUv - uTexelStep * 1.384615).rgb * 0.316216;
          sum += texture2D(tDiffuse, vUv + uTexelStep * 3.230769).rgb * 0.070270;
          sum += texture2D(tDiffuse, vUv - uTexelStep * 3.230769).rgb * 0.070270;
          gl_FragColor = vec4(sum, 1.0);
        }
      `,
    });

    this.compositeMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tScene: { value: this.sceneTarget.texture },
        tBloom: { value: this.blurTargetB.texture },
        uResolution: { value: new THREE.Vector2(rtW, rtH) },
        uHalftoneStrength: { value: 0.85 },
        uPaperGrain: { value: 0.45 },
        uTime: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        uniform sampler2D tScene;
        uniform sampler2D tBloom;
        uniform vec2 uResolution;
        uniform float uHalftoneStrength;
        uniform float uPaperGrain;
        uniform float uTime;

        float hash21(vec2 p) {
          p = fract(p * vec2(234.34, 435.345));
          p += dot(p, p + 34.23);
          return fract(p.x * p.y);
        }

        void main() {
          vec3 sceneCol = texture2D(tScene, vUv).rgb;
          vec3 bloomCol = texture2D(tBloom, vUv).rgb;

          // 45-degree halftone screen driven ONLY by bloom intensity (finer sharper dots!)
          vec2 px = vUv * uResolution;
          float s = 0.70710678;
          vec2 rot = mat2(s, -s, s, s) * px;
          float pitch = max(5.4, min(uResolution.x, uResolution.y) * 0.0068);
          vec2 cell = fract(rot / pitch) - 0.5;
          float d = length(cell);

          float bloomLum = dot(bloomCol, vec3(0.299, 0.587, 0.114));
          float dotRadius = clamp(sqrt(bloomLum) * 0.54 * uHalftoneStrength, 0.0, 0.46);
          float halftoneMask = 1.0 - smoothstep(dotRadius - 0.08, dotRadius + 0.08, d);

          // Combine soft luminous core + crisp halftone dots in the outer aura (keep moon/lamp cores crisp!)
          float sceneLum = dot(sceneCol, vec3(0.299, 0.587, 0.114));
          float corePreserve = 1.0 - smoothstep(0.58, 0.96, sceneLum);
          vec3 softGlow = bloomCol * 0.24;
          vec3 dotGlow  = bloomCol * halftoneMask * (0.62 * uHalftoneStrength) * corePreserve;
          vec3 col = sceneCol + softGlow + dotGlow;

          // Subtle Washi paper fiber texture
          float fiber = (hash21(floor(px * 0.75)) - 0.5) * 0.045;
          float fineFiber = sin(px.x * 0.14 + hash21(vec2(floor(px.y * 0.2), 1.0)) * 6.28) * 0.012;
          col += (fiber + fineFiber) * uPaperGrain;

          // Gentle ukiyo-e print framing vignette
          vec2 vigUv = (vUv - 0.5) * 2.0;
          float vig = 1.0 - dot(vigUv, vigUv) * 0.14;
          col *= clamp(vig, 0.68, 1.0);

          // Soft filmic tone clamp preserving parchment warmth
          col = col / (1.0 + col * 0.22);
          col = pow(max(col, 0.0), vec3(0.96));

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    this.quadMesh = new THREE.Mesh(quadGeo, this.brightMat);
    this.quadScene.add(this.quadMesh);
  }

  setSize(width, height) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    const dpr = this.renderer.getPixelRatio();
    const rtW = Math.max(1, Math.floor(this.width * dpr));
    const rtH = Math.max(1, Math.floor(this.height * dpr));
    const halfW = Math.max(1, Math.floor(rtW * 0.5));
    const halfH = Math.max(1, Math.floor(rtH * 0.5));

    this.sceneTarget.setSize(rtW, rtH);
    this.brightTarget.setSize(halfW, halfH);
    this.blurTargetA.setSize(halfW, halfH);
    this.blurTargetB.setSize(halfW, halfH);
    this.compositeMat.uniforms.uResolution.value.set(rtW, rtH);
  }

  render(scene, camera, time) {
    this.compositeMat.uniforms.uTime.value = time;

    // 1. Render main 3D scene
    this.renderer.setRenderTarget(this.sceneTarget);
    this.renderer.clear();
    this.renderer.render(scene, camera);

    // 2. Bright extract pass
    this.quadMesh.material = this.brightMat;
    this.brightMat.uniforms.tDiffuse.value = this.sceneTarget.texture;
    this.renderer.setRenderTarget(this.brightTarget);
    this.renderer.render(this.quadScene, this.quadCamera);

    // 3. Separable Gaussian blur (2 iterations for lush halftone halo radius)
    const halfW = this.blurTargetA.width;
    const halfH = this.blurTargetA.height;
    this.quadMesh.material = this.blurMat;

    // Pass 1 H & V
    this.blurMat.uniforms.tDiffuse.value = this.brightTarget.texture;
    this.blurMat.uniforms.uTexelStep.value.set(1.35 / halfW, 0);
    this.renderer.setRenderTarget(this.blurTargetA);
    this.renderer.render(this.quadScene, this.quadCamera);

    this.blurMat.uniforms.tDiffuse.value = this.blurTargetA.texture;
    this.blurMat.uniforms.uTexelStep.value.set(0, 1.35 / halfH);
    this.renderer.setRenderTarget(this.blurTargetB);
    this.renderer.render(this.quadScene, this.quadCamera);

    // Pass 2 H & V (wider halo)
    this.blurMat.uniforms.tDiffuse.value = this.blurTargetB.texture;
    this.blurMat.uniforms.uTexelStep.value.set(2.4 / halfW, 0);
    this.renderer.setRenderTarget(this.blurTargetA);
    this.renderer.render(this.quadScene, this.quadCamera);

    this.blurMat.uniforms.tDiffuse.value = this.blurTargetA.texture;
    this.blurMat.uniforms.uTexelStep.value.set(0, 2.4 / halfH);
    this.renderer.setRenderTarget(this.blurTargetB);
    this.renderer.render(this.quadScene, this.quadCamera);

    // 4. Final halftone composite to screen
    this.quadMesh.material = this.compositeMat;
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.quadScene, this.quadCamera);
  }

  dispose() {
    this.sceneTarget.dispose();
    this.brightTarget.dispose();
    this.blurTargetA.dispose();
    this.blurTargetB.dispose();
    this.quadMesh.geometry.dispose();
    this.brightMat.dispose();
    this.blurMat.dispose();
    this.compositeMat.dispose();
  }
}
