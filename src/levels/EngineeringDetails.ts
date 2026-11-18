
import * as THREE from 'three';

export class EngineeringDetails {
  public group = new THREE.Group();

  private time = 0;

  private warningLights: THREE.PointLight[] = [];
  private screenMaterials: THREE.MeshStandardMaterial[] = [];

  private metal = new THREE.MeshStandardMaterial({
    color: 0x34495b,
    metalness: 0.55,
    roughness: 0.6
  });

  private darkMetal = new THREE.MeshStandardMaterial({
    color: 0x152331,
    metalness: 0.5,
    roughness: 0.68
  });

  private steel = new THREE.MeshStandardMaterial({
    color: 0x718b9b,
    metalness: 0.72,
    roughness: 0.48
  });

  private cyan = new THREE.MeshStandardMaterial({
    color: 0x28bfff,
    emissive: 0x0088cc,
    emissiveIntensity: 1.4,
    metalness: 0.25,
    roughness: 0.4
  });

  private orange = new THREE.MeshStandardMaterial({
    color: 0xff9a3d,
    emissive: 0xb94c0a,
    emissiveIntensity: 1.2
  });

  private red = new THREE.MeshStandardMaterial({
    color: 0xff4444,
    emissive: 0xb51220,
    emissiveIntensity: 1.4
  });

  constructor() {
    this.group.name = 'EngineeringDetails';

    this.addStructuralSupports();
    this.addOverheadCableTrays();
    this.addCoolingMachinery();
    this.addMaintenanceTerminals();
    this.addVentilation();
    this.addFloorDetails();
    this.addEmergencyLights();
  }

  private box(
    width: number,
    height: number,
    depth: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material,
    solid = false
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      material
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.solid = solid;

    this.group.add(mesh);
    return mesh;
  }

  private pipe(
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

    if (axis === 'x') {
      mesh.rotation.z = Math.PI / 2;
    }

    if (axis === 'z') {
      mesh.rotation.x = Math.PI / 2;
    }

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.solid = false;

    this.group.add(mesh);
    return mesh;
  }

  private addStructuralSupports() {
    // Upper structural beams along the main bay.
    for (const z of [-12, -7, 7, 12]) {
      for (const x of [-16.5, 16.5]) {
        this.box(
          0.45, 5.0, 0.5,
          x, 10.5, z,
          this.steel
        );
      }
    }

    // Overhead crossbeams.
    for (const z of [-10, -5, 5, 10]) {
      this.box(
        30, 0.35, 0.5,
        0, 13.0, z,
        this.darkMetal
      );
    }

    // Upper side-wall reinforcement.
    for (const x of [-16.6, 16.6]) {
      this.box(
        0.4, 0.5, 26,
        x, 11.5, 0,
        this.metal
      );
    }
  }

  private addOverheadCableTrays() {
    for (const x of [-9, 9]) {
      // Main cable tray.
      this.box(
        2.2, 0.18, 22,
        x, 12.4, 0,
        this.darkMetal
      );

      // Tray side rails.
      for (const dx of [-1.0, 1.0]) {
        this.box(
          0.12, 0.45, 22,
          x + dx, 12.65, 0,
          this.steel
        );
      }

      // Cables inside the trays.
      for (let i = 0; i < 5; i++) {
        this.pipe(
          0.07,
          21,
          x - 0.65 + i * 0.32,
          12.55,
          0,
          i === 0 ? this.orange :
          i === 1 ? this.cyan :
          this.metal,
          'z'
        );
      }

      // Support brackets.
      for (const z of [-8, -3, 3, 8]) {
        this.box(
          2.5, 0.12, 0.18,
          x, 12.35, z,
          this.steel
        );
      }
    }

    // Central overhead pipes.
    for (const z of [-4.5, 4.5]) {
      this.pipe(
        0.18,
        17,
        0, 12.8, z,
        this.steel,
        'x'
      );
    }
  }

  private addCoolingMachinery() {
    const positions: [number, number][] = [
      [-12, -8],
      [12, -8],
      [-12, 6],
      [12, 6]
    ];

    for (const [x, z] of positions) {
      // Cooling unit body.
      this.box(
        2.5, 3.4, 2.2,
        x, 1.7, z,
        this.darkMetal,
        true
      );

      // Top housing.
      this.box(
        2.7, 0.25, 2.4,
        x, 3.5, z,
        this.steel
      );

      // Front ventilation grilles.
      for (let i = 0; i < 7; i++) {
        this.box(
          1.8, 0.11, 0.08,
          x,
          0.65 + i * 0.38,
          z + 1.13,
          this.metal
        );
      }

      // Vertical cooling pipes.
      for (const dx of [-1.05, 1.05]) {
        this.pipe(
          0.12, 2.6,
          x + dx, 1.7, z,
          this.steel
        );
      }

      // Status indicator.
      this.box(
        0.7, 0.12, 0.08,
        x, 3.05, z + 1.18,
        this.cyan
      );
    }
  }

