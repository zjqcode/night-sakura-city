import * as THREE from 'three';

/**
 * Sky Dome Shader:
 * Blends between Taisho Plum-Night (street views, Ref 2 & 3) and Prussian Ukiyo-e Indigo (aerial view, Ref 1),
 * stamped with a subtle woodblock halftone dot screen and golden ink stars.
 */
export function createSkyDomeMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uAerialBlend: { value: 0 },
      uHalftoneStrength: { value: 0.85 },
      uResolution: { value: new THREE.Vector2(1280, 720) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vWorldDir;
      uniform float uTime;
      uniform float uAerialBlend;
      uniform float uHalftoneStrength;
      uniform vec2 uResolution;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        float h = clamp(vWorldDir.y * 1.15 + 0.08, 0.0, 1.0);

        // Street-level Plum Night (Ref 2 & 3)
        vec3 plumBottom = vec3(0.165, 0.105, 0.165);
        vec3 plumTop    = vec3(0.068, 0.045, 0.078);
        vec3 plumSky    = mix(plumBottom, plumTop, smoothstep(0.0, 0.72, h));

        // Aerial Prussian Indigo (Ref 1)
        vec3 indigoBottom = vec3(0.205, 0.305, 0.495);
        vec3 indigoTop    = vec3(0.095, 0.145, 0.285);
        vec3 indigoSky    = mix(indigoBottom, indigoTop, smoothstep(0.0, 0.78, h));

        vec3 baseSky = mix(plumSky, indigoSky, uAerialBlend);

        // 45-degree rotated halftone print dot screen in sky gradient
        vec2 px = gl_FragCoord.xy;
        float s = 0.70710678;
        vec2 rot = mat2(s, -s, s, s) * px;
        float pitch = 8.5;
        vec2 cell = fract(rot / pitch) - 0.5;
        float d = length(cell);

        float dotRadius = mix(0.36, 0.16, smoothstep(0.0, 0.75, h));
        float dotMask = 1.0 - smoothstep(dotRadius - 0.08, dotRadius + 0.08, d);
        vec3 dotTint = mix(vec3(0.23, 0.15, 0.23), vec3(0.32, 0.45, 0.68), uAerialBlend);
        baseSky = mix(baseSky, dotTint, dotMask * 0.42 * clamp(uHalftoneStrength, 0.0, 1.2));

        // Subtle crisp woodblock stars in upper sky
        vec2 starGrid = floor(vec2(atan(vWorldDir.z, vWorldDir.x) * 32.0, vWorldDir.y * 54.0));
        float starRnd = hash21(starGrid);
        if (starRnd > 0.986 && vWorldDir.y > 0.12) {
          vec2 starUv = fract(vec2(atan(vWorldDir.z, vWorldDir.x) * 32.0, vWorldDir.y * 54.0)) - 0.5;
          float twinkle = 0.65 + 0.35 * sin(uTime * 1.8 + starRnd * 62.0);
          float sDot = 1.0 - smoothstep(0.06, 0.15, length(starUv));
          baseSky += vec3(0.95, 0.88, 0.72) * sDot * twinkle * 0.45;
        }

        gl_FragColor = vec4(baseSky, 1.0);
      }
    `,
  });
}

/**
 * Giant Ukiyo-e Full Moon + Radial Concentric Halftone Sakura Ring Halo (Ref 1 & 2 tribute).
 */
export function createMoonHaloMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uPulse: { value: 0 },
      uAerialBlend: { value: 0 },
      uHalftoneStrength: { value: 0.85 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uPulse;
      uniform float uAerialBlend;
      uniform float uHalftoneStrength;

      #define PI 3.14159265359

      // 5-petal sakura SDF in local coords
      float sakuraShape(vec2 p, float scale) {
        p /= scale;
        float r = length(p);
        float a = atan(p.y, p.x);
        float petal = cos(5.0 * a) * 0.28 + 0.72;
        float d = r - petal * 0.55;
        return 1.0 - smoothstep(-0.06, 0.06, d);
      }

      void main() {
        vec2 uv = (vUv - 0.5) * 2.0; // -1..1
        float r = length(uv);
        if (r > 1.0) discard;

        float angle = atan(uv.y, uv.x);

        // Moon disk radius (subtle hand-inked wave on inner corona)
        float moonR = 0.255;
        float wavyEdge = moonR + 0.018 + 0.008 * sin(angle * 11.0 + uTime * 0.4) + 0.005 * cos(angle * 19.0 - uTime * 0.3);

        vec3 col = vec3(0.0);
        float alpha = 0.0;

        // 1. Concentric radial halftone halo outside the moon
        if (r > moonR) {
          float haloNorm = clamp((r - moonR) / (0.97 - moonR), 0.0, 1.0);
          float radialFade = pow(1.0 - haloNorm, 1.35);

          // Polar halftone dot grid
          float rings = 34.0;
          float rIdx = floor(r * rings);
          float rFrac = fract(r * rings) - 0.5;
          float spokes = max(24.0, floor(rIdx * 5.2));
          float aNorm = (angle + PI) / (2.0 * PI);
          float aFrac = fract(aNorm * spokes + (mod(rIdx, 2.0) * 0.5)) - 0.5;

          // Aspect-correct angular distance
          float distInCell = length(vec2(rFrac, aFrac * 0.92));
          float dotSize = mix(0.46, 0.14, haloNorm) * clamp(0.65 + uHalftoneStrength * 0.45, 0.5, 1.25);
          float dotMask = 1.0 - smoothstep(dotSize - 0.08, dotSize + 0.08, distInCell);

          vec3 haloGold = vec3(0.95, 0.90, 0.76);
          vec3 haloBlue = vec3(0.76, 0.84, 0.98);
          vec3 haloCol = mix(haloGold, haloBlue, haloNorm * 0.45 * uAerialBlend);

          // Wavy white ink corona right around moon
          float corona = 1.0 - smoothstep(wavyEdge - 0.012, wavyEdge + 0.016, r);
          float coronaRim = smoothstep(moonR - 0.004, moonR + 0.008, r) * corona;

          // Interactive pulse ripple
          float ripple = exp(-abs(r - (moonR + uPulse * 0.75)) * 22.0) * step(0.01, uPulse) * (1.0 - uPulse);

          col = haloCol;
          alpha = dotMask * radialFade * (0.42 + 0.44 * uAerialBlend) + ripple * 0.55;
          col = mix(col, vec3(0.98, 0.95, 0.87), coronaRim * 0.85 + ripple);
          alpha = max(alpha, coronaRim * 0.92);

          // 2. Rotating double golden orbital rings
          float ring1 = 1.0 - smoothstep(0.003, 0.008, abs(r - 0.86));
          float ring2 = 1.0 - smoothstep(0.002, 0.006, abs(r - 0.895));
          float ringAlpha = clamp(ring1 * 0.9 + ring2 * 0.65, 0.0, 1.0) * (0.52 + 0.48 * uAerialBlend);
          col = mix(col, vec3(0.93, 0.83, 0.56), ringAlpha);
          alpha = max(alpha, ringAlpha);

          // 3. 24 Cherry blossoms arrayed around the orbital ring (slowly rotating)
          float blossomCount = 24.0;
          float rotAngle = angle - uTime * 0.045;
          float bSector = (2.0 * PI) / blossomCount;
          float bLocalA = mod(rotAngle + bSector * 0.5, bSector) - bSector * 0.5;
          vec2 bPos = vec2(r - 0.79, bLocalA * 0.79);
          float bMask = sakuraShape(bPos, 0.046);
          if (bMask > 0.05) {
            float bVis = 0.55 + 0.45 * uAerialBlend;
            vec3 blossomCol = mix(vec3(0.98, 0.94, 0.83), vec3(0.98, 0.78, 0.85), 0.35);
            col = mix(col, blossomCol, bMask * bVis);
            alpha = max(alpha, bMask * bVis * 0.95);
          }

          // Inner scatter of floating sakura blossoms around upper-right halo
          float rotInner = angle + uTime * 0.028;
          float iCount = 12.0;
          float iSec = (2.0 * PI) / iCount;
          float iLocalA = mod(rotInner, iSec) - iSec * 0.5;
          float iRad = 0.56 + 0.11 * sin(floor(rotInner / iSec) * 3.1);
          float iMask = sakuraShape(vec2(r - iRad, iLocalA * iRad), 0.036);
          if (iMask > 0.05) {
            float iVis = 0.35 + 0.55 * uAerialBlend;
            col = mix(col, vec3(0.97, 0.82, 0.87), iMask * iVis);
            alpha = max(alpha, iMask * iVis * 0.88);
          }
        }

        // 4. Crisp ivory full moon disk with halftone-dotted lunar craters
        if (r <= moonR + 0.008) {
          float edge = 1.0 - smoothstep(moonR - 0.006, moonR + 0.005, r);
          vec3 ivory = vec3(0.97, 0.94, 0.86);
          vec3 craterCol = vec3(0.83, 0.78, 0.68);

          // Lunar maria regions
          float m1 = smoothstep(0.12, 0.03, length(uv - vec2(-0.06, 0.05)));
          float m2 = smoothstep(0.10, 0.02, length(uv - vec2(0.08, -0.02)));
          float m3 = smoothstep(0.08, 0.02, length(uv - vec2(-0.01, -0.09)));
          float maria = clamp(m1 + m2 + m3, 0.0, 1.0);

          // Screen halftone dots inside lunar maria (Ref 1!)
          vec2 mCell = fract(uv * 52.0) - 0.5;
          float mDot = 1.0 - smoothstep(0.24, 0.34, length(mCell));
          vec3 moonCol = mix(ivory, craterCol, maria * (0.35 + 0.65 * mDot));

          // Thin dark hand-inked outline around the moon disk
          float rimInk = smoothstep(moonR - 0.011, moonR - 0.004, r) * (1.0 - smoothstep(moonR - 0.002, moonR + 0.004, r));
          moonCol = mix(moonCol, vec3(0.18, 0.14, 0.16), rimInk * 0.65);

          col = mix(col, moonCol, edge);
          alpha = max(alpha, edge);
        }

        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `,
  });
}
