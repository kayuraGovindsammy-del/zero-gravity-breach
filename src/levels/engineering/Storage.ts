
import * as THREE from 'three';
import { RoomStoryDetails } from '../RoomStoryDetails';

export class Storage {
  public group = new THREE.Group();

  private time = 0;
  private warningLights: THREE.PointLight[] = [];
  private powerCell!: THREE.Mesh;
  private storyDetails: RoomStoryDetails;

  private metal = new THREE.MeshStandardMaterial({
    color: 0x34495b,
    metalness: 0.45,
    roughness: 0.7
  });

  private darkMetal = new THREE.MeshStandardMaterial({
    color: 0x172532,
    metalness: 0.4,
    roughness: 0.75
  });

  private steel = new THREE.MeshStandardMaterial({
    color: 0x708797,
    metalness: 0.55,
    roughness: 0.58
  });

  private crateBlue!: THREE.MeshStandardMaterial;
  private crateOrange!: THREE.MeshStandardMaterial;
  private floorMaterial!: THREE.MeshStandardMaterial;
  private hazardMaterial!: THREE.MeshStandardMaterial;

  private amber = new THREE.MeshStandardMaterial({
    color: 0xffa348,
    emissive: 0x9a3908,
    emissiveIntensity: 1.1
  });

  private cyan = new THREE.MeshStandardMaterial({
    color: 0x47dfff,
    emissive: 0x00aaff,
    emissiveIntensity: 1.8
  });

  private black = new THREE.MeshStandardMaterial({
    color: 0x0b1119,
    roughness: 0.9
  });

  constructor() {
    this.group.name = 'CargoStorage';

    this.createMaterials();

    this.buildFloor();
    this.buildWalls();
    this.buildShelving();
    this.buildCargo();
    this.buildMachinery();
    this.buildCeiling();
    this.buildLighting();
    this.buildPowerCellLocation();

    // Abandoned cargo transfer and evacuation details.
this.storyDetails = new RoomStoryDetails('storage');
this.group.add(this.storyDetails.group);
  }

  private createMaterials(): void {
    this.crateBlue = this.createWornMetal(
      '#385c72',
      '#172c3b'
    );

    this.crateOrange = this.createWornMetal(
      '#93603a',
      '#39281d'
    );

    this.floorMaterial = this.createFloorTexture();
    this.hazardMaterial = this.createHazardTexture();
  }

  private createWornMetal(
    baseColor: string,
    darkColor: string
  ): THREE.MeshStandardMaterial {
    const size = 512;
    const canvas = document.createElement('canvas');

    canvas.width = size;
    canvas.height = size;

    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, size, size);

    // Corrugated container panels.
    for (let x = 0; x < size; x += 42) {
      ctx.fillStyle = 'rgba(255,255,255,0.055)';
      ctx.fillRect(x + 4, 0, 5, size);

      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(x + 30, 0, 6, size);
    }

