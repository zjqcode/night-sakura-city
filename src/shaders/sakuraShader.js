import * as THREE from 'three';

/**
 * Custom Ukiyo-e Halftone Sakura Canopy Material:
 * Renders billowing blossom clusters with 3-tone woodblock pink shading,
 * crisp halftone print dots in mid-to-shadow undersides (Ref 3!), and wind/gust sway.
 */
export function createSakuraCanopyMaterial(options = {}) {
  const { isAerialDark = false } = options;

  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uHalftoneStrength: { value: 0.85 },
      uGustPos: { value: new THREE.Vector3(0, -100, 0) },
      uGustStrength: { value: 0 },
      uAerialDark: { value: isAerialDark ? 1.0 : 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      uniform float uTime;
      uniform vec3 uGustPos;
      uniform float uGustStrength;

      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        #ifdef USE_INSTANCING
          wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        #endif

        // Gentle night breeze sway
        float sway = sin(uTime * 1.35 + wp.x * 0.45 + wp.z * 0.35) * 0.08;
        wp.x += sway;
        wp.y += cos(uTime * 1.1 + wp.z * 0.4) * 0.04;

        // Interactive gust push
        vec3 toVertex = wp.xyz - uGustPos;
        float dist = length(toVertex);
        float gustPush = exp(-dist * 0.09) * uGustStrength;
        wp.xyz += normalize(toVertex + vec3(0.0, 0.5, 0.0)) * gustPush * 0.85;

        vWorldPos = wp.xyz;
        #ifdef USE_INSTANCING
          vNormalW = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        #else
          vNormalW = normalize(mat3(modelMatrix) * normal);
        #endif

        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      uniform float uHalftoneStrength;
      uniform float uAerialDark;

      void main() {
        vec3 N = normalize(vNormalW);
        // Key light from moon + warm boulevard bounce below
        vec3 moonDir = normalize(vec3(-0.25, 0.88, -0.35));
        float ndl = dot(N, moonDir) * 0.5 + 0.5;
        float upFactor = clamp(N.y * 0.5 + 0.5, 0.0, 1.0);

        // Street sakura palette (Ref 2 & 3)
        vec3 hiCol  = vec3(0.995, 0.925, 0.955); // Luminous pale blossom cream
        vec3 midCol = vec3(0.953, 0.714, 0.796); // #f3b6cb
        vec3 shdCol = vec3(0.750, 0.380, 0.520); // Deep rose shadow

        // Aerial background tree-belt palette (Ref 1 dark indigo-blue foliage)
        if (uAerialDark > 0.5) {
          hiCol  = vec3(0.24, 0.29, 0.44);
          midCol = vec3(0.16, 0.20, 0.33);
          shdCol = vec3(0.10, 0.12, 0.22);
        }

        // Cel-stepped 3-tone woodblock base
        float shade = mix(ndl, upFactor, 0.45);
        vec3 base = shade > 0.68 ? hiCol : (shade > 0.40 ? midCol : shdCol);

        // Screen-space 45-degree halftone dots on lower/shadow lobes (matches Ref 3!)
        vec2 px = gl_FragCoord.xy;
        float s = 0.70710678;
        vec2 rot = mat2(s, -s, s, s) * px;
        float pitch = uAerialDark > 0.5 ? 7.0 : 9.5;
        vec2 cell = fract(rot / pitch) - 0.5;
        float d = length(cell);

        float dotBand = 1.0 - smoothstep(0.25, 0.76, shade);
        float dotR = mix(0.12, 0.42, dotBand) * clamp(uHalftoneStrength, 0.0, 1.3);
        float dotMask = 1.0 - smoothstep(dotR - 0.09, dotR + 0.09, d);

        vec3 dotCol = uAerialDark > 0.5 ? vec3(0.32, 0.38, 0.55) : vec3(0.62, 0.26, 0.40);
        vec3 col = mix(base, dotCol, dotMask * dotBand * 0.72);

        // Crisp rim edge highlight like woodblock overprint
        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);
        vec3 rimTint = uAerialDark > 0.5 ? vec3(0.45, 0.52, 0.68) : vec3(1.0, 0.94, 0.96);
        col = mix(col, rimTint, fresnel * 0.48);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}
