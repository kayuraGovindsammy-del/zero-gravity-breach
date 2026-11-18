
import * as THREE from 'three';

export class RoomStoryDetails {
  public group = new THREE.Group();

  private time = 0;

  private cargoHook?: THREE.Group;
  private warningMaterials: THREE.MeshStandardMaterial[] = [];

  private darkMetal = new THREE.MeshStandardMaterial({
    color: 0x17222e,
    metalness: 0.48,
    roughness: 0.78
  });

  private metal = new THREE.MeshStandardMaterial({
    color: 0x34495b,
    metalness: 0.55,
    roughness: 0.7
  });

  private steel = new THREE.MeshStandardMaterial({
    color: 0x748795,
    metalness: 0.65,
    roughness: 0.58
  });

  private black = new THREE.MeshStandardMaterial({
    color: 0x0b1119,
    metalness: 0.25,
    roughness: 0.9
  });

  private rubber = new THREE.MeshStandardMaterial({
    color: 0x20262b,
    metalness: 0.08,
    roughness: 0.95
  });

  private orange = new THREE.MeshStandardMaterial({
    color: 0xb67a3c,
    metalness: 0.38,
    roughness: 0.78
  });

  private cyan = new THREE.MeshStandardMaterial({
    color: 0x35bfe8,
    emissive: 0x0088bb,
    emissiveIntensity: 0.65,
    roughness: 0.55
  });

  private red = new THREE.MeshStandardMaterial({
    color: 0xd64a35,
    emissive: 0x9b1d0c,
    emissiveIntensity: 1.1,
    roughness: 0.6
  });

  private yellow = new THREE.MeshStandardMaterial({
    color: 0xd5a347,
    roughness: 0.8
  });

  constructor(room: 'storage' | 'control') {
    this.group.name =
      room === 'storage'
        ? 'CargoStoryDetails'
        : 'ControlStoryDetails';

    if (room === 'storage') {
      this.buildCargoStory();
    } else {
      this.buildControlStory();
    }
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

    mesh.castShadow = false;
    mesh.userData.solid = false;
    mesh.userData.gravitySurface = false;

    parent.add(mesh);

    return mesh;
  }

  private cable(
    points: THREE.Vector3[],
    radius = 0.035,
    material: THREE.Material = this.black,
    parent: THREE.Object3D = this.group
  ): void {
    const curve = new THREE.CatmullRomCurve3(points);

    const mesh = new THREE.Mesh(
      new THREE.TubeGeometry(
        curve,
        24,
        radius,
        6,
        false
      ),
      material
    );

    mesh.userData.solid = false;
    mesh.userData.gravitySurface = false;

    parent.add(mesh);
  }

  private createSign(
    heading: string,
    subtitle: string,
    color: string,
    width = 3.2,
    height = 0.85
  ): THREE.Mesh {
    const canvas = document.createElement('canvas');

    canvas.width = 1024;
    canvas.height = 256;

    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('Canvas context unavailable');
    }

    ctx.fillStyle = '#08111a';
    ctx.fillRect(0, 0, 1024, 256);

    ctx.strokeStyle = '#51616c';
    ctx.lineWidth = 12;
    ctx.strokeRect(12, 12, 1000, 232);

    ctx.fillStyle = color;
    ctx.fillRect(32, 28, 15, 200);
    ctx.fillRect(65, 28, 920, 5);

    ctx.font = 'bold 66px monospace';
    ctx.fillStyle = '#d7e6ec';
    ctx.fillText(heading, 85, 118, 875);

    ctx.font = '30px monospace';
    ctx.fillStyle = color;
    ctx.fillText(subtitle, 85, 175, 875);

