
import * as THREE from 'three';

export class ReactorEmergencyDetails {
  public group = new THREE.Group();

  private time = 0;
  private warningLights: THREE.PointLight[] = [];
  private warningMaterials: THREE.MeshStandardMaterial[] = [];
  private gauges: THREE.Group[] = [];
  private steamParticles?: THREE.Points;
  private steamPositions?: Float32Array;
  private steamSpeeds: number[] = [];

  private dark = new THREE.MeshStandardMaterial({
    color: 0x14212b,
    metalness: 0.6,
    roughness: 0.75
  });

  private metal = new THREE.MeshStandardMaterial({
    color: 0x394d5b,
    metalness: 0.7,
    roughness: 0.65
  });

  private steel = new THREE.MeshStandardMaterial({
    color: 0x8297a5,
    metalness: 0.8,
    roughness: 0.48
  });

  private copper = new THREE.MeshStandardMaterial({
    color: 0x88604a,
    metalness: 0.75,
    roughness: 0.58
  });

  private black = new THREE.MeshStandardMaterial({
    color: 0x0a1017,
    roughness: 0.95
  });

  private amber = new THREE.MeshStandardMaterial({
    color: 0xe3a24a,
    emissive: 0x9b470b,
    emissiveIntensity: 0.65
  });

  private red = new THREE.MeshStandardMaterial({
    color: 0xf04a3d,
    emissive: 0xc01a12,
    emissiveIntensity: 1.1
  });

  private cyan = new THREE.MeshStandardMaterial({
    color: 0x35c9ed,
    emissive: 0x0088bb,
    emissiveIntensity: 0.9
  });

  constructor() {
    this.group.name = 'ReactorEmergencyDetails';

    this.buildCoolantSystem();
    this.buildPressureGauges();
    this.buildEmergencyShutdownStation();
    this.buildMaintenanceDebris();
    this.buildWarningSignage();
    this.buildSteamLeak();
  }

  private box(
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material,
    parent: THREE.Object3D = this.group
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

    parent.add(mesh);
    return mesh;
  }

  private cylinder(
    radius: number,
    length: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material,
    axis: 'x' | 'y' | 'z' = 'y',
    parent: THREE.Object3D = this.group
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(
        radius,
        radius,
        length,
        16
      ),
      material
    );

    if (axis === 'x') mesh.rotation.z = Math.PI / 2;
    if (axis === 'z') mesh.rotation.x = Math.PI / 2;

    mesh.position.set(x, y, z);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.userData.solid = false;
    mesh.userData.gravitySurface = false;

