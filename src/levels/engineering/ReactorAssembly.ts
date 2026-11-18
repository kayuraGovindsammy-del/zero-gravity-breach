
import * as THREE from 'three';

export class ReactorAssembly {
  public group = new THREE.Group();

  private time = 0;

  private plasmaMaterial: THREE.ShaderMaterial;
  private reactorLight: THREE.PointLight;

  private rings: THREE.Group[] = [];
  private energyStrips: THREE.MeshStandardMaterial[] = [];

  private metal = new THREE.MeshStandardMaterial({
    color: 0x34495b,
    metalness: 0.72,
    roughness: 0.48
  });

  private darkMetal = new THREE.MeshStandardMaterial({
    color: 0x142330,
    metalness: 0.6,
    roughness: 0.62
  });

  private steel = new THREE.MeshStandardMaterial({
    color: 0x708b9b,
    metalness: 0.75,
    roughness: 0.44
  });

  private cyan = new THREE.MeshStandardMaterial({
    color: 0x27b8e5,
    emissive: 0x007cbb,
    emissiveIntensity: 1.5,
    metalness: 0.3,
    roughness: 0.4
  });

  private amber = new THREE.MeshStandardMaterial({
    color: 0xf58d32,
    emissive: 0xa84b0a,
    emissiveIntensity: 1.2
  });

  constructor() {
    // Preserve the original reactor position.
    this.group.position.set(0, 0, 1);
    this.group.name = 'EngineeringReactor';

    this.plasmaMaterial = this.createPlasmaShader();

    this.buildBase();
    this.buildPlasmaCore();
    this.buildContainmentRings();
    this.buildSupportStructure();
    this.buildEnergyConduits();
    this.buildLighting();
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
    height: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material,
    solid = false
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(
        radius,
        radius,
        height,
        32
      ),
      material
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.solid = solid;

    this.group.add(mesh);
    return mesh;
  }

