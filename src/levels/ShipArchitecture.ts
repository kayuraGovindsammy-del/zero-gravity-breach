
import * as THREE from 'three';

type RoomSpec = {
  name: string;
  cx: number;
  cz: number;
  width: number;
  depth: number;
  height: number;
  accent: number;
};

export class ShipArchitecture {
  public group = new THREE.Group();

  private readonly rooms: RoomSpec[] = [
    {
      name: 'MAIN ENGINEERING',
      cx: 0, cz: 0,
      width: 36, depth: 32, height: 14,
      accent: 0x55bde9
    },
    {
      name: 'CARGO STORAGE',
      cx: -25, cz: 0,
      width: 14, depth: 16, height: 9,
      accent: 0xffa348
    },
    {
      name: 'GRAVITY LAB',
      cx: 25, cz: 0,
      width: 14, depth: 16, height: 9,
      accent: 0x9b80ff
    },
    {
      name: 'CONTROL ROOM',
      cx: 0, cz: -23,
      width: 16, depth: 14, height: 9,
      accent: 0x58caff
    }
  ];

  private dark = new THREE.MeshStandardMaterial({
    color: 0x111c28,
    metalness: 0.52,
    roughness: 0.75
  });

  private panel = new THREE.MeshStandardMaterial({
    color: 0x344858,
    metalness: 0.58,
    roughness: 0.7
  });

  private steel = new THREE.MeshStandardMaterial({
    color: 0x647988,
    metalness: 0.68,
    roughness: 0.58
  });

  private recessed = new THREE.MeshStandardMaterial({
    color: 0x09121c,
    metalness: 0.38,
    roughness: 0.86
  });

  private rubber = new THREE.MeshStandardMaterial({
    color: 0x18222b,
    metalness: 0.12,
    roughness: 0.94
  });

  private copper = new THREE.MeshStandardMaterial({
    color: 0x946b4e,
    metalness: 0.64,
    roughness: 0.63
  });

  private yellow = new THREE.MeshStandardMaterial({
    color: 0xd2a64c,
    emissive: 0x563108,
    emissiveIntensity: 0.15,
    metalness: 0.25,
    roughness: 0.7
  });

  private accentMaterials = new Map<
    number,
    THREE.MeshStandardMaterial
  >();

  constructor() {
    this.group.name = 'ShipArchitecture';

    for (const room of this.rooms) {
      this.buildRoom(room);
    }

    this.addMainBayInfrastructure();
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

    // These are visual decorations, not physics objects.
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
    axis: 'x' | 'y' | 'z' = 'y'
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(
        radius,
        radius,
        length,
        10
      ),
      material
    );

    if (axis === 'x') {
      mesh.rotation.z = Math.PI / 2;
    } else if (axis === 'z') {
      mesh.rotation.x = Math.PI / 2;
    }

    mesh.position.set(x, y, z);
    mesh.castShadow = false;
    mesh.userData.solid = false;
    mesh.userData.gravitySurface = false;

