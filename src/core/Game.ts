
import * as THREE from 'three';

import { EngineeringDeck } from '../levels/engineering/EngineeringDeck';
import { PlayerController } from '../player/PlayerController';
import { PhysicsWorld } from '../physics/PhysicsWorld';
import { GravityHUD } from '../ui/GravityHUD';
import { GravityTarget } from '../effects/GravityTarget';
import { PostProcessing } from './PostProcessing';
import { ShipAtmosphere } from '../effects/ShipAtmosphere';

/**
 * Existing atmospheric visuals.
 *
 * Keeps the original floating dust and emergency
 * lights separate from the new shipwide systems.
 *
 * Decorative only:
 * - No physics colliders
 * - No gravity targets
 * - No changes to interactions
 */
class EnvironmentalAtmosphere {
  public group = new THREE.Group();

  private time = 0;

  private dust!: THREE.Points;
  private dustPositions!: Float32Array;
  private dustBase!: Float32Array;

  private emergencyLights: {
    light: THREE.PointLight;
    material: THREE.MeshStandardMaterial;
    phase: number;
  }[] = [];

  constructor() {
    this.group.name = 'EnvironmentalAtmosphere';

    this.createDust();
    this.createEmergencyLights();
  }

  private createDust(): void {
    const count = 280;

    const positions = new Float32Array(count * 3);
    const base = new Float32Array(count * 3);

    const regions = [
      { x: 0, z: 0, w: 34, d: 30, h: 13 },
      { x: -25, z: 0, w: 12, d: 14, h: 8 },
      { x: 25, z: 0, w: 12, d: 14, h: 8 },
      { x: 0, z: -23, w: 14, d: 12, h: 8 }
    ];

    for (let i = 0; i < count; i++) {
      const region = regions[i % regions.length];

      const x =
        region.x +
        (Math.random() - 0.5) * region.w;

      const y =
        0.5 + Math.random() * region.h;

      const z =
        region.z +
        (Math.random() - 0.5) * region.d;

      const index = i * 3;

      positions[index] = x;
      positions[index + 1] = y;
      positions[index + 2] = z;

      base[index] = x;
      base[index + 1] = y;
      base[index + 2] = z;
    }

    this.dustPositions = positions;
    this.dustBase = base;

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(positions, 3)
    );

    const material = new THREE.PointsMaterial({
      color: 0x91a9bd,
      size: 0.035,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      sizeAttenuation: true,
      fog: true
    });

    this.dust = new THREE.Points(
      geometry,
      material
    );

    this.dust.name = 'FloatingDust';
    this.dust.frustumCulled = false;

    this.dust.userData.solid = false;
    this.dust.userData.gravitySurface = false;

    this.group.add(this.dust);
  }

  private addEmergencyLight(
    x: number,
    y: number,
    z: number,
    phase: number
  ): void {
    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.22, 0.34),
      new THREE.MeshStandardMaterial({
        color: 0x1c2631,
        metalness: 0.45,
        roughness: 0.72
      })
    );

    housing.position.set(x, y, z);

    housing.userData.solid = false;
    housing.userData.gravitySurface = false;

    this.group.add(housing);

    const material = new THREE.MeshStandardMaterial({
      color: 0x8f2529,
      emissive: 0xff1b24,
      emissiveIntensity: 0.9,
      roughness: 0.55
    });

    const lens = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.11, 0.26),
      material
    );

    lens.position.set(x, y - 0.15, z);

    lens.userData.solid = false;
    lens.userData.gravitySurface = false;

    this.group.add(lens);

    const light = new THREE.PointLight(
      0xff2535,
      4,
      5,
      2
    );

    light.position.set(x, y - 0.2, z);

    this.group.add(light);

    this.emergencyLights.push({
      light,
      material,
      phase
    });
  }

  private createEmergencyLights(): void {
    // Main Engineering Bay.
    this.addEmergencyLight(
      -14, 10.8, -12, 0.0
    );

    this.addEmergencyLight(
      14, 10.8, 12, 1.3
    );

    // Cargo Storage.
    this.addEmergencyLight(
      -25, 8.1, -6.5, 2.1
    );

    // Gravity Laboratory.
    this.addEmergencyLight(
      25, 8.1, 6.5, 3.4
    );

    // Control Room.
    this.addEmergencyLight(
      0, 8.1, -28, 4.2
    );
  }

  public update(delta: number): void {
    this.time += delta;

    // Slowly drifting dust.
    const positions = this.dustPositions;
    const base = this.dustBase;

    for (let i = 0; i < positions.length / 3; i++) {
      const index = i * 3;
      const phase = i * 1.37;

      positions[index] =
        base[index] +
        Math.sin(
          this.time * 0.16 + phase
        ) * 0.18;

      positions[index + 1] =
        base[index + 1] +
        Math.sin(
          this.time * 0.23 + phase
        ) * 0.13;

      positions[index + 2] =
        base[index + 2] +
        Math.cos(
          this.time * 0.12 + phase
        ) * 0.15;
    }

    const attribute =
      this.dust.geometry.getAttribute(
        'position'
      ) as THREE.BufferAttribute;

    attribute.needsUpdate = true;

    // Existing emergency light animation.
    for (const entry of this.emergencyLights) {
      const t = this.time + entry.phase;

      const slowPulse =
        0.68 + 0.18 * Math.sin(t * 2.1);

      const cycle = (t * 0.47) % 11;

      const dropout =
        cycle > 8.65 && cycle < 8.85
          ? 0.12
          : 1;

      const intensity = Math.max(
        0.05,
        slowPulse * dropout
      );

      entry.light.intensity = 4 * intensity;

      entry.material.emissiveIntensity =
        0.9 * intensity;
    }
  }
}

