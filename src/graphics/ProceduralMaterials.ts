
import * as THREE from 'three';

export class ProceduralMaterials {
  static createIndustrialMetal(
    repeatX = 4,
    repeatY = 4
  ): THREE.MeshStandardMaterial {
    const size = 512;

    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;

    const ctx = canvas.getContext('2d')!;

    // Base metal colour.
    ctx.fillStyle = '#485563';
    ctx.fillRect(0, 0, size, size);

    const panelSize = 128;

    // Industrial panels.
    for (let y = 0; y < size; y += panelSize) {
      for (let x = 0; x < size; x += panelSize) {
        const shade = 65 + Math.random() * 20;

        ctx.fillStyle =
          `rgb(${shade}, ${shade + 9}, ${shade + 17})`;

        ctx.fillRect(
          x + 3,
          y + 3,
          panelSize - 6,
          panelSize - 6
        );

        // Panel edges.
        ctx.strokeStyle = '#17232e';
        ctx.lineWidth = 3;

        ctx.strokeRect(
          x + 2,
          y + 2,
          panelSize - 4,
          panelSize - 4
        );

        // Corner bolts.
        for (const bx of [12, panelSize - 12]) {
          for (const by of [12, panelSize - 12]) {
            ctx.fillStyle = '#121b23';

            ctx.beginPath();
            ctx.arc(
              x + bx,
              y + by,
              3,
              0,
              Math.PI * 2
            );
            ctx.fill();
          }
        }
      }
    }

    // Fine surface scratches.
    for (let i = 0; i < 850; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;

      ctx.strokeStyle =
        Math.random() > 0.5
          ? 'rgba(210,225,235,0.09)'
          : 'rgba(0,0,0,0.12)';

      ctx.lineWidth = 0.5;

      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(
        x + Math.random() * 24,
        y + Math.random() * 3
      );
      ctx.stroke();
    }

    const texture = new THREE.CanvasTexture(canvas);

    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;

    // Roughness variation.
    const roughCanvas = document.createElement('canvas');
    roughCanvas.width = size;
    roughCanvas.height = size;

    const roughCtx = roughCanvas.getContext('2d')!;

    const image = roughCtx.createImageData(size, size);

    for (let i = 0; i < image.data.length; i += 4) {
      const value = 155 + Math.random() * 65;

      image.data[i] = value;
      image.data[i + 1] = value;
      image.data[i + 2] = value;
      image.data[i + 3] = 255;
    }

    roughCtx.putImageData(image, 0, 0);

    const roughnessMap =
      new THREE.CanvasTexture(roughCanvas);

    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(repeatX, repeatY);

    return new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: texture,
      roughnessMap,
      metalness: 0.42,
      roughness: 0.78
    });
  }

  static createHazardMaterial(): THREE.MeshStandardMaterial {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;

    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#d69a27';
    ctx.fillRect(0, 0, 256, 256);

    // Black diagonal hazard stripes.
    ctx.strokeStyle = '#15191e';
    ctx.lineWidth = 42;

    for (let x = -256; x < 512; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 256, 256);
      ctx.stroke();
    }

    // Dirt and wear.
    for (let i = 0; i < 500; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;

      ctx.fillStyle = 'rgba(10,10,10,0.15)';
      ctx.fillRect(
        x,
        y,
        Math.random() * 12,
        Math.random() * 4
      );
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    return new THREE.MeshStandardMaterial({
      map: texture,
      metalness: 0.2,
      roughness: 0.85
    });
  }

  static createScreenMaterial(): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 }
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
        varying vec2 vUv;

        void main() {
          vec2 uv = vUv;

          vec3 background =
            vec3(0.005, 0.025, 0.045);

          // Moving scanlines.
          float scan =
            sin(uv.y * 320.0 - uTime * 3.0);

          // Technical grid.
          float gridX =
            step(0.975, fract(uv.x * 12.0));

          float gridY =
            step(0.975, fract(uv.y * 8.0));

          vec3 gridColor =
            vec3(0.0, 0.12, 0.18);

          // Animated waveform.
          float wave =
            0.5 +
            0.16 * sin(
              uv.x * 18.0 - uTime * 2.0
            ) +
            0.07 * sin(
              uv.x * 43.0 + uTime
            );

          float waveform =
            1.0 -
            smoothstep(
              0.0,
              0.012,
              abs(uv.y - wave)
            );

          vec3 color = background;

          color +=
            (gridX + gridY) * gridColor;

          color += waveform *
            vec3(0.0, 0.85, 1.1);

          color *= 0.96 + scan * 0.04;

          // Soft screen edge darkening.
          vec2 edge = uv * (1.0 - uv);

          float vignette = clamp(
            pow(16.0 * edge.x * edge.y, 0.25),
            0.0,
            1.0
          );

          color *= vignette;

          gl_FragColor = vec4(color, 1.0);
        }
      `,

      toneMapped: false
    });
  }
}
