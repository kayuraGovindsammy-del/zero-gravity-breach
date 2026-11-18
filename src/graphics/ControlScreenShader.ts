
import * as THREE from 'three';

export type ScreenMode = 0 | 1 | 2;

export function createControlScreenShader(
  mode: ScreenMode = 0
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uMode: { value: mode },
      uBrightness: { value: 0.85 }
    },

    vertexShader: `
      varying vec2 vUv;

      void main() {
        vUv = uv;

        gl_Position =
          projectionMatrix *
          modelViewMatrix *
          vec4(position, 1.0);
      }
    `,

    fragmentShader: `
      uniform float uTime;
      uniform int uMode;
      uniform float uBrightness;

      varying vec2 vUv;

      float line(float a, float b, float thickness) {
        return 1.0 - smoothstep(
          thickness,
          thickness * 2.0,
          abs(a - b)
        );
      }

      float grid(vec2 uv) {
        vec2 g = abs(fract(uv * vec2(12.0, 8.0)) - 0.5);

        float gx = 1.0 - smoothstep(0.47, 0.49, g.x);
        float gy = 1.0 - smoothstep(0.47, 0.49, g.y);

        return max(gx, gy) * 0.12;
      }

      float hash(vec2 p) {
        return fract(
          sin(dot(p, vec2(127.1, 311.7))) *
          43758.5453
        );
      }

      void main() {
        vec2 uv = vUv;
        float t = uTime;

        vec3 color = vec3(0.003, 0.018, 0.03);
        float g = grid(uv);

        if (uMode == 0) {
          // Live reactor telemetry.
          color += vec3(0.0, 0.15, 0.2) * g;

          float wave =
            0.52 +
            sin(uv.x * 20.0 - t * 2.0) * 0.12 +
            sin(uv.x * 47.0 + t * 0.7) * 0.035;

          float signal = line(uv.y, wave, 0.008);

          color += signal * vec3(0.05, 0.8, 1.0);

          float secondary =
            0.3 +
            sin(uv.x * 12.0 + t) * 0.055;

          color += line(uv.y, secondary, 0.005) *
            vec3(0.0, 0.2, 0.38);

          // Diagnostic progress bar.
          float progress = 0.55 + 0.2 * sin(t * 0.35);

          float bar =
            step(0.1, uv.x) *
            step(uv.x, progress) *
            step(0.09, uv.y) *
            step(uv.y, 0.14);

          color += bar * vec3(0.0, 0.45, 0.65);

        } else if (uMode == 1) {
          // Animated system diagnostics.
          color += vec3(0.0, 0.12, 0.18) * g;

          for (int i = 0; i < 7; i++) {
            float y = 0.82 - float(i) * 0.105;

            float lengthValue =
              0.25 +
              0.45 * hash(vec2(float(i), floor(t * 0.7)));

            float bar =
              step(0.13, uv.x) *
              step(uv.x, 0.13 + lengthValue) *
              step(y - 0.018, uv.y) *
              step(uv.y, y + 0.018);

            color += bar * vec3(0.0, 0.48, 0.7);
          }

          float scanY = fract(t * 0.13);

          color += line(uv.y, scanY, 0.006) *
            vec3(0.0, 0.2, 0.3);

        } else {
          // Emergency warning display.
          float pulse = 0.65 + 0.35 * sin(t * 4.0);

          color += vec3(0.14, 0.012, 0.018) * pulse;

          float border =
            step(uv.x, 0.045) +
            step(0.955, uv.x) +
            step(uv.y, 0.07) +
            step(0.93, uv.y);

          color += min(border, 1.0) *
            vec3(0.85, 0.07, 0.035) * pulse;

          // Warning triangle.
          vec2 p = uv - vec2(0.5, 0.54);

          float triangle =
            step(-0.23, p.y) *
            step(p.y, 0.23) *
            step(abs(p.x), (0.23 - p.y) * 0.75);

          float inner =
            step(-0.15, p.y) *
            step(p.y, 0.14) *
            step(abs(p.x), (0.14 - p.y) * 0.75);

          color += max(triangle - inner, 0.0) *
            vec3(1.0, 0.22, 0.04) * pulse;

          float exclamation =
            step(abs(p.x), 0.018) *
            step(-0.08, p.y) *
            step(p.y, 0.08);

          color += exclamation *
            vec3(1.0, 0.55, 0.1);
        }

        // CRT scanlines and subtle flicker.
        float scanlines =
          0.96 + 0.04 * sin(uv.y * 420.0);

        float flicker =
          0.98 + 0.02 * sin(t * 17.0);

        color *= scanlines * flicker * uBrightness;

        // Darken the corners.
        vec2 edge = uv * (1.0 - uv);

        float vignette = clamp(
          pow(16.0 * edge.x * edge.y, 0.2),
          0.0,
          1.0
        );

        color *= vignette;

        gl_FragColor = vec4(color, 1.0);
      }
    `,

    toneMapped: false,
    side: THREE.FrontSide
  });
}
