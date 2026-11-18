
import * as THREE from 'three';
import { GravityExperimentDetails } from './GravityExperimentDetails';

export class GravityLaboratory {
  public group = new THREE.Group();

  private time = 0;
  private warningLights: THREE.PointLight[] = [];
  private energyRings: THREE.Mesh[] = [];
  private shaderMaterials: THREE.ShaderMaterial[] = [];
  private energyLight!: THREE.PointLight;
  private powerCell!: THREE.Mesh;
  private experimentDetails!: GravityExperimentDetails;

  private metal = new THREE.MeshStandardMaterial({
    color: 0x34475c,
    metalness: 0.55,
    roughness: 0.68
  });

  private dark = new THREE.MeshStandardMaterial({
    color: 0x111d2d,
    metalness: 0.45,
    roughness: 0.78
  });

  private steel = new THREE.MeshStandardMaterial({
    color: 0x7894a9,
    metalness: 0.65,
    roughness: 0.55
  });

  private purple = new THREE.MeshStandardMaterial({
    color: 0x7648ce,
    emissive: 0x5224d6,
    emissiveIntensity: 1.15,
    metalness: 0.3,
    roughness: 0.5
  });

  private cyan = new THREE.MeshStandardMaterial({
    color: 0x32d9ff,
    emissive: 0x00aaff,
    emissiveIntensity: 1.3,
    metalness: 0.25,
    roughness: 0.45
  });

  private amber = new THREE.MeshStandardMaterial({
    color: 0xffa54c,
    emissive: 0x9b420f,
    emissiveIntensity: 0.9
  });

  private red = new THREE.MeshStandardMaterial({
    color: 0xe94b53,
    emissive: 0xb91425,
    emissiveIntensity: 1.1
  });

  constructor() {
    this.group.name = 'GravityLaboratory';

    this.buildArchitecture();
    this.buildContainmentChamber();
    this.buildConsoles();
    this.buildCeilingEquipment();
    this.buildPowerCellStation();
    this.buildLighting();
    this.experimentDetails = new GravityExperimentDetails();
this.group.add(this.experimentDetails.group);
  }

  private box(
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material,
    solid = false
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      material
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.solid = solid;

    this.group.add(mesh);
    return mesh;
  }

  private cylinder(
    radius: number,
    length: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material,
    axis: 'x' | 'y' | 'z' = 'y'
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(
        radius,
        radius,
        length,
        20
      ),
      material
    );

    if (axis === 'x') mesh.rotation.z = Math.PI / 2;
    if (axis === 'z') mesh.rotation.x = Math.PI / 2;

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.solid = false;

