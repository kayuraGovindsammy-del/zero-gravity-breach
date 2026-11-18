
import * as THREE from 'three';

type SparkEmitter = {
  group: THREE.Group;
  particles: THREE.Points;
  positions: Float32Array;
  velocities: Float32Array;
  origin: THREE.Vector3;
  light: THREE.PointLight;
  arcs: THREE.Line[];
  phase: number;
  active: boolean;
  lastBurst: number;
};

type SteamEmitter = {
  particles: THREE.Points;
  positions: Float32Array;
  origin: THREE.Vector3;
  direction: THREE.Vector3;
  phase: number;
};

export class EnvironmentalDamage {
  public group = new THREE.Group();

  private time = 0;

  private sparks: SparkEmitter[] = [];
  private steam: SteamEmitter[] = [];

  private darkMetal = new THREE.MeshStandardMaterial({
    color: 0x1a242e,
    metalness: 0.5,
    roughness: 0.82
  });

  private damagedMetal = new THREE.MeshStandardMaterial({
    color: 0x35414c,
    metalness: 0.55,
    roughness: 0.72
  });

  private exposedMetal = new THREE.MeshStandardMaterial({
    color: 0x78848c,
    metalness: 0.65,
    roughness: 0.58
  });

  private burntMetal = new THREE.MeshStandardMaterial({
    color: 0x0b1016,
    metalness: 0.3,
    roughness: 0.95
  });

  private cableMaterial = new THREE.MeshStandardMaterial({
    color: 0x0b1119,
    metalness: 0.2,
    roughness: 0.9
  });

  private copper = new THREE.MeshStandardMaterial({
    color: 0xa36b42,
    metalness: 0.55,
    roughness: 0.65
  });

  private warning = new THREE.MeshStandardMaterial({
    color: 0xd65b2e,
    emissive: 0x8f230b,
    emissiveIntensity: 0.9
  });