/**
 * ZERO GRAVITY: BREACH
 *
 * Main game controller.
 *
 * Responsible for:
 * - Scene and renderer
 * - Engineering Deck
 * - Physics
 * - Player movement
 * - Gravity targeting
 * - Environmental atmosphere
 * - Electrical instability
 * - Procedural audio
 * - Post-processing
 */
export class Game {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private postProcessing: PostProcessing;

  private hud: GravityHUD;
  private gravityTarget: GravityTarget;
  private deck: EngineeringDeck;

  private physics: PhysicsWorld;
  private player: PlayerController;

  // Original dust and emergency lighting.
  private environmentalAtmosphere:
    EnvironmentalAtmosphere;

  // New shipwide lighting and audio.
  private shipAtmosphere: ShipAtmosphere;
  private hemisphereLight!: THREE.HemisphereLight;
private fillLight!: THREE.DirectionalLight;

  private clock = new THREE.Clock();
  private accumulator = 0;

  private readonly fixedStep = 1 / 60;

  constructor() {
    // ==========================================
    // SCENE
    // ==========================================

    this.scene = new THREE.Scene();

    const backgroundColor = 0x050a12;

    this.scene.background =
      new THREE.Color(backgroundColor);

    this.scene.fog = new THREE.FogExp2(
      backgroundColor,
      0.018
    );

    // ==========================================
    // CAMERA
    // ==========================================

    this.camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );

    // ==========================================
    // RENDERER
    // ==========================================

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance'
    });

    this.renderer.setSize(
      window.innerWidth,
      window.innerHeight
    );

    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, 1.75)
    );

    this.renderer.shadowMap.enabled = true;

    this.renderer.shadowMap.type =
      THREE.PCFSoftShadowMap;

    this.renderer.toneMapping =
      THREE.ACESFilmicToneMapping;

    this.renderer.toneMappingExposure = 1.05;

    this.renderer.outputColorSpace =
      THREE.SRGBColorSpace;

    document.body.appendChild(
      this.renderer.domElement
    );

    // ==========================================
    // GLOBAL LIGHTING
    // ==========================================

    this.hemisphereLight = new THREE.HemisphereLight(
      0x789cc4,
      0x17202d,
      0.8
    );

    this.scene.add(this.hemisphereLight);

    this.fillLight = new THREE.DirectionalLight(
  0x90b8e0,
  0.55
);

this.fillLight.position.set(-4, 7, 3);
this.fillLight.castShadow = false;