    ctx.font = '20px monospace';
    ctx.fillStyle = '#91a4b0';
    ctx.fillText(
      'AETHER-7 // EMERGENCY PROTOCOL',
      85,
      215,
      875
    );

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    const material = new THREE.MeshBasicMaterial({
      map: texture,
      side: THREE.DoubleSide,
      toneMapped: true
    });

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      material
    );

    sign.userData.solid = false;
    sign.userData.gravitySurface = false;

    return sign;
  }

  // ============================================
  // CARGO STORAGE
  // ============================================

  private buildCargoStory(): void {
    this.addCargoCrane();
    this.addCargoSupplyCases();
    this.addCargoMaintenanceEquipment();
    this.addCargoWarningSigns();
    this.addCargoEmergencyDetails();
  }

  private addCargoCrane(): void {
    // Ceiling-mounted loading rail.
    // Located above the room, away from the
    // eastern doorway and existing power cell.

    const railX = -25;
    const railY = 8.15;

    // Main suspended track.
    this.box(
      0.7, 0.45, 11.5,
      railX, railY, 0,
      this.darkMetal
    );

    // Parallel running rails.
    for (const dx of [-0.4, 0.4]) {
      this.box(
        0.12, 0.24, 11.5,
        railX + dx,
        railY - 0.3,
        0,
        this.steel
      );
    }

    // Cross-bracing.
    for (const z of [-5, -2.5, 0, 2.5, 5]) {
      this.box(
        1.6, 0.16, 0.3,
        railX, 8.55, z,
        this.metal
      );

      this.box(
        0.18, 0.35, 0.4,
        railX, 8.35, z,
        this.steel
      );
    }

    // Motorized trolley.
    this.box(
      1.3, 0.65, 1.25,
      railX, 7.65, -0.8,
      this.orange
    );

    // Trolley motor.
    this.cylinder(
      0.28, 0.85,
      railX + 0.72,
      7.65,
      -0.8,
      this.darkMetal,
      'x'
    );

    // Motor ventilation ribs.
    for (let i = 0; i < 5; i++) {
      this.box(
        0.08, 0.42, 0.5,
        railX + 0.85,
        7.65,
        -1.12 + i * 0.16,
        this.steel
      );
    }

    // Swinging hook assembly.
    const hookGroup = new THREE.Group();

    hookGroup.position.set(
      railX,
      7.35,
      -0.8
    );

    this.group.add(hookGroup);
    this.cargoHook = hookGroup;

    // Steel cable.
    this.cylinder(
      0.055,
      2.1,
      0, -1.05, 0,
      this.steel,
      'y',
      hookGroup
    );

    // Lower hook housing.
    this.box(
      0.65, 0.5, 0.55,
      0, -2.25, 0,
      this.orange,
      hookGroup
    );

    // Warning stripes.
    for (const x of [-0.22, 0, 0.22]) {
      this.box(
        0.1, 0.09, 0.57,
        x, -2.07, 0,
        this.yellow,
        hookGroup
      );
    }

    // Curved metal lifting hook.
    const hookCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -2.48, 0),
      new THREE.Vector3(0, -2.8, 0),
      new THREE.Vector3(0.17, -3.03, 0),
      new THREE.Vector3(0.4, -2.98, 0),
      new THREE.Vector3(0.52, -2.75, 0)
    ]);

    const hook = new THREE.Mesh(
      new THREE.TubeGeometry(
        hookCurve,
        24,
        0.09,
        8,
        false
      ),
      this.steel
    );

    hook.userData.solid = false;
    hook.userData.gravitySurface = false;

    hookGroup.add(hook);

    // Status lights on the crane.
    this.box(
      0.28, 0.12, 0.12,
      railX,
      7.65,
      -0.12,
      this.red
    );
  }

  private addCargoSupplyCases(): void {
    // Abandoned emergency supplies near the
    // western maintenance wall.

    const cases = [
      { x: -29.7, z: 2.7, rot: 0.15 },
      { x: -29.1, z: 3.8, rot: -0.3 },
      { x: -30.1, z: 4.0, rot: 0.45 }
    ];

    for (const data of cases) {
      const caseGroup = new THREE.Group();

      caseGroup.position.set(
        data.x,
        0.34,
        data.z
      );

      caseGroup.rotation.y = data.rot;
      this.group.add(caseGroup);

      this.box(
        0.95, 0.65, 0.58,
        0, 0, 0,
        this.orange,
        caseGroup
      );

      // Reinforced edges.
      for (const dx of [-0.42, 0.42]) {
        this.box(
          0.07, 0.68, 0.62,
          dx, 0, 0,
          this.darkMetal,
          caseGroup
        );
      }

      // Carrying handle.
      this.box(
        0.3, 0.07, 0.12,
        0, 0.37, 0,
        this.steel,
        caseGroup
      );

      // Emergency marking.
      this.box(
        0.28, 0.08, 0.02,
        0, 0.1, 0.31,
        this.yellow,
        caseGroup
      );
    }
  }

  private addCargoMaintenanceEquipment(): void {
    // Portable maintenance trolley parked
    // against the north wall.

    const trolley = new THREE.Group();

    trolley.position.set(-27.5, 0, -6.6);
    this.group.add(trolley);

    this.box(
      1.4, 0.12, 0.75,
      0, 0.8, 0,
      this.steel,
      trolley
    );

    this.box(
      1.3, 0.12, 0.7,
      0, 0.28, 0,
      this.darkMetal,
      trolley
    );

    for (const x of [-0.6, 0.6]) {
      for (const z of [-0.28, 0.28]) {
        this.cylinder(
          0.13,
          0.1,
          x, 0.13, z,
          this.black,
          'x',
          trolley
        );
      }
    }

    // Toolboxes.
    for (const x of [-0.35, 0.3]) {
      this.box(
        0.48, 0.3, 0.4,
        x, 1.0, 0,
        this.orange,
        trolley
      );

      this.box(
        0.2, 0.05, 0.1,
        x, 1.19, 0,
        this.steel,
        trolley
      );
    }

    // Small scattered tools near the trolley.
    for (let i = 0; i < 6; i++) {
      const x = -28.4 + i * 0.17;
      const z = -5.7 + Math.sin(i * 2.1) * 0.25;

      const tool = this.box(
        0.3, 0.035, 0.06,
        x, 0.055, z,
        i % 2 === 0 ? this.steel : this.black
      );

      tool.rotation.y = i * 0.6;
    }
  }

  private addCargoWarningSigns(): void {
    // High on the north wall, away from shelves.
    const sign = this.createSign(
      'CARGO TRANSFER',
      'OPERATIONS SUSPENDED',
      '#ffad55'
    );

    sign.position.set(
      -25,
      7.2,
      -7.65
    );

    this.group.add(sign);

    // Loading zone marking near western wall.
    this.box(
      2.8, 0.025, 0.1,
      -29.6, 0.07, 0,
      this.yellow
    );

    for (const z of [-0.9, 0.9]) {
      this.box(
        0.1, 0.025, 1.6,
        -29.6, 0.07, z,
        this.yellow
      );
    }
  }

  private addCargoEmergencyDetails(): void {
    // Wall-mounted emergency supply cabinet.
    this.box(
      0.32, 1.2, 0.9,
      -31.35, 3.5, 5.4,
      this.darkMetal
    );

    this.box(
      0.04, 0.9, 0.68,
      -31.16, 3.5, 5.4,
      this.orange
    );

    this.box(
      0.055, 0.24, 0.07,
      -31.12, 3.5, 5.68,
      this.steel
    );

    // Small flickering warning indicator.
    const material = this.red.clone();
    this.warningMaterials.push(material);

    this.box(
      0.38, 0.1, 0.12,
      -31.1, 4.2, 5.4,
      material
    );
  }

  // ============================================
  // CONTROL ROOM
  // ============================================

  private buildControlStory(): void {
    this.addOperatorChairs();
    this.addDataTablets();
    this.addEmergencyShutdownSigns();
    this.addDamagedEquipment();
    this.addControlCabling();
  }

  private addOperatorChairs(): void {
    // Rear operator chairs.
    // Positioned in front of the three
    // rear-wall console stations.

    const chairs = [
      { x: -3.8, z: -27.9, rot: 0.2 },
      { x: 3.8, z: -27.9, rot: -0.35 }
    ];

    for (const data of chairs) {
      this.createChair(
        data.x,
        data.z,
        data.rot
      );
    }

    // One abandoned chair pushed away from
    // the operator stations.
    this.createChair(
      4.6,
      -25.4,
      0.9
    );
  }

  private createChair(
    x: number,
    z: number,
    rotation: number
  ): void {
    const chair = new THREE.Group();

    chair.position.set(x, 0, z);
    chair.rotation.y = rotation;

    this.group.add(chair);

    // Central pedestal.
    this.cylinder(
      0.09, 0.7,
      0, 0.47, 0,
      this.steel,
      'y',
      chair
    );

    // Five-spoke base.
    for (let i = 0; i < 5; i++) {
      const angle =
        (i / 5) * Math.PI * 2;

      const spoke = this.box(
        0.65, 0.08, 0.12,
        Math.cos(angle) * 0.28,
        0.12,
        Math.sin(angle) * 0.28,
        this.darkMetal,
        chair
      );

      spoke.rotation.y = -angle;
    }

    // Seat.
    this.box(
      0.9, 0.16, 0.85,
      0, 0.9, 0,
      this.rubber,
      chair
    );

    // Backrest.
    const back = this.box(
      0.9, 1.0, 0.16,
      0, 1.45, 0.38,
      this.rubber,
      chair
    );

    back.rotation.x = -0.12;

    // Backrest frame.
    this.box(
      0.95, 0.08, 0.18,
      0, 1.9, 0.4,
      this.steel,
      chair
    );

    // Armrests.
    for (const dx of [-0.48, 0.48]) {
      this.box(
        0.12, 0.1, 0.7,
        dx, 1.17, 0,
        this.darkMetal,
        chair
      );

      this.box(
        0.07, 0.27, 0.08,
        dx, 1.02, 0.25,
        this.steel,
        chair
      );
    }
  }

  private addDataTablets(): void {
    // Scattered data tablets on the
    // side operator stations.

    const tablets = [
      { x: -5.7, y: 1.35, z: -26.5, rot: 0.2 },
      { x: 5.7, y: 1.35, z: -22.0, rot: -0.4 },
      { x: -5.7, y: 1.35, z: -22.0, rot: 0.6 }
    ];

    for (const data of tablets) {
      const tablet = new THREE.Group();

      tablet.position.set(
        data.x,
        data.y,
        data.z
      );

      tablet.rotation.y = data.rot;

      this.group.add(tablet);

      this.box(
        0.65, 0.04, 0.42,
        0, 0, 0,
        this.black,
        tablet
      );

      this.box(
        0.56, 0.006, 0.33,
        0, 0.025, 0,
        this.cyan,
        tablet
      );

      // Diagnostic interface lines.
      for (let i = 0; i < 3; i++) {
        this.box(
          0.34 - i * 0.06,
          0.008,
          0.015,
          -0.05,
          0.032,
          -0.1 + i * 0.09,
          i === 0 ? this.red : this.black,
          tablet
        );
      }
    }
  }

  private addEmergencyShutdownSigns(): void {
    // Emergency shutdown warning above
    // the central rear operator station.

    const sign = this.createSign(
      'REACTOR ALERT',
      'MANUAL SHUTDOWN REQUIRED',
      '#ff5949',
      3.6,
      0.9
    );

    sign.position.set(
      0,
      6.6,
      -31.47
    );

    this.group.add(sign);

    // Warning lights below the sign.
    for (const x of [-1.4, 1.4]) {
      const material = this.red.clone();

      this.warningMaterials.push(material);

      this.box(
        0.45, 0.12, 0.12,
        x, 5.95, -31.42,
        material
      );
    }

    // Small emergency instruction placards.
    for (const x of [-5.5, 5.5]) {
      const placard = this.createSign(
        'EVACUATE',
        'SECTOR LOCKDOWN',
        '#ffb05c',
        1.6,
        0.55
      );

      placard.position.set(
        x,
        5.7,
        -31.45
      );

      this.group.add(placard);
    }
  }

  private addDamagedEquipment(): void {
    // Broken console cover near the left
    // rear operator station.

    const cover = this.box(
      1.2, 0.08, 0.6,
      -4.8, 1.3, -28.9,
      this.metal
    );

    cover.rotation.y = 0.35;
    cover.rotation.z = 0.12;

    // Loose metallic fragments.
    for (let i = 0; i < 8; i++) {
      const angle = i * 2.4;

      const x =
        -4.4 + Math.cos(angle) * (0.3 + i * 0.1);

      const z =
        -27.0 + Math.sin(angle) * (0.3 + i * 0.1);

      const fragment = this.box(
        0.15 + (i % 3) * 0.08,
        0.035,
        0.12,
        x,
        0.055,
        z,
        i % 2 === 0 ? this.steel : this.darkMetal
      );

      fragment.rotation.y = angle;
    }

    // Emergency equipment case near the
    // right wall.
    this.box(
      0.85, 0.65, 0.55,
      6.3, 0.35, -24.5,
      this.orange
    );

    this.box(
      0.5, 0.06, 0.1,
      6.3, 0.7, -24.5,
      this.steel
    );
  }

  private addControlCabling(): void {
    // Exposed ceiling service cables.
    // These remain well above the player.

    for (let i = 0; i < 4; i++) {
      this.cable([
        new THREE.Vector3(
          -4.0 + i * 0.14, 8.4, -28.5
        ),
        new THREE.Vector3(
          -3.8 + i * 0.14, 7.5, -28.1
        ),
        new THREE.Vector3(
          -3.3 + i * 0.14, 6.8, -27.7
        ),
        new THREE.Vector3(
          -2.9 + i * 0.14, 7.0, -27.4
        )
      ],
      0.04,
      i === 0 ? this.steel : this.black
      );
    }

    // Power conduits near the side walls.
    for (const x of [-6.2, 6.2]) {
      this.cylinder(
        0.1,
        5.0,
        x, 7.7, -25,
        this.steel,
        'z'
      );

      for (const z of [-27, -25, -23]) {
        this.box(
          0.38, 0.3, 0.16,
          x, 7.7, z,
          this.darkMetal
        );
      }
    }
  }

  update(delta: number): void {
    this.time += delta;

    // Subtle crane movement.
    if (this.cargoHook) {
      this.cargoHook.rotation.z =
        Math.sin(this.time * 0.55) * 0.055;

      this.cargoHook.rotation.x =
        Math.sin(this.time * 0.38) * 0.035;
    }

    // Intermittent warning indicators.
    for (let i = 0; i < this.warningMaterials.length; i++) {
      const material = this.warningMaterials[i];

      const pulse =
        Math.sin(this.time * 3.4 + i * 1.5);

      material.emissiveIntensity =
        0.65 + Math.max(0, pulse) * 1.2;
    }
  }
}