  private createPlasmaShader(): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 1 }
      },

      vertexShader: `
        varying vec3 vPosition;
        varying vec3 vNormal;

        void main() {
          vPosition = position;
          vNormal = normalize(normalMatrix * normal);

          gl_Position =
            projectionMatrix *
            modelViewMatrix *
            vec4(position, 1.0);
        }
      `,

      fragmentShader: `
        uniform float uTime;
        uniform float uIntensity;

        varying vec3 vPosition;
        varying vec3 vNormal;

        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;

          return fract(
            p.x * p.y * p.z *
            (p.x + p.y + p.z)
          );
        }

        float noise3D(vec3 p) {
          vec3 i = floor(p);
          vec3 f = fract(p);

          f = f * f * (3.0 - 2.0 * f);

          float a = hash(i);
          float b = hash(i + vec3(1.0, 0.0, 0.0));
          float c = hash(i + vec3(0.0, 1.0, 0.0));
          float d = hash(i + vec3(1.0, 1.0, 0.0));

          float e = hash(i + vec3(0.0, 0.0, 1.0));
          float g = hash(i + vec3(1.0, 0.0, 1.0));
          float h = hash(i + vec3(0.0, 1.0, 1.0));
          float j = hash(i + vec3(1.0, 1.0, 1.0));

          return mix(
            mix(
              mix(a, b, f.x),
              mix(c, d, f.x),
              f.y
            ),
            mix(
              mix(e, g, f.x),
              mix(h, j, f.x),
              f.y
            ),
            f.z
          );
        }

        float fbm(vec3 p) {
          float value = 0.0;
          float amplitude = 0.5;

          for (int i = 0; i < 4; i++) {
            value += amplitude * noise3D(p);

            p *= 2.05;
            amplitude *= 0.5;
          }

          return value;
        }

        void main() {
          float t = uTime;

          // Cylindrical coordinates create twisting plasma.
          float angle = atan(vPosition.z, vPosition.x);
          float height = vPosition.y;

          float twist =
            angle * 3.0 +
            height * 1.2 -
            t * 1.6;

          vec3 flow = vec3(
            cos(twist),
            height * 0.65 - t * 0.7,
            sin(twist)
          );

          float turbulence = fbm(flow * 1.8);

          float secondary = fbm(
            vec3(
              angle * 2.0,
              height * 0.9 + t * 0.5,
              turbulence * 3.0
            )
          );

          float energy = smoothstep(
            0.32,
            0.8,
            turbulence * 0.7 +
            secondary * 0.5
          );

          // Bright plasma streams.
          float streams = pow(
            abs(sin(
              twist * 2.5 +
              turbulence * 6.0
            )),
            7.0
          );

          // Vertical electrical pulses.
          float pulse = pow(
            max(
              0.0,
              sin(height * 4.0 - t * 4.5)
            ),
            8.0
          );

          vec3 deepBlue = vec3(0.005, 0.05, 0.18);
          vec3 electricBlue = vec3(0.0, 0.42, 1.2);
          vec3 cyan = vec3(0.08, 1.15, 1.7);
          vec3 white = vec3(0.65, 1.6, 2.0);

          vec3 color = mix(
            deepBlue,
            electricBlue,
            energy
          );

          color = mix(
            color,
            cyan,
            streams * 0.8
          );

          color = mix(
            color,
            white,
            pulse * streams * 0.65
          );

          // Slow reactor heartbeat.
          float heartbeat =
            0.88 + 0.12 * sin(t * 2.0);

          color *= heartbeat * uIntensity;

          // Preserve a bright central energy appearance.
          color += cyan * 0.12;

          gl_FragColor = vec4(color, 1.0);
        }
      `,

      side: THREE.DoubleSide,
      toneMapped: false
    });
  }

  private buildBase() {
    // Heavy lower foundation.
    this.cylinder(
      3.1, 0.65,
      0, 0.35, 0,
      this.darkMetal,
      true
    );

    this.cylinder(
      2.85, 0.18,
      0, 0.76, 0,
      this.steel
    );

    // Upper containment housing.
    this.cylinder(
      3.1, 0.7,
      0, 10.65, 0,
      this.darkMetal,
      true
    );

    this.cylinder(
      2.85, 0.2,
      0, 10.2, 0,
      this.steel
    );

    // Decorative segmented armour.
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;

      const x = Math.cos(angle) * 2.8;
      const z = Math.sin(angle) * 2.8;

      const plate = this.box(
        0.65, 0.4, 0.25,
        x, 0.7, z,
        this.metal
      );

      plate.rotation.y = -angle;

      const upper = this.box(
        0.65, 0.4, 0.25,
        x, 10.3, z,
        this.metal
      );

      upper.rotation.y = -angle;
    }
  }

  private buildPlasmaCore() {
    // Animated main plasma cylinder.
    const core = this.cylinder(
      1.15, 8.8,
      0, 5.5, 0,
      this.plasmaMaterial,
      true
    );

    core.name = 'AnimatedPlasmaCore';
    core.castShadow = false;

    // Inner bright energy filament.
    const innerMaterial =
      new THREE.MeshBasicMaterial({
        color: 0x28d9ff,
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false
      });

    const inner = this.cylinder(
      0.32, 8.6,
      0, 5.5, 0,
      innerMaterial
    );

    inner.name = 'InnerEnergyFilament';
    inner.castShadow = false;

    // Energy collars at the ends.
    for (const y of [1.05, 9.95]) {
      this.cylinder(
        1.45, 0.3,
        0, y, 0,
        this.steel
      );

      this.cylinder(
        1.3, 0.08,
        0, y + 0.2, 0,
        this.cyan
      );
    }
  }

  private buildContainmentRings() {
    const ringHeights = [
      2.0, 3.7, 5.5, 7.3, 9.0
    ];

    ringHeights.forEach((height, index) => {
      const assembly = new THREE.Group();
      assembly.position.y = height;

      // Main magnetic ring.
      const outer = new THREE.Mesh(
        new THREE.TorusGeometry(
          2.25,
          0.17,
          12,
          64
        ),
        this.steel
      );

      outer.rotation.x = Math.PI / 2;
      assembly.add(outer);

      // Illuminated inner ring.
      const glow = new THREE.Mesh(
        new THREE.TorusGeometry(
          2.05,
          0.055,
          8,
          64
        ),
        this.cyan
      );

      glow.rotation.x = Math.PI / 2;
      assembly.add(glow);

      // Rotating magnetic segments.
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;

        const segment = new THREE.Mesh(
          new THREE.BoxGeometry(
            0.65, 0.22, 0.3
          ),
          i % 2 === 0
            ? this.darkMetal
            : this.metal
        );

        segment.position.set(
          Math.cos(a) * 2.25,
          0,
          Math.sin(a) * 2.25
        );

        segment.rotation.y = -a;
        assembly.add(segment);
      }

      // Small tilt gives the magnetic field motion.
      assembly.rotation.z =
        index % 2 === 0 ? 0.08 : -0.08;

      this.group.add(assembly);
      this.rings.push(assembly);
    });
  }

  private buildSupportStructure() {
    // Eight structural supports.
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;

      const x = Math.cos(angle) * 2.75;
      const z = Math.sin(angle) * 2.75;

      this.cylinder(
        0.17, 9.5,
        x, 5.5, z,
        this.metal,
        true
      );

      // Illuminated support indicators.
      for (const y of [2.5, 5.5, 8.5]) {
        this.box(
          0.12, 0.35, 0.12,
          x, y, z,
          i % 2 === 0 ? this.cyan : this.amber
        );
      }
    }

    // Cross braces.
    for (const y of [1.3, 9.7]) {
      for (let i = 0; i < 4; i++) {
        const angle = i * Math.PI / 2;

        const brace = this.box(
          2.5, 0.18, 0.18,
          Math.cos(angle) * 1.9,
          y,
          Math.sin(angle) * 1.9,
          this.steel
        );

        brace.rotation.y = -angle;
      }
    }
  }

  private buildEnergyConduits() {
    // Four power conduits leaving the reactor base.
    for (let i = 0; i < 4; i++) {
      const angle = i * Math.PI / 2;

      const x = Math.cos(angle) * 3.65;
      const z = Math.sin(angle) * 3.65;

      const conduit = this.box(
        2.0, 0.35, 0.65,
        x, 0.28, z,
        this.darkMetal
      );

      conduit.rotation.y = -angle;

      const energyMaterial =
        new THREE.MeshStandardMaterial({
          color: 0x22baff,
          emissive: 0x008ad6,
          emissiveIntensity: 1.6,
          metalness: 0.2,
          roughness: 0.35
        });

      const strip = this.box(
        1.75, 0.06, 0.15,
        x, 0.49, z,
        energyMaterial
      );

      strip.rotation.y = -angle;

      this.energyStrips.push(energyMaterial);
    }
  }

  private buildLighting() {
    // Main reactor illumination.
    this.reactorLight = new THREE.PointLight(
      0x18aaff,
      100,
      17,
      2
    );

    this.reactorLight.position.set(0, 5.5, 0);
    this.group.add(this.reactorLight);

    // Small secondary lights, avoiding excessive glare.
    for (const y of [2.2, 8.8]) {
      const light = new THREE.PointLight(
        0x00bfff,
        14,
        6,
        2
      );

      light.position.set(0, y, 0);
      this.group.add(light);
    }
  }

  update(dt: number): void {
    this.time += dt;

    // Animate the GLSL plasma.
    this.plasmaMaterial.uniforms.uTime.value =
      this.time;

    const pulse =
      1 + Math.sin(this.time * 2) * 0.08;

    this.plasmaMaterial.uniforms.uIntensity.value =
      pulse;

    // Reactor illumination follows the pulse.
    this.reactorLight.intensity =
      100 + Math.sin(this.time * 2) * 12;

    // Magnetic ring movement.
    this.rings.forEach((ring, index) => {
      ring.rotation.y +=
        dt * (index % 2 === 0 ? 0.18 : -0.18);

      ring.rotation.z =
        Math.sin(this.time * 0.65 + index) * 0.08;
    });

    // Energy conduit pulses.
    this.energyStrips.forEach((material, index) => {
      material.emissiveIntensity =
        1.4 +
        Math.sin(this.time * 2.5 - index * 0.6) *
        0.35;
    });
  }
}