this.scene.add(this.fillLight);


    // ==========================================
    // ENGINEERING DECK
    // ==========================================

    this.deck = new EngineeringDeck();

    this.scene.add(this.deck.group);

    // ==========================================
    // PHYSICS
    // ==========================================

    this.physics = new PhysicsWorld();

    // Only level geometry contributes colliders.
    this.physics.addEnvironment(
      this.deck.group
    );

    // ==========================================
    // GRAVITY HUD AND TARGETING
    // ==========================================

    this.hud = new GravityHUD();

    this.gravityTarget = new GravityTarget(
      this.deck.group
    );

    this.scene.add(
      this.gravityTarget.group
    );

    // ==========================================
    // PLAYER
    // ==========================================

    this.player = new PlayerController(
      this.camera,
      this.scene,
      this.renderer.domElement,
      this.physics,
      this.hud,
      this.gravityTarget
    );

    this.player.syncCamera();

    // ==========================================
    // ORIGINAL ENVIRONMENTAL ATMOSPHERE
    // ==========================================

    this.environmentalAtmosphere =
      new EnvironmentalAtmosphere();

    // Keep decorative effects outside deck.group.
    // This prevents them from affecting
    // physics or gravity targeting.
    this.scene.add(
      this.environmentalAtmosphere.group
    );

    // ==========================================
    // NEW SHIPWIDE ATMOSPHERE
    // ==========================================

    this.shipAtmosphere = new ShipAtmosphere();

    this.scene.add(
      this.shipAtmosphere.group
    );

    this.shipAtmosphere.registerAmbientLight(
  this.hemisphereLight
);

this.shipAtmosphere.registerAmbientLight(
  this.fillLight
);

    // Synchronise electrical failures with
// cinematic camera tremors.
this.shipAtmosphere.onMajorFailure = (
  intensity,
  duration
) => {
  this.player.triggerCameraShake(
    intensity,
    duration
  );
};

    // ==========================================
    // AUDIO INITIALIZATION
    // ==========================================

    // Browsers require user interaction before
    // starting Web Audio.
    //
    // The first pointer or keyboard interaction
    // starts the ship's procedural ambience.

    const startAudio = () => {
      void this.shipAtmosphere
        .startAudio()
        .catch((error: unknown) => {
          console.warn(
            'Unable to start ship ambience:',
            error
          );
        });

      window.removeEventListener(
        'pointerdown',
        startAudio
      );

      window.removeEventListener(
        'keydown',
        startAudio
      );
    };

    window.addEventListener(
      'pointerdown',
      startAudio
    );

    window.addEventListener(
      'keydown',
      startAudio
    );

    // ==========================================
    // POST-PROCESSING
    // ==========================================

    this.postProcessing = new PostProcessing(
      this.renderer,
      this.scene,
      this.camera
    );

    // ==========================================
    // WINDOW RESIZE
    // ==========================================

    window.addEventListener('resize', () => {
      const width = window.innerWidth;
      const height = window.innerHeight;

      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();

      this.renderer.setSize(
        width,
        height
      );

      this.postProcessing.resize(
        width,
        height
      );
    });

    // ==========================================
    // START GAME LOOP
    // ==========================================

    this.animate();
  }

  // ==========================================
  // MAIN GAME LOOP
  // ==========================================

  private animate = () => {
    requestAnimationFrame(this.animate);

    const delta = Math.min(
      this.clock.getDelta(),
      0.1
    );

    this.accumulator += delta;

    // ------------------------------------------
    // FIXED PHYSICS UPDATE
    // ------------------------------------------

    while (this.accumulator >= this.fixedStep) {
      this.player.update(this.fixedStep);

      this.physics.world.timestep =
        this.fixedStep;

      this.physics.world.step();

      this.accumulator -= this.fixedStep;
    }

    // ------------------------------------------
    // PLAYER CAMERA
    // ------------------------------------------

    this.player.syncCamera(delta);

    // ------------------------------------------
    // GRAVITY TARGETING
    // ------------------------------------------

    this.gravityTarget.update(this.camera);

    const target = this.gravityTarget.getHit();

    this.hud.setTarget(
      target !== null,
      target?.label ?? ''
    );

    // ------------------------------------------
    // ENGINEERING DECK ANIMATIONS
    // ------------------------------------------

    this.deck.update(delta);

    // ------------------------------------------
    // ORIGINAL ENVIRONMENTAL EFFECTS
    // ------------------------------------------

    this.environmentalAtmosphere.update(
      delta
    );

    // ------------------------------------------
    // NEW SHIPWIDE ATMOSPHERE
    // ------------------------------------------

    this.shipAtmosphere.update(delta);

    // ------------------------------------------
    // FINAL RENDER
    // ------------------------------------------

    this.postProcessing.render(delta);
  };
}
