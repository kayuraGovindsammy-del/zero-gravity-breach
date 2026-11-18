
import * as THREE from 'three';
import { ReactorAssembly } from './ReactorAssembly';
import { Storage } from './Storage';
import { ControlRoom } from './ControlRoom';
import { GravityLaboratory } from './GravityLaboratory';
import { EngineeringDetails } from '../EngineeringDetails';
import { EnvironmentalDamage } from '../../effects/EnvironmentalDamage';
import { ShipArchitecture } from '../ShipArchitecture';
import { ReactorEmergencyDetails } from './ReactorEmergencyDetails';
export class EngineeringDeck {
  group = new THREE.Group();

  private reactor: ReactorAssembly;
  private storage: Storage;
  private controlRoom: ControlRoom;
  private gravityLab: GravityLaboratory;
  private engineeringDetails: EngineeringDetails;
  private environmentalDamage: EnvironmentalDamage;
  private shipArchitecture: ShipArchitecture;
  private reactorEmergency!: ReactorEmergencyDetails;

  private warningLights: THREE.PointLight[] = [];
  private t = 0;

  private hull = new THREE.MeshStandardMaterial({
    color: 0x253849,
    metalness: 0.65,
    roughness: 0.53
  });

  private trim = new THREE.MeshStandardMaterial({
    color: 0x40566a,
    metalness: 0.8,
    roughness: 0.38
  });

  private dark = new THREE.MeshStandardMaterial({
    color: 0x101d2b,
    metalness: 0.65,
    roughness: 0.58
  });

  private glow = new THREE.MeshStandardMaterial({
    color: 0x6acaff,
    emissive: 0x147fca,
    emissiveIntensity: 2.5
  });

  private red = new THREE.MeshStandardMaterial({
    color: 0xb94a32,
    emissive: 0x9d240e,
    emissiveIntensity: 1.7
  });

  constructor() {
    // Main bay x [-18,18], z [-16,16], y [0,14].
    // Three adjoining rooms.

    this.room(
      0, 0, 36, 32, 14,
      'MAIN ENGINEERING',
      [
        { side: 'north', center: 0, width: 5 },
        { side: 'west', center: 0, width: 5 },
        { side: 'east', center: 0, width: 5 }
      ]
    );

    this.room(
      -25, 0, 14, 16, 9,
      'CARGO STORAGE',
      [{ side: 'east', center: 0, width: 5 }]
    );

    this.room(
      25, 0, 14, 16, 9,
      'GRAVITY LAB',
      [{ side: 'west', center: 0, width: 5 }]
    );

    this.room(
      0, -23, 16, 14, 9,
      'CONTROL ROOM',
      [{ side: 'south', center: 0, width: 5 }]
    );

    // Main reactor.
    this.reactor = new ReactorAssembly();
    this.group.add(this.reactor.group);

    // Cargo Storage.
    this.storage = new Storage();
    this.group.add(this.storage.group);

    // Control Room.
    this.controlRoom = new ControlRoom();
    this.group.add(this.controlRoom.group);

    this.reactorEmergency = new ReactorEmergencyDetails();
    this.group.add(this.reactorEmergency.group);

    // Neutral fill lighting to reveal Control Room surfaces.
    const controlFill = new THREE.PointLight(
      0xc8dcff,
      35,
      12,
      2
    );

    controlFill.position.set(0, 5.5, -24);
    this.group.add(controlFill);

    // Gravity Laboratory.
    this.gravityLab = new GravityLaboratory();
    this.group.add(this.gravityLab.group);

    // Main Engineering Bay decorations.
    this.engineeringDetails = new EngineeringDetails();
    this.group.add(this.engineeringDetails.group);

    this.addDecor();
    // Environmental damage and atmosphere.
    this.environmentalDamage = new EnvironmentalDamage();
    this.group.add(this.environmentalDamage.group);

    // Detailed spaceship architectural layer.
this.shipArchitecture = new ShipArchitecture();
this.group.add(this.shipArchitecture.group);
  }

  private box(
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    solid = true,
    target = false,
    label = ''
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      mat
    );

    mesh.position.set(x, y, z);

    mesh.castShadow = true;
    mesh.receiveShadow = true;

    mesh.userData.solid = solid;
    mesh.userData.gravitySurface = target;
    mesh.userData.gravityLabel = label;

    this.group.add(mesh);

