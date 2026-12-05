import * as THREE from 'three';

/**
 * Wet Taisho Boulevard Shader:
 * - Dark wet stone pavement (#151010) with fine horizontal woodblock grooves
 * - Dynamic circular halftone-dot pool ahead of the moving tram headlight (Ref 3)
 * - Periodic golden halftone pools beneath sidewalk gas lamps
 * - Shimmering horizontal woodblock reflection dashes beneath lamps, shop windows, and red lanterns (Ref 2 & 3)
 */
export function createRoadMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTramZ: { value: 8.0 },
      uTramHeadlightIntensity: { value: 1.0 },
      uHalftoneStrength: { value: 0.85 },
      uLampSpacing: { value: 18.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec2 vUv;

      uniform float uTime;
      uniform float uTramZ;
      uniform float uTramHeadlightIntensity;
      uniform float uHalftoneStrength;
      uniform float uLampSpacing;

      float hash12(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }

      // 45-degree rotated halftone screen in world-XZ coordinates (scale-stable in 3D!)
      float worldHalftone(vec2 xz, float pitch, float fill) {
        float s = 0.70710678;
        vec2 rot = mat2(s, -s, s, s) * xz;
        vec2 cell = fract(rot / pitch) - 0.5;
        float r = sqrt(clamp(fill, 0.0, 1.0)) * 0.48;
        return 1.0 - smoothstep(r - 0.07, r + 0.07, length(cell));
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float absX = abs(p.x);

        // Base wet ink-stone asphalt + subtle woodblock stone courses
        vec3 col = vec3(0.088, 0.068, 0.070);
        float stoneCourse = smoothstep(0.92, 1.0, abs(sin(p.y * 1.4)));
        col += vec3(0.025, 0.020, 0.018) * stoneCourse;

        // Faint tramway center gravel/stone seam
        float trackBed = smoothstep(2.2, 1.4, absX);
        col = mix(col, vec3(0.068, 0.054, 0.056), trackBed * 0.5);

        // 1. Dynamic Tram Headlight Halftone Pool (just in front of tram at uTramZ + 6.5)
        vec2 headCenter = vec2(0.0, uTramZ + 7.2);
        vec2 dHead = (p - headCenter) * vec2(0.85, 1.08);
        float headDist = length(dHead);
        float headFalloff = smoothstep(8.2, 0.4, headDist) * uTramHeadlightIntensity;
        float headCore = smoothstep(3.6, 0.0, headDist) * 0.36;
        float headDots = worldHalftone(p, 0.36, headFalloff * (0.65 + 0.35 * uHalftoneStrength));
        vec3 warmGold = vec3(0.97, 0.89, 0.64);
        col += warmGold * (headDots * headFalloff * 0.85 + headCore * uTramHeadlightIntensity);

        // 2. Periodic Sidewalk Gas Streetlamp Halftone Pools (lamps at X = ±11.2, Z = 72 - n*18)
        float lampZPhase = mod(p.y - 72.0 + uLampSpacing * 0.5, uLampSpacing) - uLampSpacing * 0.5;
        float lampDist = length(vec2(absX - 11.2, lampZPhase));
        float inStreetRange = step(-65.0, p.y) * step(p.y, 82.0);
        float lampFalloff = smoothstep(6.2, 0.4, lampDist) * inStreetRange;
        float lampDots = worldHalftone(p, 0.34, lampFalloff * (0.62 + 0.38 * uHalftoneStrength));
        col += warmGold * (lampDots * lampFalloff * 0.72 + smoothstep(2.6, 0.0, lampDist) * 0.24 * inStreetRange);

        // 3. Wet Woodblock Horizontal Reflection Dashes (Ref 2 & Ref 3!)
        // Quantized horizontal bands across Z so reflections read as crisp inked dashes
        float dashRow = floor(p.y * 4.5);
        float dashWave = hash12(vec2(dashRow, floor(p.x * 1.5)));
        float shimmer = step(0.36, fract(dashWave + sin(uTime * 1.4 + dashRow * 0.7) * 0.14));
        float thinLine = smoothstep(0.35, 0.05, abs(fract(p.y * 4.5) - 0.5));

        // Vertical reflection streaks under gas lamps (X ≈ ±10.6) & shop windows (X ≈ ±7.8, ±9.2)
        float colLamp   = exp(-pow((absX - 10.6) * 1.35, 2.0));
        float colShop1  = exp(-pow((absX - 8.4) * 1.15, 2.0));
        float colShop2  = exp(-pow((absX - 5.8) * 1.25, 2.0));
        float colLantern = exp(-pow((absX - 3.3) * 1.45, 2.0));

        float warmRefl = (colLamp * 0.85 + colShop1 * 0.62 + colShop2 * 0.45) * inStreetRange;
        float redRefl  = colLantern * 0.42 * inStreetRange;

        col += vec3(0.95, 0.86, 0.62) * warmRefl * shimmer * thinLine * 0.68;
        col += vec3(0.92, 0.32, 0.34) * redRefl * shimmer * thinLine * 0.58;

        // Subtle longitudinal reflection streak behind tram
        float tramTrail = exp(-pow(absX * 0.85, 2.0)) * smoothstep(uTramZ - 26.0, uTramZ - 4.0, p.y) * (1.0 - smoothstep(uTramZ - 2.0, uTramZ + 2.0, p.y));
        col += vec3(0.88, 0.72, 0.55) * tramTrail * shimmer * thinLine * 0.35;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}