    this.group.add(mesh);
    return mesh;
  }

  private createGravityShader(): THREE.ShaderMaterial {
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 }
      },

      vertexShader: `
        varying vec3 vPosition;

        void main() {
          vPosition = position;

          gl_Position =
            projectionMatrix *
            modelViewMatrix *
            vec4(position, 1.0);
        }
      `,

      fragmentShader: `
        uniform float uTime;
        varying vec3 vPosition;

        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z *
            (p.x + p.y + p.z));
        }

        float noise(vec3 p) {
          vec3 i = floor(p);
          vec3 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);

          return mix(
            mix(
              mix(hash(i), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)),
                  hash(i + vec3(1,1,0)), f.x),
              f.y
            ),
            mix(
              mix(hash(i + vec3(0,0,1)),
                  hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)),
                  hash(i + vec3(1,1,1)), f.x),
              f.y
            ),
            f.z
          );
        }

        void main() {
          vec3 p = vPosition;

          float t = uTime * 0.65;

          float n1 = noise(
            vec3(p.x * 3.0, p.y * 1.5 - t, p.z * 3.0)
          );

          float n2 = noise(
            vec3(p.x * 7.0, p.y * 3.0 + t, p.z * 7.0)
          );

          float energy = n1 * 0.65 + n2 * 0.35;

          float bands = sin(
            p.y * 9.0 -
            uTime * 4.0 +
            energy * 6.0
          );

          float pulse =
            0.7 + 0.3 * sin(uTime * 2.5);

          vec3 deep = vec3(0.035, 0.015, 0.16);
          vec3 violet = vec3(0.24, 0.06, 0.75);
          vec3 electric = vec3(0.12, 0.55, 1.0);

          vec3 color = mix(
            deep,
            violet,
            smoothstep(0.2, 0.8, energy)
          );

          color = mix(
            color,
            electric,
            smoothstep(0.4, 1.0, bands * energy)
          );

          color *= pulse;

          float alpha =
            0.48 +
            0.3 * energy +
            0.12 * bands;

          gl_FragColor = vec4(
            color,
            clamp(alpha, 0.15, 0.85)
          );
        }
      `,

      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending
    });

    this.shaderMaterials.push(material);
    return material;
  }

  private createDiagnosticShader(
    warning = false
  ): THREE.ShaderMaterial {
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uWarning: { value: warning ? 1.0 : 0.0 }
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
        uniform float uWarning;
        varying vec2 vUv;

        float line(float value, float target, float width) {
          return 1.0 - smoothstep(
            0.0,
            width,
            abs(value - target)
          );
        }

        void main() {
          vec2 uv = vUv;

          vec3 background = vec3(
            0.012, 0.025, 0.055
          );

          vec3 accent = mix(
            vec3(0.03, 0.75, 0.95),
            vec3(1.0, 0.18, 0.12),
            uWarning
          );

          vec2 grid = abs(
            fract(uv * vec2(12.0, 8.0)) - 0.5
          );

          float gridLines =
            (1.0 - smoothstep(0.47, 0.5, grid.x)) *
            0.045 +
            (1.0 - smoothstep(0.47, 0.5, grid.y)) *
            0.045;

          float wave =
            0.5 +
            0.15 * sin(
              uv.x * 22.0 - uTime * 2.5
            ) +
            0.055 * sin(
              uv.x * 63.0 + uTime * 1.4
            );

          float waveform = line(
            uv.y,
            wave,
            0.018
          );

          float bars = 0.0;

          for (int i = 0; i < 7; i++) {
            float x = 0.08 + float(i) * 0.12;

            float height =
              0.12 +
              0.11 * (
                0.5 +
                0.5 * sin(
                  uTime * 1.8 + float(i) * 1.5
                )
              );

            float insideX =
              step(x, uv.x) *
              step(uv.x, x + 0.065);

            float insideY =
              step(0.08, uv.y) *
              step(uv.y, 0.08 + height);

            bars += insideX * insideY;
          }

          float scanline =
            0.88 +
            0.12 * sin(uv.y * 400.0);

          float sweep =
            exp(
              -35.0 *
              abs(
                uv.y -
                fract(uTime * 0.12)
              )
            );

          vec3 color = background;
          color += accent * gridLines;
          color += accent * waveform * 0.75;
          color += accent * bars * 0.45;
          color += accent * sweep * 0.08;

          color *= scanline;

          gl_FragColor = vec4(color, 1.0);
        }
      `,

      toneMapped: false
    });

    this.shaderMaterials.push(material);
    return material;
  }

  private addScreen(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    warning = false
  ): void {
    this.box(
      w + 0.16,
      h + 0.16,
      0.14,
      x, y, z - 0.05,
      this.metal
    );

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      this.createDiagnosticShader(warning)
    );

    screen.position.set(x, y, z + 0.04);
    screen.userData.solid = false;

    this.group.add(screen);
  }

  private buildArchitecture(): void {
    // Side-wall paneling.
    for (const z of [-7.7, 7.7]) {
      for (const x of [20, 23, 26, 29, 31]) {
        this.box(
          2.3, 5.5, 0.12,
          x, 4.4, z,
          this.dark
        );

        this.box(
          1.8, 0.07, 0.14,
          x, 6.8, z * 0.99,
          this.purple
        );
      }
    }

    // Structural supports.
    for (const z of [-6, -3, 0, 3, 6]) {
      this.box(
        0.3, 8.4, 0.35,
        31.65, 4.25, z,
        this.steel
      );
    }

    // Keep western entrance unobstructed.
    for (const z of [-6, -4, 4, 6]) {
      this.box(
        0.28, 8.2, 0.3,
        18.35, 4.2, z,
        this.metal
      );
    }

    // Floor reinforcement.
    for (const z of [-6, -3, 0, 3, 6]) {
      this.box(
        12.8, 0.035, 0.1,
        25, 0.04, z,
        this.steel
      );
    }

    // Entrance guidance strips.
    for (const z of [-1.65, 1.65]) {
      this.box(
        7.5, 0.025, 0.07,
        22.3, 0.065, z,
        this.cyan
      );
    }

    // Experiment zone hazard markings.
    for (const x of [25.2, 29.5]) {
      for (const z of [-3.4, 3.4]) {
        const stripe = this.box(
          0.75, 0.02, 0.13,
          x, 0.07, z,
          this.amber
        );

        stripe.rotation.y = Math.PI / 4;
      }
    }

    // Upper rails, useful when gravity changes.
    for (const z of [-7.5, 7.5]) {
      this.box(
        12, 0.14, 0.16,
        25, 7.2, z,
        this.steel
      );
    }

    // Additional floor details.
    for (const x of [20, 23, 26, 29]) {
      for (const z of [-5, 5]) {
        this.box(
          2.1, 0.025, 1.1,
          x, 0.035, z,
          this.dark
        );

        this.box(
          1.9, 0.015, 0.035,
          x, 0.055, z + 0.48,
          this.steel
        );
      }
    }
  }

  private buildContainmentChamber(): void {
    const cx = 28;
    const cz = 0;

    // Preserve solid base.
    this.box(
      3.5, 0.65, 3.5,
      cx, 0.325, cz,
      this.dark,
      true
    );

    this.box(
      3.2, 0.12, 3.2,
      cx, 0.72, cz,
      this.steel
    );

    // Structural supports.
    for (const dx of [-1.45, 1.45]) {
      for (const dz of [-1.45, 1.45]) {
        this.box(
          0.2, 5.5, 0.2,
          cx + dx, 3.5, cz + dz,
          this.metal
        );

        // Small support indicator.
        this.box(
          0.24, 0.12, 0.24,
          cx + dx, 4.9, cz + dz,
          this.cyan
        );
      }
    }

    // Animated containment rings.
    for (let i = 0; i < 4; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(
          1.05 + i * 0.06,
          0.065,
          12,
          64
        ),
        i % 2 === 0
          ? this.purple
          : this.cyan
      );

      ring.position.set(
        cx,
        1.6 + i * 1.05,
        cz
      );

      ring.rotation.x = Math.PI / 2;
      ring.userData.solid = false;

      this.group.add(ring);
      this.energyRings.push(ring);
    }

    // GLSL gravity-energy core.
    const energyCore = new THREE.Mesh(
      new THREE.CylinderGeometry(
        0.38,
        0.38,
        3.8,
        40,
        24,
        true
      ),
      this.createGravityShader()
    );

    energyCore.position.set(cx, 3.5, cz);
    energyCore.name = 'GravityExperimentCore';
    energyCore.userData.solid = false;

    this.group.add(energyCore);

    // Secondary transparent energy shell.
    const shell = new THREE.Mesh(
      new THREE.CylinderGeometry(
        0.8,
        0.8,
        3.7,
        40,
        1,
        true
      ),
      new THREE.MeshBasicMaterial({
        color: 0x7042ff,
        transparent: true,
        opacity: 0.055,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );

    shell.position.set(cx, 3.5, cz);
    shell.userData.solid = false;
    this.group.add(shell);

    // Containment top.
    this.box(
      3.5, 0.45, 3.5,
      cx, 6.65, cz,
      this.dark
    );

    this.box(
      2.5, 0.12, 2.5,
      cx, 6.35, cz,
      this.steel
    );

    // Containment ring anchor points.
    for (const dx of [-1.1, 1.1]) {
      for (const dz of [-1.1, 1.1]) {
        this.cylinder(
          0.16, 0.4,
          cx + dx, 6.25, cz + dz,
          this.purple
        );
      }
    }

    this.energyLight = new THREE.PointLight(
      0x9955ff,
      25,
      9
    );

    this.energyLight.position.set(cx, 3.5, cz);
    this.group.add(this.energyLight);
  }

  private buildConsoles(): void {
    // Research workstations.
    for (const x of [21, 24]) {
      this.box(
        2.2, 1.1, 1.1,
        x, 0.55, -6.5,
        this.dark,
        true
      );

      this.box(
        2.35, 0.1, 1.2,
        x, 1.15, -6.5,
        this.steel
      );

      // Animated diagnostic monitor.
      this.addScreen(
        x, 2.05, -6.75,
        1.3, 0.95,
        x === 24
      );

      // Keyboard controls.
      for (let i = 0; i < 5; i++) {
        this.box(
          0.12, 0.035, 0.13,
          x - 0.65 + i * 0.3,
          1.23,
          -6.1,
          i === 0
            ? this.amber
            : this.cyan
        );
      }
    }

    // Equipment cabinets.
    for (const z of [-5.4, 5.4]) {
      this.box(
        1.0, 3.2, 1.3,
        30.8, 1.6, z,
        this.dark,
        true
      );

      for (let i = 0; i < 5; i++) {
        this.box(
          0.08, 0.08, 0.65,
          30.25,
          0.7 + i * 0.5,
          z,
          i === 0
            ? this.red
            : this.cyan
        );
      }
    }

    // Wall-mounted diagnostic module.
    this.box(
      0.35, 1.5, 1.6,
      31.55, 5.2, 4,
      this.dark
    );

    for (let i = 0; i < 3; i++) {
      this.box(
        0.07, 0.12, 0.3,
        31.32,
        5.65 - i * 0.35,
        4,
        i === 0
          ? this.red
          : this.cyan
      );
    }
  }

  private buildCeilingEquipment(): void {
    // Ceiling beams.
    for (const z of [-6, -2, 2, 6]) {
      this.box(
        12.5, 0.25, 0.35,
        25, 8.65, z,
        this.steel
      );
    }

    // Overhead conduits.
    for (const x of [20, 21, 30]) {
      this.cylinder(
        0.13, 13.5,
        x, 8.25, 0,
        this.steel,
        'z'
      );
    }

    // Ventilation grilles.
    for (const z of [-4.5, 4.5]) {
      this.box(
        2.4, 0.25, 1.8,
        24, 8.7, z,
        this.dark
      );

      for (let i = -3; i <= 3; i++) {
        this.box(
          0.12, 0.04, 1.5,
          24 + i * 0.3,
          8.53,
          z,
          this.steel
        );
      }
    }

    // Suspended laboratory fixtures.
    for (const z of [-4, 4]) {
      this.box(
        2.4, 0.15, 0.7,
        25, 8.3, z,
        this.dark
      );

      this.box(
        2.1, 0.04, 0.45,
        25, 8.2, z,
        this.purple
      );
    }
  }

  private buildPowerCellStation(): void {
    // High-mounted gravity puzzle station.
    // Preserve its original position and collision.
    const x = 21.5;
    const y = 7.25;
    const z = 4.8;

    this.box(
      2.8, 0.35, 2.5,
      x, y - 0.175, z,
      this.metal,
      true
    );

    this.box(
      2.5, 0.07, 0.12,
      x, y + 0.04, z + 1.1,
      this.cyan
    );

    this.box(
      1.2, 0.45, 1.2,
      x, y + 0.225, z,
      this.dark,
      true
    );

    this.box(
      1.0, 0.06, 1.0,
      x, y + 0.48, z,
      this.steel
    );

    this.powerCell = this.cylinder(
      0.2, 0.7,
      x, y + 0.9, z,
      this.cyan
    );

    // Preserve puzzle interaction metadata.
    this.powerCell.name = 'GravityLabPowerCell';
    this.powerCell.userData.interactable = true;
    this.powerCell.userData.itemType = 'powerCell';

    for (const dy of [-0.28, 0.28]) {
      this.cylinder(
        0.25, 0.09,
        x, y + 0.9 + dy, z,
        this.steel
      );
    }

    const glow = new THREE.PointLight(
      0x00ccff,
      12,
      5
    );

    glow.position.set(x, y + 1.1, z);
    this.group.add(glow);

    // Warning indicators near platform.
    for (const offset of [-0.8, 0, 0.8]) {
      this.box(
        0.12, 0.55, 0.08,
        18.45, 6.5, z + offset,
        this.amber
      );
    }
  }

  private buildLighting(): void {
    // Purple laboratory illumination.
    const purpleLight = new THREE.PointLight(
      0x8662ff,
      26,
      11
    );

    purpleLight.position.set(24, 7, -2);
    this.group.add(purpleLight);

    // Entrance lighting.
    const entryLight = new THREE.PointLight(
      0x49d6ff,
      16,
      8
    );

    entryLight.position.set(20, 6, 0);
    this.group.add(entryLight);

    // Soft neutral fill for metal details.
    const fill = new THREE.PointLight(
      0xb7c8e8,
      22,
      11,
      2
    );

    fill.position.set(25, 5, 3);
    this.group.add(fill);

    // Emergency indicators.
    for (const z of [-6.5, 6.5]) {
      this.box(
        0.5, 0.16, 0.5,
        31.45, 6.8, z,
        this.red
      );

      const light = new THREE.PointLight(
        0xff3030,
        5,
        4
      );

      light.position.set(31, 6.8, z);
      this.group.add(light);
      this.warningLights.push(light);
    }
  }

  update(delta: number): void {
    this.time += delta;

    // Animate all GLSL materials.
    for (const material of this.shaderMaterials) {
      material.uniforms.uTime.value = this.time;
    }

    // Rotate and gently float containment rings.
    for (let i = 0; i < this.energyRings.length; i++) {
      const ring = this.energyRings[i];

      ring.rotation.y +=
        delta * (i % 2 === 0 ? 0.45 : -0.55);

      ring.position.y =
        1.6 +
        i * 1.05 +
        Math.sin(this.time * 1.8 + i) * 0.08;
    }

    // Core energy pulse.
    this.energyLight.intensity =
      25 + Math.sin(this.time * 2.5) * 5;

    // Emergency light flicker.
    for (let i = 0; i < this.warningLights.length; i++) {
      this.warningLights[i].intensity =
        5 +
        Math.max(
          0,
          Math.sin(this.time * 3 + i * 1.8)
        ) * 4;
    }

    // Preserve floating power cell.
    this.powerCell.rotation.y += delta * 0.8;

    this.powerCell.position.y =
      8.15 + Math.sin(this.time * 2) * 0.06;

    this.experimentDetails.update(delta);
  }
}
