import * as THREE from 'three';

/**
 * Ukiyo-e Night Lake & River Water Shader (New Ref #3):
 * - Deep plum-indigo glossy surface with gentle horizontal woodblock ripples
 * - Shimmering horizontal golden reflection dashes beneath the 22 bridge globes
 * - Deep crimson halftone-dot reflection glow centered beneath the Moonlit Arch Bridge
 * - Silver-cream moonlight water trail
 */
export function createWaterMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uAerialBlend: { value: 0 },
      uHalftoneStrength: { value: 0.85 },
      uBridgeZ: { value: -108.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vWorldPos;
      uniform float uTime;
      uniform float uAerialBlend;
      uniform float uHalftoneStrength;
      uniform float uBridgeZ;

      float hash12(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }

      float worldHalftone(vec2 xz, float pitch, float fill) {
        float s = 0.70710678;
        vec2 rot = mat2(s, -s, s, s) * xz;
        vec2 cell = fract(rot / pitch) - 0.5;
        float r = sqrt(clamp(fill, 0.0, 1.0)) * 0.48;
        return 1.0 - smoothstep(r - 0.08, r + 0.08, length(cell));
      }

      void main() {
        vec2 p = vWorldPos.xz;

        // Base deep plum-indigo night water
        vec3 plumWater = vec3(0.068, 0.048, 0.078);
        vec3 indigoWater = vec3(0.068, 0.098, 0.195);
        vec3 col = mix(plumWater, indigoWater, uAerialBlend);

        // Quantized horizontal woodblock water wave dashes
        float row = floor(p.y * 2.8);
        float cellRand = hash12(vec2(row, floor(p.x * 0.75)));
        float wave = step(0.42, fract(cellRand + sin(uTime * 1.55 + row * 0.65 + p.x * 0.18) * 0.18));
        float thinDash = smoothstep(0.38, 0.05, abs(fract(p.y * 2.8) - 0.5));

        // 1. Crimson halftone arch reflection centered beneath the Moonlit Arch Bridge (New Ref #3!)
        float dxBridge = p.x / 36.0;
        float dzBridge = (p.y - uBridgeZ) / 34.0;
        float archDist = length(vec2(dxBridge, dzBridge));
        float crimsonPool = smoothstep(1.15, 0.08, archDist);
        float crimsonDots = worldHalftone(p, 0.62, crimsonPool * (0.68 + 0.32 * uHalftoneStrength));
        col += vec3(0.72, 0.14, 0.18) * (crimsonDots * crimsonPool * 0.55 + crimsonPool * wave * thinDash * 0.45);

        // 2. Vertical shimmering golden reflection dashes under the 22 bridge globes (X ∈ [-42, +42])
        float inBridgeSpan = step(-43.0, p.x) * step(p.x, 43.0);
        float globePhase = abs(fract((p.x + 42.0) / 8.4) - 0.5) * 8.4;
        float globeStreak = exp(-pow(globePhase * 1.15, 2.0)) * inBridgeSpan;
        float distFromBridge = exp(-abs(p.y - uBridgeZ) * 0.036);
        col += vec3(0.98, 0.86, 0.58) * globeStreak * distFromBridge * wave * thinDash * 0.95;

        // 3. Distant blue bridge reflection & lakeside gold bounce
        float northBankGlow = exp(-abs(p.y + 150.0) * 0.12) * step(-45.0, p.x) * step(p.x, 45.0);
        col += vec3(0.32, 0.46, 0.82) * northBankGlow * wave * thinDash * 0.55;

        // 4. Shimmering moonlight ribbon on the right side of the lake
        float moonStreak = exp(-pow((p.x - 18.0) * 0.09, 2.0)) * smoothstep(-152.0, -68.0, p.y);
        col += vec3(0.95, 0.92, 0.80) * moonStreak * wave * thinDash * 0.42;

        // Subtle pale violet-cream ripple strokes across quiet open water
        col += vec3(0.28, 0.24, 0.36) * wave * thinDash * 0.16;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}