    parent.add(mesh);
    return mesh;
  }

  private pipe(
    points: THREE.Vector3[],
    radius: number,
    material: THREE.Material
  ): void {
    const curve = new THREE.CatmullRomCurve3(points);

    const mesh = new THREE.Mesh(
      new THREE.TubeGeometry(
        curve,
        32,
        radius,
        10,
        false
      ),
      material
    );

    mesh.userData.solid = false;
    mesh.userData.gravitySurface = false;

    this.group.add(mesh);
  }

  // ==========================================
  // COOLANT SYSTEM
  // ==========================================

  private buildCoolantSystem(): void {
    // Damaged coolant manifolds mounted high
    // along the southern engineering wall.
    // Avoid the north, east and west doorways.

    for (const x of [-8, 8]) {
      // Main pressure manifold.
      this.cylinder(
        0.48, 3.4,
        x, 9.3, 14.9,
        this.dark,
        'x'
      );

      // Reinforced end caps.
      for (const dx of [-1.65, 1.65]) {
        this.cylinder(
          0.58, 0.16,
          x + dx, 9.3, 14.9,
          this.steel,
          'x'
        );
      }

      // Service panel below manifold.
      this.box(
        2.4, 1.4, 0.3,
        x, 7.7, 15.45,
        this.metal
      );

      // Cooling fins.
      for (let i = 0; i < 8; i++) {
        this.box(
          0.12, 0.9, 0.18,
          x - 0.95 + i * 0.27,
          7.7,
          15.68,
          this.steel
        );
      }

      // Warning status strip.
      const warning = this.red.clone();
      this.warningMaterials.push(warning);

      this.box(
        1.7, 0.12, 0.08,
        x, 8.55, 15.67,
        warning
      );
    }

    // High overhead coolant lines.
    for (const z of [13.7, 14.5]) {
      this.pipe([
        new THREE.Vector3(-12, 11.4, z),
        new THREE.Vector3(-8, 11.5, z),
        new THREE.Vector3(-3, 11.2, z),
        new THREE.Vector3(3, 11.2, z),
        new THREE.Vector3(8, 11.5, z),
        new THREE.Vector3(12, 11.4, z)
      ], 0.17, this.copper);
    }

    // Coupling rings along the pipework.
    for (const x of [-11, -6, 0, 6, 11]) {
      for (const z of [13.7, 14.5]) {
        this.cylinder(
          0.25, 0.2,
          x, 11.35, z,
          this.steel,
          'x'
        );
      }
    }

    // Broken pipe section near the southeast
    // corner, well away from the central reactor.
    this.pipe([
      new THREE.Vector3(12.5, 10.8, 13.9),
      new THREE.Vector3(13.5, 10.2, 13.9),
      new THREE.Vector3(14.4, 9.1, 13.9)
    ], 0.2, this.copper);

    this.cylinder(
      0.3, 0.14,
      14.4, 9.1, 13.9,
      this.steel,
      'y'
    );

    // Loose maintenance hatch.
    const hatch = this.box(
      1.4, 0.08, 0.8,
      14.2, 0.12, 10.2,
      this.metal
    );

    hatch.rotation.y = 0.45;
    hatch.rotation.z = 0.08;
  }

  // ==========================================
  // PRESSURE GAUGES
  // ==========================================

  private buildPressureGauges(): void {
    for (const x of [-8, 8]) {
      const gauge = new THREE.Group();

      gauge.position.set(x, 9.3, 15.55);
      this.group.add(gauge);

      // Circular gauge body.
      this.cylinder(
        0.52, 0.16,
        0, 0, 0,
        this.steel,
        'z',
        gauge
      );

      // Dark gauge face.
      this.cylinder(
        0.43, 0.025,
        0, 0, 0.1,
        this.black,
        'z',
        gauge
      );

      // Colored warning sectors.
      for (let i = 0; i < 9; i++) {
        const angle =
          Math.PI * 0.2 + i * Math.PI * 0.075;

        const tick = this.box(
          0.035, 0.12, 0.025,
          Math.cos(angle) * 0.31,
          Math.sin(angle) * 0.31,
          0.125,
          i > 5 ? this.red : this.amber,
          gauge
        );

        tick.rotation.z = angle - Math.PI / 2;
      }

      // Animated needle.
      const needle = new THREE.Group();
      needle.position.z = 0.15;

      this.box(
        0.035, 0.31, 0.035,
        0, 0.13, 0,
        this.red,
        needle
      );

      this.cylinder(
        0.07, 0.06,
        0, 0, 0.02,
        this.steel,
        'z',
        needle
      );

      gauge.add(needle);
      this.gauges.push(needle);
    }
  }

  // ==========================================
  // EMERGENCY SHUTDOWN EQUIPMENT
  // ==========================================

  private buildEmergencyShutdownStation(): void {
    // Decorative wall-mounted emergency unit.
    // This does not add or replace a puzzle
    // interaction.

    const x = 0;
    const z = 15.55;

    this.box(
      2.5, 2.2, 0.35,
      x, 5.2, z,
      this.dark
    );

    this.box(
      2.2, 1.9, 0.08,
      x, 5.2, z - 0.23,
      this.metal
    );

    // Emergency shutdown indicator.
    this.box(
      1.8, 0.14, 0.07,
      x, 6.0, z - 0.3,
      this.red
    );

    // Recessed control panel.
    this.box(
      1.5, 0.65, 0.08,
      x, 5.35, z - 0.32,
      this.black
    );

    for (let i = 0; i < 5; i++) {
      this.box(
        0.16, 0.07, 0.04,
        -0.5 + i * 0.25,
        5.5,
        z - 0.38,
        i < 3 ? this.red : this.amber
      );
    }

    // Large emergency button.
    this.cylinder(
      0.24, 0.12,
      0, 4.65, z - 0.38,
      this.red,
      'z'
    );

    // Protective side brackets.
    for (const dx of [-1.18, 1.18]) {
      this.box(
        0.12, 2.25, 0.4,
        dx, 5.2, z,
        this.steel
      );
    }
  }

  // ==========================================
  // ABANDONED MAINTENANCE EQUIPMENT
  // ==========================================

  private buildMaintenanceDebris(): void {
    // Scattered tools near the southern wall.
    const originX = -3.5;
    const originZ = 12.3;

    for (let i = 0; i < 12; i++) {
      const x =
        originX + Math.sin(i * 2.3) * 1.2;

      const z =
        originZ + Math.cos(i * 1.7) * 0.8;

      const fragment = this.box(
        0.16 + (i % 3) * 0.08,
        0.04,
        0.1,
        x, 0.07, z,
        i % 3 === 0 ? this.copper : this.steel
      );

      fragment.rotation.y = i * 0.65;
    }

    // Abandoned portable diagnostic case.
    this.box(
      1.05, 0.55, 0.65,
      3.2, 0.3, 12.8,
      this.dark
    );

    this.box(
      0.75, 0.06, 0.1,
      3.2, 0.6, 12.8,
      this.steel
    );

    this.box(
      0.6, 0.07, 0.04,
      3.2, 0.4, 13.15,
      this.amber
    );

    // Discarded metal access panel.
    const panel = this.box(
      1.8, 0.07, 0.85,
      -10.1, 0.12, 12.2,
      this.metal
    );

    panel.rotation.y = -0.35;

    for (let i = 0; i < 5; i++) {
      this.box(
        1.4, 0.025, 0.045,
        -10.1, 0.17,
        11.95 + i * 0.13,
        this.steel
      ).rotation.y = -0.35;
    }
  }

  // ==========================================
  // REACTOR WARNING SIGNAGE
  // ==========================================

  private createSign(): THREE.Mesh {
    const canvas = document.createElement('canvas');

    canvas.width = 1024;
    canvas.height = 256;

    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('Canvas context unavailable');
    }

    ctx.fillStyle = '#08111a';
    ctx.fillRect(0, 0, 1024, 256);

    ctx.strokeStyle = '#b43227';
    ctx.lineWidth = 12;
    ctx.strokeRect(12, 12, 1000, 232);

    ctx.fillStyle = '#f04c3e';
    ctx.fillRect(30, 28, 18, 200);

    ctx.font = 'bold 66px monospace';
    ctx.fillStyle = '#f3e4de';
    ctx.fillText(
      'REACTOR CRITICAL',
      82, 110, 870
    );

    ctx.font = '30px monospace';
    ctx.fillStyle = '#ff9869';
    ctx.fillText(
      'COOLANT PRESSURE FAILURE',
      82, 170, 870
    );

    ctx.font = '21px monospace';
    ctx.fillStyle = '#93a6b0';
    ctx.fillText(
      'AETHER-7 / ENGINEERING',
      82, 215, 870
    );

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    const material = new THREE.MeshBasicMaterial({
      map: texture,
      side: THREE.DoubleSide,
      toneMapped: true
    });

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 1.05),
      material
    );

    sign.userData.solid = false;
    sign.userData.gravitySurface = false;

    return sign;
  }

  private buildWarningSignage(): void {
    const sign = this.createSign();

    // Facing inward from the south wall.
    sign.position.set(0, 9.5, 15.68);
    sign.rotation.y = Math.PI;

    this.group.add(sign);

    // High-mounted warning beacons.
    for (const x of [-5.5, 5.5]) {
      const material = this.red.clone();
      this.warningMaterials.push(material);

      this.box(
        0.55, 0.2, 0.4,
        x, 10.5, 15.3,
        material
      );

      const light = new THREE.PointLight(
        0xff3322,
        3,
        4
      );

      light.position.set(x, 10.3, 15.0);
      this.group.add(light);
      this.warningLights.push(light);
    }
  }

  // ==========================================
  // ANIMATED COOLANT STEAM
  // ==========================================

  private buildSteamLeak(): void {
    const count = 85;

    const positions = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const t = i / count;

      positions[i * 3] =
        14.4 + Math.sin(i * 3.7) * 0.12;

      positions[i * 3 + 1] =
        9.1 - t * 3.5;

      positions[i * 3 + 2] =
        13.9 + Math.cos(i * 2.9) * 0.12;

      this.steamSpeeds.push(
        0.6 + (i % 7) * 0.1
      );
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(
        positions,
        3
      )
    );

    const material = new THREE.PointsMaterial({
      color: 0xa4c7d2,
      size: 0.13,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      sizeAttenuation: true
    });

    this.steamParticles = new THREE.Points(
      geometry,
      material
    );

    this.steamParticles.frustumCulled = false;
    this.steamParticles.userData.solid = false;
    this.steamParticles.userData.gravitySurface = false;

    this.steamPositions = positions;
    this.group.add(this.steamParticles);
  }

  private updateSteam(delta: number): void {
    if (!this.steamParticles || !this.steamPositions) {
      return;
    }

    const positions = this.steamPositions;

    for (let i = 0; i < this.steamSpeeds.length; i++) {
      const index = i * 3;

      positions[index + 1] -=
        delta * this.steamSpeeds[i];

      // Turbulence.
      positions[index] +=
        Math.sin(this.time * 2 + i) *
        delta * 0.09;

      positions[index + 2] +=
        Math.cos(this.time * 1.8 + i) *
        delta * 0.07;

      if (positions[index + 1] < 5.6) {
        positions[index] =
          14.4 + Math.sin(i * 3.7) * 0.12;

        positions[index + 1] = 9.1;

        positions[index + 2] =
          13.9 + Math.cos(i * 2.9) * 0.12;
      }
    }

    const attribute =
      this.steamParticles.geometry.getAttribute(
        'position'
      ) as THREE.BufferAttribute;

    attribute.needsUpdate = true;
  }

  // ==========================================
  // UPDATE
  // ==========================================

  update(delta: number): void {
    this.time += delta;

    // Reactor pressure gauges oscillate
    // unpredictably during containment failure.
    for (let i = 0; i < this.gauges.length; i++) {
      const needle = this.gauges[i];

      needle.rotation.z =
        -0.6 +
        Math.sin(this.time * 1.8 + i * 1.5) *
        0.65 +
        Math.sin(this.time * 5.2 + i) *
        0.08;
    }

    // Emergency indicator flicker.
    for (let i = 0; i < this.warningMaterials.length; i++) {
      const material = this.warningMaterials[i];

      material.emissiveIntensity =
        0.7 +
        Math.max(
          0,
          Math.sin(this.time * 3.5 + i * 1.7)
        ) * 1.3;
    }

    for (let i = 0; i < this.warningLights.length; i++) {
      this.warningLights[i].intensity =
        2 +
        Math.max(
          0,
          Math.sin(this.time * 3.5 + i * 2)
        ) * 3;
    }

    this.updateSteam(delta);
  }
}