    this.group.add(mesh);
    return mesh;
  }

  private accentMaterial(
    color: number
  ): THREE.MeshStandardMaterial {
    let material = this.accentMaterials.get(color);

    if (!material) {
      material = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.45,
        metalness: 0.18,
        roughness: 0.55
      });

      this.accentMaterials.set(color, material);
    }

    return material;
  }

  private buildRoom(room: RoomSpec): void {
    this.addWallFraming(room);
    this.addCeilingDucts(room);
    this.addCeilingPanels(room);
    this.addMaintenanceHatches(room);
    this.addRoomSignage(room);
  }

  // -------------------------------------------------
  // Reinforced wall architecture
  // -------------------------------------------------

  private addWallFraming(room: RoomSpec): void {
    const halfW = room.width / 2;
    const halfD = room.depth / 2;

    // Panels sit very close to existing walls.
    // Keep central doorway spans free.
    for (const side of ['north', 'south'] as const) {
      const z = room.cz +
        (side === 'north' ? -halfD + 0.32 : halfD - 0.32);

      const doorway =
        (room.name === 'MAIN ENGINEERING' &&
          side === 'north') ||
        (room.name === 'CONTROL ROOM' &&
          side === 'south');

      const segments = doorway
        ? [
            [-halfW + 2.2, -halfW + 5.5],
            [halfW - 5.5, halfW - 2.2]
          ]
        : [
            [-halfW + 2.2, 0],
            [0, halfW - 2.2]
          ];

      for (const [start, end] of segments) {
        const length = end - start;

        if (length <= 0) continue;

        const x = room.cx + (start + end) / 2;

        this.wallPanel(
          x,
          room.height * 0.48,
          z,
          length,
          room.height * 0.68,
          false,
          room.accent
        );
      }
    }

    for (const side of ['west', 'east'] as const) {
      const x = room.cx +
        (side === 'west' ? -halfW + 0.32 : halfW - 0.32);

      const doorway =
        (room.name === 'MAIN ENGINEERING') ||
        (room.name === 'CARGO STORAGE' &&
          side === 'east') ||
        (room.name === 'GRAVITY LAB' &&
          side === 'west');

      const segments = doorway
        ? [
            [-halfD + 1.5, -3.3],
            [3.3, halfD - 1.5]
          ]
        : [
            [-halfD + 1.5, 0],
            [0, halfD - 1.5]
          ];

      for (const [start, end] of segments) {
        const length = end - start;

        if (length <= 0) continue;

        const z = room.cz + (start + end) / 2;

        this.wallPanel(
          x,
          room.height * 0.48,
          z,
          length,
          room.height * 0.68,
          true,
          room.accent
        );
      }
    }

    // High structural rails run along each wall,
    // above the doorway height.
    for (const dz of [-halfD + 0.45, halfD - 0.45]) {
      this.box(
        room.width - 1.5,
        0.2,
        0.28,
        room.cx,
        room.height - 1.2,
        room.cz + dz,
        this.steel
      );
    }

    for (const dx of [-halfW + 0.45, halfW - 0.45]) {
      this.box(
        0.28,
        0.2,
        room.depth - 1.5,
        room.cx + dx,
        room.height - 1.2,
        room.cz,
        this.steel
      );
    }
  }

  private wallPanel(
    x: number,
    y: number,
    z: number,
    length: number,
    height: number,
    alongZ: boolean,
    accent: number
  ): void {
    const panelGroup = new THREE.Group();

    panelGroup.position.set(x, y, z);

    // Work in local coordinates:
    // panel width follows local X.
    if (alongZ) {
      panelGroup.rotation.y = Math.PI / 2;
    }

    this.group.add(panelGroup);

    this.box(
      length,
      height,
      0.10,
      0, 0, 0,
      this.recessed,
      panelGroup
    );

    const count = Math.max(
      1,
      Math.floor(length / 2.3)
    );

    const panelWidth = length / count;

    for (let i = 0; i < count; i++) {
      const px =
        -length / 2 +
        (i + 0.5) * panelWidth;

      const face = this.box(
        panelWidth - 0.13,
        height - 0.3,
        0.08,
        px, 0, 0.095,
        i % 4 === 0 ? this.dark : this.panel,
        panelGroup
      );

      // Slightly varied plate geometry.
      face.rotation.z =
        i % 5 === 0 ? 0.006 : 0;

      // Upper recessed technical strip.
      this.box(
        panelWidth - 0.35,
        0.12,
        0.035,
        px,
        height * 0.33,
        0.15,
        this.steel,
        panelGroup
      );

      // Lower service grille.
      for (let j = 0; j < 4; j++) {
        this.box(
          panelWidth - 0.45,
          0.045,
          0.025,
          px,
          -height * 0.28 + j * 0.12,
          0.16,
          this.recessed,
          panelGroup
        );
      }

      // Corner fasteners.
      for (const dx of [-1, 1]) {
        for (const dy of [-1, 1]) {
          this.box(
            0.07,
            0.07,
            0.035,
            px + dx * (panelWidth / 2 - 0.18),
            dy * (height / 2 - 0.2),
            0.17,
            this.steel,
            panelGroup
          );
        }
      }

      if (i % 3 === 1) {
        this.box(
          0.5,
          0.045,
          0.025,
          px,
          height * 0.2,
          0.17,
          this.accentMaterial(accent),
          panelGroup
        );
      }
    }

    // Reinforced frame at the top and bottom.
    for (const dy of [-height / 2, height / 2]) {
      this.box(
        length + 0.08,
        0.16,
        0.2,
        0, dy, 0.12,
        this.steel,
        panelGroup
      );
    }
  }

  // -------------------------------------------------
  // Large ceiling ventilation ducts
  // -------------------------------------------------

  private addCeilingDucts(room: RoomSpec): void {
    const y = room.height - 0.95;

    // Keep the center of each room relatively clear.
    const ductX = [
      room.cx - room.width * 0.32,
      room.cx + room.width * 0.32
    ];

    for (const x of ductX) {
      const ductLength = room.depth * 0.72;

      this.box(
        1.15,
        0.68,
        ductLength,
        x, y, room.cz,
        this.dark
      );

      // Main duct seam strips.
      for (let i = -2; i <= 2; i++) {
        const z =
          room.cz +
          i * ductLength / 5;

        this.box(
          1.28,
          0.75,
          0.11,
          x, y, z,
          this.steel
        );
      }

      // Under-duct vents.
      for (let i = -3; i <= 3; i++) {
        const z =
          room.cz +
          i * ductLength / 9;

        this.box(
          0.75,
          0.035,
          0.45,
          x,
          y - 0.36,
          z,
          this.recessed
        );

        for (let j = -2; j <= 2; j++) {
          this.box(
            0.055,
            0.025,
            0.38,
            x + j * 0.12,
            y - 0.385,
            z,
            this.steel
          );
        }
      }

      // Adjacent insulated service pipe.
      this.cylinder(
        0.11,
        ductLength,
        x + 0.83,
        y + 0.1,
        room.cz,
        this.copper,
        'z'
      );
    }
  }

  // -------------------------------------------------
  // Layered ceiling plates
  // -------------------------------------------------

  private addCeilingPanels(room: RoomSpec): void {
    const y = room.height - 0.18;

    // Small perimeter plates, not a second ceiling.
    const xs = [
      room.cx - room.width * 0.42,
      room.cx + room.width * 0.42
    ];

    const zs = [
      room.cz - room.depth * 0.32,
      room.cz,
      room.cz + room.depth * 0.32
    ];

    for (const x of xs) {
      for (const z of zs) {
        this.box(
          1.4,
          0.12,
          1.8,
          x, y, z,
          this.panel
        );

        this.box(
          1.05,
          0.025,
          0.08,
          x,
          y - 0.075,
          z,
          this.steel
        );
      }
    }
  }

  // -------------------------------------------------
  // Floor maintenance hatches
  // -------------------------------------------------

  private addMaintenanceHatches(room: RoomSpec): void {
    // Place these toward the room perimeter.
    const x = room.cx + room.width * 0.30;
    const z = room.cz + room.depth * 0.32;

    const hatch = this.box(
      1.55,
      0.025,
      1.1,
      x, 0.03, z,
      this.dark
    );

    hatch.rotation.y = 0.04;

    for (const dx of [-0.6, 0.6]) {
      this.box(
        0.07,
        0.03,
        0.85,
        x + dx,
        0.055,
        z,
        this.steel
      );
    }

    for (let i = -2; i <= 2; i++) {
      this.box(
        0.85,
        0.025,
        0.045,
        x,
        0.055,
        z + i * 0.16,
        this.recessed
      );
    }

    this.box(
      0.28,
      0.035,
      0.07,
      x,
      0.065,
      z - 0.43,
      this.yellow
    );
  }

  // -------------------------------------------------
  // Procedural illuminated room signage
  // -------------------------------------------------

  private createSignTexture(
    heading: string,
    subtitle: string,
    accent: number
  ): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');

    canvas.width = 1024;
    canvas.height = 256;

    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error(
        'Unable to create signage canvas'
      );
    }

    ctx.fillStyle = '#0b1722';
    ctx.fillRect(0, 0, 1024, 256);

    ctx.fillStyle = '#203343';
    ctx.fillRect(12, 12, 1000, 232);

    ctx.fillStyle = '#08121c';
    ctx.fillRect(22, 22, 980, 212);

    const color = '#' +
      accent.toString(16).padStart(6, '0');

    ctx.fillStyle = color;
    ctx.fillRect(36, 35, 14, 184);
    ctx.fillRect(70, 35, 910, 5);

    ctx.font = 'bold 64px monospace';
    ctx.fillStyle = '#d5e7f2';
    ctx.fillText(heading, 82, 116, 875);

    ctx.font = '27px monospace';
    ctx.fillStyle = color;
    ctx.fillText(subtitle, 84, 174, 875);

    ctx.fillStyle = '#9babb7';
    ctx.font = '20px monospace';
    ctx.fillText(
      'AETHER-7  //  AUTHORIZED PERSONNEL',
      84, 211, 875
    );

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;

    return texture;
  }

  private addRoomSignage(room: RoomSpec): void {
    const signTexture = this.createSignTexture(
      room.name,
      'SECTOR STATUS: EMERGENCY',
      room.accent
    );

    const signMaterial = new THREE.MeshBasicMaterial({
      map: signTexture,
      toneMapped: true,
      side: THREE.DoubleSide
    });

    // Position signs high on a solid wall section.
    // Avoid the central entrance openings.
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.8),
      signMaterial
    );

    if (room.name === 'MAIN ENGINEERING') {
      sign.position.set(
        -10, 7.3, -15.67
      );
    } else if (room.name === 'CARGO STORAGE') {
      sign.position.set(
        -25, 6.3, -7.66
      );
    } else if (room.name === 'GRAVITY LAB') {
      sign.position.set(
        25, 6.3, 7.66
      );
      sign.rotation.y = Math.PI;
    } else {
      sign.position.set(
        0, 6.3, -29.66
      );
    }

    sign.userData.solid = false;
    sign.userData.gravitySurface = false;

    this.group.add(sign);
  }

  // -------------------------------------------------
  // Main bay industrial reinforcement
  // -------------------------------------------------

  private addMainBayInfrastructure(): void {
    // Large upper wall power conduits.
    // Kept away from the reactor and walkways.
    for (const x of [-16.9, 16.9]) {
      for (const y of [8.7, 9.25]) {
        this.cylinder(
          0.13,
          24,
          x, y, 0,
          y > 9 ? this.copper : this.steel,
          'z'
        );
      }

      for (const z of [-10, 0, 10]) {
        this.box(
          0.45,
          1.5,
          0.8,
          x, 9.0, z,
          this.dark
        );
      }
    }

    // Reinforced upper corner joints.
    for (const x of [-16.7, 16.7]) {
      for (const z of [-13.8, 13.8]) {
        this.box(
          0.8,
          2.2,
          0.8,
          x, 11.5, z,
          this.dark
        );

        for (const y of [10.7, 11.4, 12.1]) {
          this.box(
            0.85,
            0.12,
            0.85,
            x, y, z,
            this.steel
          );
        }
      }
    }

    // Technical identification bands.
    for (const x of [-16.65, 16.65]) {
      for (const z of [-9, 9]) {
        this.box(
          0.08,
          0.13,
          1.6,
          x, 6.4, z,
          this.yellow
        );
      }
    }
  }
}
