
import * as THREE from 'three';

type FloatingFragment = {
  mesh: THREE.Mesh;
  angle: number;
  radius: number;
  height: number;
  speed: number;
  phase: number;
};

type EnergyArc = {
  line: THREE.Line;
  material: THREE.LineBasicMaterial;
  phase: number;
};

export class GravityExperimentDetails {
  public group = new THREE.Group();

  private time = 0;

  private fragments: FloatingFragment[] = [];
  private arcs: EnergyArc[] = [];
  private warningLights: THREE.PointLight[] = [];

  private energyLight: THREE.PointLight;

  private dark = new THREE.MeshStandardMaterial({
    color: 0x101925,
    metalness: 0.55,
    roughness: 0.8
  });

  private metal = new THREE.MeshStandardMaterial({
    color: 0x405363,
    metalness: 0.7,
    roughness: 0.62
  });

  private steel = new THREE.MeshStandardMaterial({
    color: 0x8196a7,
    metalness: 0.78,
    roughness: 0.48
  });

  private violet = new THREE.MeshStandardMaterial({
    color: 0x9b6bff,
    emissive: 0x6731ff,
    emissiveIntensity: 1.25
  });

  private cyan = new THREE.MeshStandardMaterial({
    color: 0x35d9ff,
    emissive: 0x009dff,
    emissiveIntensity: 1.1
  });

  private red = new THREE.MeshStandardMaterial({
    color: 0xe94b53,
    emissive: 0xc91d2d,
    emissiveIntensity: 1.2
  });

  constructor() {
    this.group.name = 'GravityExperimentDetails';

    this.buildFloatingDebris();
    this.buildElectricalArcs();
    this.buildDamagedInstruments();
    this.buildWarningDisplays();
    this.buildContainmentDamage();

    this.energyLight = new THREE.PointLight(
      0x9560ff,
      5,
      5
    );

    this.energyLight.position.set(28, 3.5, 0);
    this.group.add(this.energyLight);
  }

  private box(
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      material
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = false;
    mesh.receiveShadow = true;

    mesh.userData.solid = false;
    mesh.userData.gravitySurface = false;

    this.group.add(mesh);
    return mesh;
  }

  // ------------------------------------------
  // Floating fragments around the experiment
  // ------------------------------------------

