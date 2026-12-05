import * as THREE from 'three';

/**
 * Instanced True Gable-Roofed Machiya Shader (Ref 1 & New Ref #4):
 * Uses custom `aPart` vertex attribute (0 = wall, 1 = pitched roof slope, 2 = gable triangle)
 * with clean rectangular UVs so roofs render rich indigo kawara tiles edged with razor-sharp
 * parchment-cream eave/ridge lines (ZERO diagonal ConeGeometry seam artifacts!)
 * and walls carry delicate miniature Taisho amber pinprick windows.
 */
export function createCityRoofMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uOutlineStrength: { value: 0.9 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute float aPart;
      varying vec2 vUv;
      varying float vPart;
      varying vec3 vWorldPos;
      varying float vSeed;

      void main() {
        vUv = uv;
        vPart = aPart;
        vec4 wp = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
          vSeed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
        #else
          vSeed = 0.5;
        #endif
        wp = modelMatrix * wp;
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      varying float vPart;
      varying vec3 vWorldPos;
      varying float vSeed;

      uniform float uOutlineStrength;

      void main() {
        vec3 col;
        float outStr = clamp(uOutlineStrength, 0.0, 1.2);

        if (vPart > 0.5 && vPart < 1.5) {
          // True Pitched Kawara Roof Slope (clean rectangular UV: u along length, v eave->ridge)
          vec3 tileDark = vec3(0.115, 0.145, 0.235) + vec3(0.025 * vSeed, 0.02 * vSeed, 0.035 * vSeed);
          // Subtle horizontal kawara tile ribs
          float rib = smoothstep(0.75, 1.0, abs(sin(vUv.x * 28.0)));
          col = tileDark + vec3(0.022, 0.026, 0.038) * rib;

          // Razor-sharp clean cream outline along eave (v=0), ridge (v=1), and rakes (u=0,1)
          float edgeU = min(vUv.x, 1.0 - vUv.x);
          float edgeV = min(vUv.y, 1.0 - vUv.y);
          float lineMask = 1.0 - smoothstep(0.025, 0.065, min(edgeU, edgeV));
          col = mix(col, vec3(0.88, 0.82, 0.69), lineMask * 0.85 * outStr);
        } else if (vPart >= 1.5) {
          // Gable End Triangle
          col = vec3(0.095, 0.115, 0.185);
          float lineTop = 1.0 - smoothstep(0.03, 0.075, min(vUv.y, 1.0 - vUv.y));
          col = mix(col, vec3(0.82, 0.76, 0.64), lineTop * 0.55 * outStr);
        } else {
          // Machiya Wall with delicate miniature pinprick windows (no oversized Lego blocks!)
          col = vec3(0.078, 0.088, 0.145);
          float border = 1.0 - smoothstep(0.02, 0.05, min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)));
          col = mix(col, vec3(0.76, 0.70, 0.58), border * 0.42 * outStr);

          if (vUv.y > 0.16 && vUv.y < 0.86) {
            vec2 winGrid = fract(vUv * vec2(6.0, 3.0));
            float inPane = step(0.32, winGrid.x) * step(winGrid.x, 0.68) * step(0.32, winGrid.y) * step(winGrid.y, 0.72);
            float cellHash = fract(sin(dot(floor(vUv * vec2(6.0, 3.0)) + vSeed * 17.0, vec2(41.1, 289.7))) * 43758.5);
            if (inPane > 0.5 && cellHash > 0.46) {
              vec3 winCol = cellHash > 0.90 ? vec3(0.86, 0.34, 0.32) : vec3(0.95, 0.86, 0.58);
              col = mix(col, winCol, 0.92);
            }
          }
        }

        // Gentle indigo atmospheric depth haze
        float dist = length(vWorldPos.xz);
        float fog = smoothstep(180.0, 460.0, dist);
        col = mix(col, vec3(0.135, 0.195, 0.335), fog * 0.48);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}