  constructor() {
    this.group.name = 'EnvironmentalDamage';

    this.buildEngineeringDamage();
    this.buildStorageDamage();
    this.buildControlRoomDamage();
    this.buildLaboratoryDamage();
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
        12
      ),
      material
    );

    if (axis === 'x') mesh.rotation.z = Math.PI / 2;
    if (axis === 'z') mesh.rotation.x = Math.PI / 2;

    mesh.position.set(x, y, z);
    mesh.userData.solid = false;

    this.group.add(mesh);
    return mesh;
  }

  private cable(
    points: THREE.Vector3[],
    radius = 0.065,
    material: THREE.Material = this.cableMaterial
  ): void {
    const curve = new THREE.CatmullRomCurve3(points);

    const mesh = new THREE.Mesh(
      new THREE.TubeGeometry(
        curve,
        32,
        radius,
        8,
        false
      ),
      material
    );

    mesh.castShadow = false;
    mesh.userData.solid = false;

    this.group.add(mesh);
  }

  private damagedPanel(
    x: number,
    y: number,
    z: number,
    rotationY = 0
  ): void {
    const panel = new THREE.Group();

    // Burnt wall cavity.
    const cavity = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 3.0, 0.16),
      this.burntMetal
    );

    panel.add(cavity);

    // Outer damaged frame.
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(
          0.12, 3.0, 0.22
        ),
        this.exposedMetal
      );

      rail.position.set(side * 1.18, 0, 0.08);
      panel.add(rail);
    }

    // Exposed internal machinery.
    for (let i = 0; i < 7; i++) {
      const rib = new THREE.Mesh(
        new THREE.BoxGeometry(
          1.9, 0.07, 0.12
        ),
        this.damagedMetal
      );

      rib.position.set(
        0,
        -1.1 + i * 0.36,
        0.14
      );

      panel.add(rib);
    }

    // Large displaced outer cover.
    const cover = new THREE.Mesh(
      new THREE.BoxGeometry(
        2.0, 2.5, 0.09
      ),
      this.damagedMetal
    );

    cover.position.set(-0.55, -0.1, 0.32);
    cover.rotation.z = -0.2;
    cover.rotation.y = -0.35;

    panel.add(cover);

    // Exposed wiring.
    for (let i = 0; i < 4; i++) {
      const points = [
        new THREE.Vector3(
          -0.6 + i * 0.35, 1.0, 0.22
        ),
        new THREE.Vector3(
          -0.5 + i * 0.3, 0.3, 0.38
        ),
        new THREE.Vector3(
          -0.4 + i * 0.3, -0.5, 0.3
        )
      ];

      const curve = new THREE.CatmullRomCurve3(points);

      const wire = new THREE.Mesh(
        new THREE.TubeGeometry(
          curve, 12, 0.025, 6, false
        ),
        i % 2 === 0
          ? this.copper
          : this.cableMaterial
      );

      panel.add(wire);
    }

    // Warning light.
    const indicator = new THREE.Mesh(
      new THREE.BoxGeometry(
        0.35, 0.12, 0.08
      ),
      this.warning
    );

    indicator.position.set(0.8, 1.25, 0.23);
    panel.add(indicator);

    panel.position.set(x, y, z);
    panel.rotation.y = rotationY;

    panel.traverse(object => {
      object.userData.solid = false;
    });

    this.group.add(panel);
  }

  private debris(
    x: number,
    z: number,
    count = 12
  ): void {
    for (let i = 0; i < count; i++) {
      const size =
        0.14 + Math.random() * 0.4;

      const mesh = this.box(
        size,
        0.05 + Math.random() * 0.12,
        size * (0.5 + Math.random()),
        x + (Math.random() - 0.5) * 2.7,
        0.09,
        z + (Math.random() - 0.5) * 2.7,
        i % 3 === 0
          ? this.exposedMetal
          : this.damagedMetal
      );

      mesh.rotation.y = Math.random() * Math.PI;
      mesh.rotation.z =
        (Math.random() - 0.5) * 0.2;
    }
  }

  private addSparks(
    x: number,
    y: number,
    z: number,
    phase: number
  ): void {
    const group = new THREE.Group();
    this.group.add(group);

    const count = 75;

    const positions = new Float32Array(
      count * 3
    );

    const velocities = new Float32Array(
      count * 3
    );

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(
        positions, 3
      )
    );

    const material = new THREE.PointsMaterial({
      color: 0xaeeaff,
      size: 0.11,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true
    });

    const particles = new THREE.Points(
      geometry,
      material
    );

    particles.frustumCulled = false;
    particles.userData.solid = false;
    group.add(particles);

    const arcMaterial = new THREE.LineBasicMaterial({
      color: 0x8cddff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const arcs: THREE.Line[] = [];

    for (let i = 0; i < 5; i++) {
      const arc = new THREE.Line(
        new THREE.BufferGeometry(),
        arcMaterial
      );

      arc.frustumCulled = false;
      arc.visible = false;

      group.add(arc);
      arcs.push(arc);
    }

    const light = new THREE.PointLight(
      0x7adfff,
      0,
      7,
      2
    );

    light.position.set(x, y, z);
    group.add(light);

    const origin = new THREE.Vector3(x, y, z);

    this.sparks.push({
      group,
      particles,
      positions,
      velocities,
      origin,
      light,
      arcs,
      phase,
      active: false,
      lastBurst: -1
    });
  }

  private addSteam(
    x: number,
    y: number,
    z: number,
    direction: THREE.Vector3,
    phase: number
  ): void {
    const count = 120;

    const positions = new Float32Array(
      count * 3
    );

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(
        positions,
        3
      )
    );

    const material = new THREE.PointsMaterial({
      color: 0xc1cdd5,
      size: 0.48,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      sizeAttenuation: true
    });

    const particles = new THREE.Points(
      geometry,
      material
    );

    particles.frustumCulled = false;
    particles.userData.solid = false;

    this.group.add(particles);

    this.steam.push({
      particles,
      positions,
      origin: new THREE.Vector3(x, y, z),
      direction: direction.clone().normalize(),
      phase
    });
  }

  private brokenPipe(
    x: number,
    y: number,
    z: number,
    axis: 'x' | 'z'
  ): void {
    this.cylinder(
      0.23,
      2.8,
      x, y, z,
      this.exposedMetal,
      axis
    );

    // Pipe collars.
    for (const offset of [-1.0, 1.0]) {
      this.cylinder(
        0.29,
        0.15,
        axis === 'x' ? x + offset : x,
        y,
        axis === 'z' ? z + offset : z,
        this.darkMetal,
        axis
      );
    }

    // Rupture marker.
    this.box(
      0.45, 0.08, 0.45,
      x, y - 0.23, z,
      this.burntMetal
    );
  }

  private buildEngineeringDamage(): void {
    // Large failed junction panel.
    this.damagedPanel(
      -17.55, 4.5, 8,
      Math.PI / 2
    );

    this.addSparks(
      -17.05, 4.6, 8,
      0.4
    );

    this.debris(-15.9, 8, 16);

    // Heavy hanging cable bundle.
    for (let i = 0; i < 5; i++) {
      this.cable([
        new THREE.Vector3(
          -11 + i * 0.16, 12.7, -8
        ),
        new THREE.Vector3(
          -10.6 + i * 0.13, 10.8, -8.2
        ),
        new THREE.Vector3(
          -10.1 + i * 0.12, 8.7, -8.6
        ),
        new THREE.Vector3(
          -9.5 + i * 0.12, 9.2, -9
        )
      ], i === 0 ? 0.09 : 0.055);
    }

    // Major cooling pipe failure.
    this.brokenPipe(
      -13.9, 10.5, 5,
      'z'
    );

    this.addSteam(
      -13.9, 10.3, 5,
      new THREE.Vector3(0.2, -1, 0.3),
      1.5
    );

    // Damaged floor hatch.
    const hatch = this.box(
      2.5, 0.08, 1.8,
      10.5, 0.09, -8,
      this.damagedMetal
    );

    hatch.rotation.y = 0.18;
    this.debris(10.5, -8, 12);
  }

  private buildStorageDamage(): void {
    this.damagedPanel(
      -31.65, 4.5, -1.5,
      Math.PI / 2
    );

    this.addSparks(
      -31.1, 4.7, -1.5,
      2.8
    );

    // Hanging cargo bay wiring.
    for (let i = 0; i < 3; i++) {
      this.cable([
        new THREE.Vector3(
          -28 + i * 0.18, 8.5, -4
        ),
        new THREE.Vector3(
          -27.7 + i * 0.15, 7.1, -3.8
        ),
        new THREE.Vector3(
          -27.2 + i * 0.12, 5.7, -3.5
        ),
        new THREE.Vector3(
          -26.6 + i * 0.12, 6.3, -3.1
        )
      ], 0.06);
    }

    this.brokenPipe(
      -29, 7.8, 5.5,
      'x'
    );

    this.addSteam(
      -29, 7.6, 5.5,
      new THREE.Vector3(0.3, -1, 0),
      3.1
    );

    this.debris(-30.5, -6, 12);
  }

  private buildControlRoomDamage(): void {
    this.damagedPanel(
      -7.65, 4.8, -25,
      Math.PI / 2
    );

    this.addSparks(
      -7.1, 5, -25,
      4.6
    );

    for (let i = 0; i < 3; i++) {
      this.cable([
        new THREE.Vector3(
          -4.5 + i * 0.2, 8.6, -25
        ),
        new THREE.Vector3(
          -4.2 + i * 0.2, 7.2, -24.8
        ),
        new THREE.Vector3(
          -3.8 + i * 0.2, 5.9, -24.6
        ),
        new THREE.Vector3(
          -3.3 + i * 0.2, 6.4, -24.4
        )
      ], 0.05);
    }

    this.debris(-6.5, -27, 9);
  }

  private buildLaboratoryDamage(): void {
    this.damagedPanel(
      28, 4.8, -7.65,
      0
    );

    this.addSparks(
      28, 5, -7.1,
      6.3
    );

    this.brokenPipe(
      30.5, 7.5, -4.8,
      'z'
    );

    this.addSteam(
      30.5, 7.3, -4.8,
      new THREE.Vector3(-0.2, -1, 0.2),
      5.2
    );

    for (let i = 0; i < 3; i++) {
      this.cable([
        new THREE.Vector3(
          24 + i * 0.15, 8.5, -5
        ),
        new THREE.Vector3(
          24.2 + i * 0.15, 7.2, -4.8
        ),
        new THREE.Vector3(
          24.5 + i * 0.15, 5.8, -4.6
        ),
        new THREE.Vector3(
          24.8 + i * 0.15, 6.4, -4.3
        )
      ], 0.055);
    }

    this.debris(30.5, -6, 10);
  }

  update(delta: number): void {
    this.time += delta;

    this.updateSparks();
    this.updateSteam();
  }

  private updateSparks(): void {
    for (const emitter of this.sparks) {
      const cycle =
        (this.time + emitter.phase) % 8;

      const active =
        cycle < 0.3 ||
        (cycle > 0.48 && cycle < 0.62);

      emitter.particles.visible = active;

      emitter.light.intensity =
        active
          ? 12 + Math.random() * 12
          : 0;

      if (!active) {
        for (const arc of emitter.arcs) {
          arc.visible = false;
        }

        emitter.active = false;
        continue;
      }

      // Reset particle velocities at burst start.
      if (!emitter.active) {
        for (
          let i = 0;
          i < emitter.velocities.length;
          i += 3
        ) {
          emitter.velocities[i] =
            (Math.random() - 0.5) * 5;

          emitter.velocities[i + 1] =
            (Math.random() - 0.5) * 5;

          emitter.velocities[i + 2] =
            (Math.random() - 0.5) * 5;
        }

        emitter.active = true;
      }

      const positions = emitter.positions;
      const origin = emitter.origin;

      for (let i = 0; i < positions.length / 3; i++) {
        const index = i * 3;

        const angle =
          i * 2.39996 + this.time * 9;

        const spread =
          0.2 + (i % 11) * 0.075;

        positions[index] =
          origin.x +
          Math.cos(angle) * spread;

        positions[index + 1] =
          origin.y +
          Math.sin(angle * 1.7) * spread;

        positions[index + 2] =
          origin.z +
          Math.sin(angle) * spread;
      }

      const attribute =
        emitter.particles.geometry.getAttribute(
          'position'
        ) as THREE.BufferAttribute;

      attribute.needsUpdate = true;

      // Branching electrical arc geometry.
      for (let i = 0; i < emitter.arcs.length; i++) {
        const arc = emitter.arcs[i];

        const points: THREE.Vector3[] = [];

        const direction = new THREE.Vector3(
          Math.cos(i * 2.4 + this.time),
          Math.sin(i * 1.7 + this.time),
          Math.sin(i * 2.1)
        ).normalize();

        const length =
          0.7 + Math.random() * 1.4;

        for (let j = 0; j < 7; j++) {
          const t = j / 6;

          const point = emitter.origin.clone()
            .addScaledVector(
              direction,
              t * length
            );

          point.x +=
            (Math.random() - 0.5) * 0.2;

          point.y +=
            (Math.random() - 0.5) * 0.2;

          point.z +=
            (Math.random() - 0.5) * 0.2;

          points.push(point);
        }

        arc.geometry.dispose();

        arc.geometry =
          new THREE.BufferGeometry()
            .setFromPoints(points);

        arc.visible = true;
      }
    }
  }

  private updateSteam(): void {
    for (const emitter of this.steam) {
      const positions = emitter.positions;
      const origin = emitter.origin;
      const direction = emitter.direction;

      const count = positions.length / 3;

      for (let i = 0; i < count; i++) {
        const index = i * 3;

        const life = (
          this.time * 0.22 +
          i / count +
          emitter.phase
        ) % 1;

        const distance = life * 3.3;

        const spread = life * 1.1;

        positions[index] =
          origin.x +
          direction.x * distance +
          Math.sin(i * 2.4 + this.time) *
          spread;

        positions[index + 1] =
          origin.y +
          direction.y * distance +
          Math.cos(i * 1.6 + this.time) *
          spread * 0.4;

        positions[index + 2] =
          origin.z +
          direction.z * distance +
          Math.cos(i * 2.1 + this.time) *
          spread;
      }

      const attribute =
        emitter.particles.geometry.getAttribute(
          'position'
        ) as THREE.BufferAttribute;

      attribute.needsUpdate = true;
    }
  }
}