    return mesh;
  }

  private room(
    cx: number,
    cz: number,
    w: number,
    d: number,
    h: number,
    name: string,
    doors: {
      side: string;
      center: number;
      width: number;
    }[]
  ): void {
    // Floor and ceiling.
    this.box(
      w, 0.5, d,
      cx, -0.25, cz,
      this.hull,
      true,
      true,
      name + ' FLOOR'
    );

    this.box(
      w, 0.5, d,
      cx, h + 0.25, cz,
      this.hull,
      true,
      true,
      name + ' CEILING'
    );

    const thickness = 0.5;
    const doorHeight = 5.5;

    const wall = (side: string) => {
      const alongZ =
        side === 'east' || side === 'west';

      const length = alongZ ? d : w;
      const center = alongZ ? cz : cx;

      const fixed = alongZ
        ? cx + (side === 'east' ? w / 2 : -w / 2)
        : cz + (side === 'south' ? d / 2 : -d / 2);

      const opening = doors.find(
        value => value.side === side
      );

      const segment = (
        start: number,
        end: number,
        height: number,
        cy: number
      ) => {
        if (end - start < 0.01) return;

        const p = (start + end) / 2;

        if (alongZ) {
          this.box(
            thickness,
            height,
            end - start,
            fixed,
            cy,
            p,
            this.hull,
            true,
            true,
            name + ' WALL'
          );
        } else {
          this.box(
            end - start,
            height,
            thickness,
            p,
            cy,
            fixed,
            this.hull,
            true,
            true,
            name + ' WALL'
          );
        }
      };

      if (opening) {
        const a = center - length / 2;
        const b = center + length / 2;

        const openingStart =
          center + opening.center - opening.width / 2;

        const openingEnd =
          center + opening.center + opening.width / 2;

        segment(a, openingStart, h, h / 2);
        segment(openingEnd, b, h, h / 2);

        // Wall section above the doorway.
        segment(
          openingStart,
          openingEnd,
          h - doorHeight,
          (h + doorHeight) / 2
        );
      } else {
        segment(
          center - length / 2,
          center + length / 2,
          h,
          h / 2
        );
      }
    };

    ['north', 'south', 'west', 'east'].forEach(wall);

    // Main room illumination.
    const light = new THREE.PointLight(
      name === 'GRAVITY LAB'
        ? 0x9966ff
        : 0x7cb9e7,
      name === 'CARGO STORAGE' ? 85 : 145,
      23
    );

    light.position.set(cx, h - 1, cz);
    this.group.add(light);

    // Ceiling lighting strips.
    for (let i = -1; i <= 1; i++) {
      this.box(
        1.9, 0.13, 0.5,
        cx + i * w / 4,
        h - 0.12,
        cz,
        this.glow,
        false
      );
    }

    // Ceiling and floor ribs.
    // Decorative only: no physics obstacles.
    for (let i = -2; i <= 2; i++) {
      const x = cx + i * w / 6;

      this.box(
        0.22, 0.12, d - 0.9,
        x, h - 0.13, cz,
        this.trim,
        false
      );

      this.box(
        0.12, 0.045, d - 0.9,
        x, 0.035, cz,
        this.trim,
        false
      );
    }

    // Perimeter emergency lamps.
    for (const dx of [-w * 0.36, w * 0.36]) {
      this.box(
        1.3, 0.14, 0.14,
        cx + dx,
        h - 1,
        cz - d / 2 + 0.4,
        this.red,
        false
      );

      const lamp = new THREE.PointLight(
        0xff562b,
        18,
        9
      );

      lamp.position.set(
        cx + dx,
        h - 1,
        cz - d / 2 + 1
      );

      this.group.add(lamp);
      this.warningLights.push(lamp);
    }
  }

  private addDecor(): void {
    // Main Engineering Bay machinery.
    // Cargo Storage crates are handled by Storage.ts.
    for (const [x, z, w, h, d] of [
      [-11, 8, 3, 2.2, 3],
      [-12, 11, 3, 1.5, 2],
      [11, 10, 3, 2.5, 2]
    ]) {
      this.box(
        w, h, d,
        x, h / 2, z,
        this.dark,
        true
      );

      this.box(
        w * 0.8,
        0.09,
        d * 0.8,
        x,
        h + 0.055,
        z,
        this.trim,
        false
      );
    }

    // Wall-mounted supports.
    for (const z of [-10, -5, 5, 10]) {
      this.box(
        0.4, 7, 0.4,
        -17.55, 5, z,
        this.trim,
        false
      );

      this.box(
        0.4, 7, 0.4,
        17.55, 5, z,
        this.trim,
        false
      );
    }

    // Overhead pipes and conduits.
    const pipeMaterial =
      new THREE.MeshStandardMaterial({
        color: 0x708797,
        metalness: 0.9,
        roughness: 0.3
      });

    for (const x of [-14, 14]) {
      for (const y of [10.5, 12]) {
        const pipe = new THREE.Mesh(
          new THREE.CylinderGeometry(
            0.19,
            0.19,
            29,
            12
          ),
          pipeMaterial
        );

        pipe.rotation.x = Math.PI / 2;
        pipe.position.set(x, y, 0);

        pipe.castShadow = true;
        pipe.userData.solid = false;

        this.group.add(pipe);
      }
    }

    // Elevated platform for gravity-shifting exploration.
    this.box(
      9, 0.45, 3,
      0, 9, -12,
      this.trim,
      true
    );

    this.box(
      2, 0.15, 1.1,
      0, 9.3, -12,
      this.glow,
      false
    );

    // Control Room consoles are created exclusively
    // by ControlRoom.ts to avoid duplicate geometry.

    // Sealed access door at the rear of the Control Room.
    // Decorative only; existing room walls retain physics.
    this.box(
      4.8, 5.0, 0.12,
      0, 2.5, -31.35,
      this.dark,
      false
    );

    // Sealed door frame.
    this.box(
      5.2, 0.25, 0.25,
      0, 5.1, -31.2,
      this.trim,
      false
    );

    this.box(
      0.25, 5.2, 0.25,
      -2.6, 2.6, -31.2,
      this.trim,
      false
    );

    this.box(
      0.25, 5.2, 0.25,
      2.6, 2.6, -31.2,
      this.trim,
      false
    );

    // Small warning indicator instead of a glowing red wall.
    this.box(
      1.1, 0.12, 0.08,
      0, 4.6, -31.12,
      this.red,
      false
    );
  }

  update(dt: number): void {
    this.t += dt;

    // Reactor plasma and containment ring animation.
    this.reactor.update(dt);

    // Main Engineering emergency lights.
    for (let i = 0; i < this.warningLights.length; i++) {
      this.warningLights[i].intensity =
        13 +
        8 * Math.max(
          0,
          Math.sin(this.t * 2.4 + i)
        );
    }

    // Room animations.
    this.storage.update(dt);
    this.controlRoom.update(dt);
    this.gravityLab.update(dt);
    this.engineeringDetails.update(dt);
    this.environmentalDamage.update(dt);
    this.reactorEmergency.update(dt);
  }
}