  private addMaintenanceTerminals() {
    for (const x of [-10, 10]) {
      const z = 0;

      // Console body.
      this.box(
        2.8, 1.1, 1.3,
        x, 0.55, z,
        this.darkMetal,
        true
      );

      // Console surface.
      this.box(
        3, 0.12, 1.45,
        x, 1.15, z,
        this.steel
      );

      // Screen housing.
      const housing = this.box(
        2.1, 1.25, 0.16,
        x, 1.95, z - 0.4,
        this.metal
      );

      housing.rotation.x = -0.25;

      // Animated monitor material.
      const screenMaterial =
        new THREE.MeshStandardMaterial({
          color: 0x073344,
          emissive: 0x0089bb,
          emissiveIntensity: 1.0,
          metalness: 0.1,
          roughness: 0.45
        });

      this.screenMaterials.push(screenMaterial);

      const screen = this.box(
        1.8, 1.0, 0.035,
        x, 1.95, z - 0.3,
        screenMaterial
      );

      screen.rotation.x = -0.25;

      // Diagnostic lines.
      for (let i = 0; i < 5; i++) {
        this.box(
          0.2 + i * 0.18,
          0.045, 0.04,
          x - 0.55,
          2.2 - i * 0.14,
          z - 0.265,
          i === 0 ? this.orange : this.cyan
        );
      }

      // Control buttons.
      for (let i = 0; i < 6; i++) {
        this.box(
          0.14, 0.04, 0.15,
          x - 0.85 + i * 0.34,
          1.24,
          z + 0.25,
          i === 0 ? this.red : this.cyan
        );
      }
    }
  }

  private addVentilation() {
    // Large ceiling ventilation units.
    for (const x of [-6, 6]) {
      for (const z of [-8, 8]) {
        this.box(
          3.0, 0.25, 2.0,
          x, 13.3, z,
          this.darkMetal
        );

        for (let i = -4; i <= 4; i++) {
          this.box(
            0.12, 0.05, 1.7,
            x + i * 0.28,
            13.14, z,
            this.steel
          );
        }
      }
    }

    // Vertical ventilation ducts.
    for (const x of [-16.5, 16.5]) {
      for (const z of [-10, 10]) {
        this.box(
          0.65, 5, 1.3,
          x, 7.5, z,
          this.darkMetal
        );

        for (const y of [6.0, 7.0, 8.0, 9.0]) {
          this.box(
            0.1, 0.15, 0.9,
            x > 0 ? x - 0.38 : x + 0.38,
            y, z,
            this.steel
          );
        }
      }
    }
  }

  private addFloorDetails() {
    // Warning markings around the reactor.
    const radius = 4.4;

    for (let i = 0; i < 24; i++) {
      const angle =
        (i / 24) * Math.PI * 2;

      const x = Math.cos(angle) * radius;
      const z = 1 + Math.sin(angle) * radius;

      const stripe = this.box(
        0.65, 0.025, 0.14,
        x, 0.045, z,
        i % 3 === 0 ? this.cyan : this.orange
      );

      stripe.rotation.y = -angle;
    }

    // Embedded floor conduits.
    for (const x of [-6.2, 6.2]) {
      for (const z of [-4.5, 4.5]) {
        this.box(
          1.5, 0.1, 0.22,
          x, 0.08, z,
          this.darkMetal
        );

        this.box(
          1.3, 0.035, 0.06,
          x, 0.15, z,
          this.cyan
        );
      }
    }
  }

  private addEmergencyLights() {
    for (const x of [-14, 14]) {
      for (const z of [-11, 11]) {
        // Warning light housing.
        this.box(
          0.6, 0.22, 0.6,
          x, 10.5, z,
          this.red
        );

        const light = new THREE.PointLight(
          0xff3322,
          4,
          5,
          2
        );

        light.position.set(x, 10.2, z);

        this.group.add(light);
        this.warningLights.push(light);
      }
    }
  }

  update(delta: number): void {
    this.time += delta;

    // Animated maintenance screens.
    this.screenMaterials.forEach((screen, index) => {
      screen.emissiveIntensity =
        0.95 +
        Math.sin(this.time * 2.1 + index) * 0.1;
    });

    // Pulsing warning lights.
    this.warningLights.forEach((light, index) => {
      light.intensity =
        3.5 +
        Math.max(
          0,
          Math.sin(this.time * 2.3 + index)
        ) * 2;
    });
  }
}