    // Reinforced outer frame.
    ctx.strokeStyle = darkColor;
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, size - 18, size - 18);

    // Corner plates.
    for (const x of [18, size - 70]) {
      for (const y of [18, size - 70]) {
        ctx.fillStyle = 'rgba(12,20,27,0.55)';
        ctx.fillRect(x, y, 52, 52);

        ctx.fillStyle = '#8797a0';
        ctx.beginPath();
        ctx.arc(x + 26, y + 26, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Scratches and paint wear.
    for (let i = 0; i < 900; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;

      ctx.strokeStyle =
        Math.random() > 0.55
          ? 'rgba(210,225,235,0.12)'
          : 'rgba(0,0,0,0.16)';

      ctx.lineWidth = 0.5 + Math.random();

      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(
        x + Math.random() * 35,
        y + Math.random() * 5
      );
      ctx.stroke();
    }

    // Subtle grime.
    for (let i = 0; i < 140; i++) {
      ctx.fillStyle = 'rgba(10,15,20,0.055)';
      ctx.beginPath();
      ctx.arc(
        Math.random() * size,
        Math.random() * size,
        2 + Math.random() * 18,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;

    return new THREE.MeshStandardMaterial({
      map: texture,
      metalness: 0.4,
      roughness: 0.72
    });
  }

  private createFloorTexture(): THREE.MeshStandardMaterial {
    const size = 512;
    const canvas = document.createElement('canvas');

    canvas.width = size;
    canvas.height = size;

    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#35414b';
    ctx.fillRect(0, 0, size, size);

    // Reinforced floor panels.
    for (let y = 0; y < size; y += 128) {
      for (let x = 0; x < size; x += 128) {
        const shade = 48 + Math.random() * 18;

        ctx.fillStyle =
          `rgb(${shade}, ${shade + 9}, ${shade + 16})`;

        ctx.fillRect(x + 4, y + 4, 120, 120);

        ctx.strokeStyle = '#15212b';
        ctx.lineWidth = 4;
        ctx.strokeRect(x + 3, y + 3, 122, 122);

        // Rivets.
        for (const dx of [13, 115]) {
          for (const dy of [13, 115]) {
            ctx.fillStyle = '#111b24';
            ctx.beginPath();
            ctx.arc(
              x + dx,
              y + dy,
              3,
              0,
              Math.PI * 2
            );
            ctx.fill();
          }
        }
      }
    }

    // Scuffed surface.
    for (let i = 0; i < 1100; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;

      ctx.strokeStyle =
        Math.random() > 0.5
          ? 'rgba(220,230,235,0.07)'
          : 'rgba(0,0,0,0.12)';

      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.random() * 22, y + 2);
      ctx.stroke();
    }

    const texture = new THREE.CanvasTexture(canvas);

    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(3, 4);
    texture.anisotropy = 8;

    return new THREE.MeshStandardMaterial({
      map: texture,
      metalness: 0.35,
      roughness: 0.82
    });
  }

  private createHazardTexture(): THREE.MeshStandardMaterial {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;

    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#b98a2d';
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = '#171c21';
    ctx.lineWidth = 42;

    for (let x = -256; x < 512; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 256, 256);
      ctx.stroke();
    }

    // Dirt and chipped paint.
    for (let i = 0; i < 350; i++) {
      ctx.fillStyle = 'rgba(15,18,20,0.18)';
      ctx.fillRect(
        Math.random() * 256,
        Math.random() * 256,
        2 + Math.random() * 12,
        1 + Math.random() * 5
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
      new THREE.CylinderGeometry(radius, radius, length, 12),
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

  private buildFloor(): void {
    // Thin decorative textured floor.
    // Existing EngineeringDeck floor retains collision.
    this.box(
      12.8, 0.025, 14.8,
      -25, 0.015, 0,
      this.floorMaterial
    );

    // Floor reinforcement strips.
    for (let z = -6; z <= 6; z += 2) {
      this.box(
        12.5, 0.035, 0.1,
        -25, 0.045, z,
        this.steel
      );
    }

    // Perimeter grating.
    for (const x of [-31.1, -19.1]) {
      this.box(
        0.8, 0.045, 14,
        x, 0.055, 0,
        this.darkMetal
      );

      for (let z = -6.7; z <= 6.7; z += 0.55) {
        this.box(
          0.7, 0.055, 0.055,
          x, 0.085, z,
          this.steel
        );
      }
    }

    // Hazard stripes around work area.
    for (const x of [-28.5, -21.5]) {
      for (let z = -5; z <= 5; z += 1.2) {
        const stripe = this.box(
          0.14, 0.015, 0.6,
          x, 0.07, z,
          this.hazardMaterial
        );

        stripe.rotation.y = Math.PI / 4;
      }
    }
  }

  private buildWalls(): void {
    // Wall-mounted industrial panels.
    // Leave east doorway clear.
    for (const x of [-31.7, -18.3]) {
      for (let z = -6; z <= 6; z += 3) {
        if (x > -20 && Math.abs(z) < 3) continue;

        this.box(
          0.12, 4.6, 2.6,
          x, 4.5, z,
          this.darkMetal
        );

        this.box(
          0.15, 0.08, 2.3,
          x, 6.7, z,
          this.steel
        );
      }
    }

    // Wall conduits.
    for (const z of [-7.65, 7.65]) {
      for (const y of [3.5, 6.5]) {
        this.box(
          12.5, 0.12, 0.12,
          -25, y, z,
          this.steel
        );
      }
    }

    // Structural braces.
    for (const x of [-30, -26, -22, -20]) {
      for (const z of [-7.55, 7.55]) {
        this.box(
          0.3, 8.5, 0.35,
          x, 4.3, z,
          this.metal
        );
      }
    }
  }

  private buildShelving(): void {
    const shelves = [
      { x: -29.5, z: -5.5 },
      { x: -25.5, z: -5.5 },
      { x: -21.5, z: -5.5 },
      { x: -29.5, z: 5.5 },
      { x: -25.5, z: 5.5 },
      { x: -21.5, z: 5.5 }
    ];

    for (const shelf of shelves) {
      const w = 3.1;
      const h = 5.6;
      const d = 1.5;

      // Preserve simplified collision.
      const collider = this.box(
        w, h, d,
        shelf.x, h / 2, shelf.z,
        this.darkMetal,
        true
      );

      collider.visible = false;
      collider.userData.solid = true;

      for (const dx of [-w / 2, w / 2]) {
        for (const dz of [-d / 2, d / 2]) {
          this.box(
            0.13, h, 0.13,
            shelf.x + dx,
            h / 2,
            shelf.z + dz,
            this.steel
          );
        }
      }

      for (const y of [0.2, 1.9, 3.6, 5.4]) {
        this.box(
          w, 0.12, d,
          shelf.x, y, shelf.z,
          this.metal
        );
      }

      // Worn containers on shelves.
      for (const y of [0.95, 2.65, 4.35]) {
        this.box(
          0.9, 0.8, 0.9,
          shelf.x - 0.7, y, shelf.z,
          this.crateBlue
        );

        this.box(
          0.85, 0.75, 0.85,
          shelf.x + 0.65, y, shelf.z,
          this.crateOrange
        );
      }
    }
  }

  private buildCargo(): void {
    const stacks = [
      { x: -30.3, z: -2.3, levels: 2 },
      { x: -30.3, z: 1.2, levels: 3 },
      { x: -20.2, z: -4.0, levels: 2 },
      { x: -20.2, z: 4.0, levels: 2 }
    ];

    for (const stack of stacks) {
      const size = 1.35;

      for (let level = 0; level < stack.levels; level++) {
        const y = size / 2 + level * size;

        this.box(
          size, size, size,
          stack.x, y, stack.z,
          level % 2 === 0
            ? this.crateBlue
            : this.crateOrange,
          true
        );

        // Container edge reinforcement.
        for (const dx of [-0.59, 0.59]) {
          this.box(
            0.07, 1.25, 0.07,
            stack.x + dx,
            y,
            stack.z + 0.65,
            this.steel
          );
        }

        this.box(
          0.9, 0.12, 0.03,
          stack.x, y,
          stack.z + 0.69,
          this.darkMetal
        );
      }
    }
  }

  private buildMachinery(): void {
    // Maintenance cabinets.
    for (const z of [-4.5, 4.5]) {
      this.box(
        0.85, 2.6, 1.5,
        -31, 1.3, z,
        this.metal,
        true
      );

      this.box(
        0.08, 1.9, 1.1,
        -30.52, 1.4, z,
        this.darkMetal
      );

      this.box(
        0.1, 0.6, 0.12,
        -30.45, 1.4, z + 0.35,
        this.steel
      );

      this.box(
        0.1, 0.08, 0.2,
        -30.45, 2.35, z - 0.4,
        this.amber
      );
    }

    // Electrical distribution boxes.
    for (const z of [-3, 3]) {
      this.box(
        0.45, 1.8, 1.3,
        -31.5, 5, z,
        this.darkMetal
      );

      for (let i = 0; i < 3; i++) {
        this.box(
          0.07, 0.09, 0.18,
          -31.24,
          5.5 - i * 0.35,
          z,
          i === 0 ? this.amber : this.cyan
        );
      }
    }

    // Maintenance workbench.
    this.box(
      2.5, 1.05, 1.2,
      -26, 0.525, -3.2,
      this.darkMetal,
      true
    );

    this.box(
      2.7, 0.13, 1.35,
      -26, 1.12, -3.2,
      this.steel
    );

    for (let i = 0; i < 4; i++) {
      this.box(
        0.25, 0.2, 0.45,
        -26.9 + i * 0.6,
        1.33,
        -3.2,
        this.metal
      );
    }
  }

  private buildCeiling(): void {
    // Overhead beams.
    for (const z of [-6, -2, 2, 6]) {
      this.box(
        13.3, 0.28, 0.4,
        -25, 8.65, z,
        this.steel
      );
    }

    // Industrial pipes.
    for (const x of [-30.3, -29.6, -20.3]) {
      this.cylinder(
        0.16, 13.5,
        x, 8.25, 0,
        this.steel,
        'z'
      );
    }

    // Pipe clamps.
    for (const z of [-5, 0, 5]) {
      for (const x of [-30.3, -29.6, -20.3]) {
        this.box(
          0.45, 0.4, 0.16,
          x, 8.25, z,
          this.darkMetal
        );
      }
    }

    // Ceiling ventilation.
    for (const x of [-28, -22]) {
      this.box(
        2.4, 0.3, 2,
        x, 8.7, 0,
        this.darkMetal
      );

      for (let i = -3; i <= 3; i++) {
        this.box(
          0.12, 0.04, 1.7,
          x + i * 0.28,
          8.52, 0,
          this.steel
        );
      }
    }
  }

  private buildLighting(): void {
    // Warm ceiling work lights.
    for (const x of [-29, -21]) {
      for (const z of [-3.5, 3.5]) {
        this.box(
          1.8, 0.18, 0.65,
          x, 8.35, z,
          this.darkMetal
        );

        this.box(
          1.55, 0.05, 0.42,
          x, 8.22, z,
          this.amber
        );
      }
    }

    for (const z of [-3.5, 3.5]) {
      const light = new THREE.PointLight(
        0xffaa65,
        35,
        10
      );

      light.position.set(-25, 7.5, z);
      this.group.add(light);
      this.warningLights.push(light);
    }

    // Cyan utility light.
    const utilityLight = new THREE.PointLight(
      0x35bfff,
      18,
      7
    );

    utilityLight.position.set(-30, 3.5, 0);
    this.group.add(utilityLight);
  }

  private buildPowerCellLocation(): void {
    // Preserve existing power-cell location.
    this.box(
      1.5, 0.75, 1.3,
      -27, 0.375, 2.5,
      this.darkMetal,
      true
    );

    this.box(
      1.3, 0.08, 1.1,
      -27, 0.79, 2.5,
      this.steel
    );

    this.powerCell = this.cylinder(
      0.22, 0.75,
      -27, 1.25, 2.5,
      this.cyan
    );

    this.powerCell.name = 'EngineeringPowerCell';
    this.powerCell.userData.interactable = true;
    this.powerCell.userData.itemType = 'powerCell';

    // Energy bands.
    for (const y of [0.95, 1.55]) {
      this.cylinder(
        0.26, 0.09,
        -27, y, 2.5,
        this.steel
      );
    }

    const glow = new THREE.PointLight(
      0x00cfff,
      10,
      4
    );

    glow.position.set(-27, 1.4, 2.5);
    this.group.add(glow);
  }

  update(delta: number): void {
    this.time += delta;

    // Subtle emergency light flicker.
    for (let i = 0; i < this.warningLights.length; i++) {
      const flicker =
        Math.sin(this.time * 2.5 + i * 1.7) * 4;

      this.warningLights[i].intensity = 35 + flicker;
    }

    // Preserve power-cell animation.
    if (this.powerCell) {
      this.powerCell.rotation.y += delta * 0.8;

      this.powerCell.position.y =
        1.25 + Math.sin(this.time * 2) * 0.06;
    }
    this.storyDetails.update(delta);
  }
}