  private buildFloatingDebris(): void {
    const count = 22;

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const radius = 1.9 + (i % 5) * 0.22;
      const height = 2.1 + (i % 9) * 0.38;

      const size = 0.09 + (i % 4) * 0.045;

      const geometry = new THREE.IcosahedronGeometry(
        size,
        0
      );

      const material =
        i % 5 === 0 ? this.violet :
        i % 7 === 0 ? this.cyan :
        i % 2 === 0 ? this.steel :
        this.metal;

      const fragment = new THREE.Mesh(
        geometry,
        material
      );

      fragment.position.set(
        28 + Math.cos(angle) * radius,
        height,
        Math.sin(angle) * radius
      );

      fragment.userData.solid = false;
      fragment.userData.gravitySurface = false;

      this.group.add(fragment);

      this.fragments.push({
        mesh: fragment,
        angle,
        radius,
        height,
        speed: 0.16 + (i % 5) * 0.045,
        phase: i * 1.73
      });
    }
  }

  // ------------------------------------------
  // Electrical discharge between containment
  // components
  // ------------------------------------------

  private buildElectricalArcs(): void {
    for (let i = 0; i < 5; i++) {
      const geometry = new THREE.BufferGeometry();

      geometry.setAttribute(
        'position',
        new THREE.BufferAttribute(
          new Float32Array(12 * 3),
          3
        )
      );

      const material = new THREE.LineBasicMaterial({
        color: i % 2 === 0 ? 0x9e70ff : 0x4adfff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });

      const line = new THREE.Line(
        geometry,
        material
      );

      line.frustumCulled = false;
      line.userData.solid = false;
      line.userData.gravitySurface = false;

      this.group.add(line);

      this.arcs.push({
        line,
        material,
        phase: i * 1.9
      });
    }
  }

  private updateArcs(): void {
    for (let i = 0; i < this.arcs.length; i++) {
      const arc = this.arcs[i];

      const activity =
        Math.sin(this.time * 4.2 + arc.phase) *
        Math.sin(this.time * 1.7 + i);

      const active = activity > 0.28;

      arc.line.visible = active;

      if (!active) continue;

      const angle =
        this.time * 0.6 + i * Math.PI * 0.4;

      const start = new THREE.Vector3(
        28 + Math.cos(angle) * 0.65,
        2.1 + i * 0.6,
        Math.sin(angle) * 0.65
      );

      const end = new THREE.Vector3(
        28 + Math.cos(angle + 0.8) * 1.4,
        2.7 + i * 0.45,
        Math.sin(angle + 0.8) * 1.4
      );

      const positions =
        arc.line.geometry.getAttribute(
          'position'
        ) as THREE.BufferAttribute;

      for (let j = 0; j < 12; j++) {
        const t = j / 11;

        const x =
          THREE.MathUtils.lerp(start.x, end.x, t);

        const y =
          THREE.MathUtils.lerp(start.y, end.y, t);

        const z =
          THREE.MathUtils.lerp(start.z, end.z, t);

        const jitter =
          j === 0 || j === 11
            ? 0
            : 0.13;

        positions.setXYZ(
          j,
          x + Math.sin(
            this.time * 38 + j * 7.1 + i
          ) * jitter,
          y + Math.cos(
            this.time * 31 + j * 4.8
          ) * jitter,
          z + Math.sin(
            this.time * 43 + j * 5.3
          ) * jitter
        );
      }

      positions.needsUpdate = true;

      arc.material.opacity =
        0.3 + Math.max(0, activity) * 0.6;
    }
  }

  // ------------------------------------------
  // Damaged research equipment
  // ------------------------------------------

  private buildDamagedInstruments(): void {
    // Damaged diagnostic unit along the
    // northern laboratory wall.
    this.box(
      1.45, 1.8, 0.45,
      26.5, 3.5, -7.1,
      this.dark
    );

    const brokenPanel = this.box(
      1.15, 0.9, 0.08,
      26.5, 3.7, -6.81,
      this.metal
    );

    brokenPanel.rotation.z = -0.14;

    // Exposed internal components.
    for (let i = 0; i < 5; i++) {
      this.box(
        0.11, 0.4, 0.08,
        26.1 + i * 0.2,
        3.4,
        -6.74,
        i % 2 === 0 ? this.cyan : this.steel
      );
    }

    // Wall-mounted emergency indicators.
    for (const x of [25.9, 26.5, 27.1]) {
      this.box(
        0.3, 0.09, 0.08,
        x, 4.55, -6.78,
        this.red
      );
    }

    // Broken floor-mounted instrument casing,
    // kept away from the main entrance.
    const casing = this.box(
      0.9, 0.12, 0.55,
      29.7, 0.12, 3.1,
      this.metal
    );

    casing.rotation.y = 0.4;
    casing.rotation.z = 0.09;

    for (let i = 0; i < 7; i++) {
      const fragment = this.box(
        0.12 + (i % 3) * 0.06,
        0.035,
        0.1,
        29.4 + Math.sin(i * 2.2) * 0.6,
        0.06,
        3.2 + Math.cos(i * 1.8) * 0.5,
        i % 2 === 0 ? this.steel : this.dark
      );

      fragment.rotation.y = i * 0.7;
    }
  }

  // ------------------------------------------
  // Warning displays
  // ------------------------------------------

  private createWarningTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');

    canvas.width = 1024;
    canvas.height = 256;

    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('Canvas context unavailable');
    }

    ctx.fillStyle = '#0b1020';
    ctx.fillRect(0, 0, 1024, 256);

    ctx.strokeStyle = '#7434b8';
    ctx.lineWidth = 12;
    ctx.strokeRect(12, 12, 1000, 232);

    ctx.fillStyle = '#ff555f';
    ctx.fillRect(35, 35, 15, 185);

    ctx.font = 'bold 60px monospace';
    ctx.fillStyle = '#f0d9ff';
    ctx.fillText(
      'GRAVITY ANOMALY',
      80, 110, 870
    );

    ctx.font = '29px monospace';
    ctx.fillStyle = '#ff6677';
    ctx.fillText(
      'CONTAINMENT FIELD UNSTABLE',
      82, 169, 870
    );

    ctx.font = '20px monospace';
    ctx.fillStyle = '#9b9ab5';
    ctx.fillText(
      'AETHER-7 / EXPERIMENT G-07',
      82, 211, 870
    );

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    return texture;
  }

  private buildWarningDisplays(): void {
    const texture = this.createWarningTexture();

    const material = new THREE.MeshBasicMaterial({
      map: texture,
      side: THREE.DoubleSide,
      toneMapped: true
    });

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.8),
      material
    );

    sign.position.set(27.5, 6.9, 7.65);
    sign.rotation.y = Math.PI;

    sign.userData.solid = false;
    sign.userData.gravitySurface = false;

    this.group.add(sign);

    // Additional containment warning lamps.
    for (const z of [-2.8, 2.8]) {
      const lamp = this.box(
        0.45, 0.16, 0.3,
        30.5, 5.9, z,
        this.red
      );

      lamp.rotation.y = 0.1;

      const light = new THREE.PointLight(
        0xff3344,
        2.5,
        3.5
      );

      light.position.set(30.5, 5.8, z);

      this.group.add(light);
      this.warningLights.push(light);
    }
  }

  // ------------------------------------------
  // Containment structural damage
  // ------------------------------------------

  private buildContainmentDamage(): void {
    // External reinforcing brackets.
    for (const z of [-1.75, 1.75]) {
      this.box(
        0.5, 0.18, 0.45,
        28, 5.6, z,
        this.steel
      );

      this.box(
        0.14, 0.65, 0.16,
        28, 5.35, z,
        this.dark
      );
    }

    // Scorch marks using transparent planes.
    const scorchMaterial = new THREE.MeshBasicMaterial({
      color: 0x08060f,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    for (const x of [27.1, 28.5, 29.2]) {
      const scorch = new THREE.Mesh(
        new THREE.CircleGeometry(0.35, 20),
        scorchMaterial
      );

      scorch.rotation.x = -Math.PI / 2;
      scorch.scale.set(1.4, 0.7, 1);

      scorch.position.set(
        x,
        0.065,
        2.5
      );

      scorch.userData.solid = false;
      scorch.userData.gravitySurface = false;

      this.group.add(scorch);
    }
  }

  update(delta: number): void {
    this.time += delta;

    // Slowly orbit the floating fragments.
    for (const fragment of this.fragments) {
      fragment.angle += delta * fragment.speed;

      fragment.mesh.position.set(
        28 + Math.cos(fragment.angle) *
          fragment.radius,
        fragment.height +
          Math.sin(
            this.time * 1.5 + fragment.phase
          ) * 0.22,
        Math.sin(fragment.angle) *
          fragment.radius
      );

      fragment.mesh.rotation.x += delta * 0.45;
      fragment.mesh.rotation.y += delta * 0.7;
      fragment.mesh.rotation.z += delta * 0.25;
    }

    this.updateArcs();

    // Subtle electrical light pulse.
    this.energyLight.intensity =
      4 +
      Math.max(
        0,
        Math.sin(this.time * 3.8)
      ) * 4;

    for (let i = 0; i < this.warningLights.length; i++) {
      this.warningLights[i].intensity =
        1.5 +
        Math.max(
          0,
          Math.sin(this.time * 4 + i * 1.5)
        ) * 3;
    }
  }
}
