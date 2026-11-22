
import * as THREE from 'three';
import * as RAPIER from '@dimforge/rapier3d-compat';

import { PhysicsWorld } from '../physics/PhysicsWorld';
import { GravityHUD } from '../ui/GravityHUD';
import { GravityTarget } from '../effects/GravityTarget';

export class PlayerController {
  public camera: THREE.PerspectiveCamera;
  public flashlight: THREE.SpotLight;

  private physics: PhysicsWorld;
  private canvas: HTMLCanvasElement;

  private hud: GravityHUD;
  private gravityTarget: GravityTarget;

  private keys = new Set<string>();

  private up = new THREE.Vector3(0, 1, 0);
  private gravity = new THREE.Vector3(0, -1, 0);

  private verticalSpeed = 0;
  private grounded = false;

  private yaw = 0;
  private pitch = 0;

  private frame = new THREE.Quaternion();
  private targetCameraRotation = new THREE.Quaternion();

  private readonly speed = 5;
  private readonly jumpSpeed = 6;
  private readonly gravityStrength = 18;
  private readonly eyeOffset = 0.55;

  private body: RAPIER.RigidBody;
  private collider: RAPIER.Collider;

  // ==========================================
  // CINEMATIC CAMERA EFFECTS
  // ==========================================

  private cameraTime = 0;

  private shakeIntensity = 0;
  private shakeDuration = 0;
  private shakeElapsed = 0;

  private nextTremor = 12;

  private landingIntensity = 0;
  private gravityShiftPulse = 0;

  private wasGrounded = false;
  private previousVerticalSpeed = 0;

  private readonly baseFov: number;

  private readonly shakeOffset = new THREE.Vector3();
  private readonly shakeRotation = new THREE.Quaternion();

  constructor(
    camera: THREE.PerspectiveCamera,
    scene: THREE.Scene,
    canvas: HTMLCanvasElement,
    physics: PhysicsWorld,
    hud: GravityHUD,
    gravityTarget: GravityTarget
  ) {
    this.camera = camera;
    this.canvas = canvas;
    this.physics = physics;

    this.hud = hud;
    this.gravityTarget = gravityTarget;

    this.baseFov = camera.fov;

    // ==========================================
    // PHYSICS BODY
    // ==========================================

    this.body = physics.world.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased()
        .setTranslation(0, 1.15, 5)
    );

    this.collider = physics.world.createCollider(
      RAPIER.ColliderDesc.capsule(0.65, 0.35),
      this.body
    );

    // ==========================================
    // FLASHLIGHT
    // ==========================================

    this.flashlight = new THREE.SpotLight(
      0xffffff,
      900,
      35,
      Math.PI / 5,
      0.65,
      2
    );

    this.flashlight.position.set(
      0.12,
      -0.15,
      -0.1
    );

    this.flashlight.target.position.set(
      0,
      -0.1,
      -10
    );

    this.flashlight.castShadow = true;

    this.flashlight.shadow.mapSize.set(
      1024,
      1024
    );

    this.flashlight.shadow.bias = -0.0002;
    this.flashlight.shadow.normalBias = 0.02;

    this.flashlight.shadow.camera.near = 0.1;
    this.flashlight.shadow.camera.far = 35;

    camera.add(this.flashlight);
    camera.add(this.flashlight.target);

    scene.add(camera);

    // ==========================================
    // INITIAL GRAVITY
    // ==========================================

    this.physics.setUpDirection(this.up);

    this.updateTargetRotation();

    this.camera.quaternion.copy(
      this.targetCameraRotation
    );

    // ==========================================
    // POINTER LOCK
    // ==========================================

    canvas.addEventListener('click', () => {
      void canvas.requestPointerLock();
    });

    // ==========================================
    // MOUSE LOOK
    // ==========================================

    document.addEventListener(
      'mousemove',
      (event) => {
        if (
          document.pointerLockElement !== canvas
        ) {
          return;
        }

        this.yaw -= event.movementX * 0.002;
        this.pitch -= event.movementY * 0.002;

        this.pitch = THREE.MathUtils.clamp(
          this.pitch,
          -Math.PI / 2 + 0.05,
          Math.PI / 2 - 0.05
        );

        this.updateTargetRotation();
      }
    );

    // ==========================================
    // KEYBOARD INPUT
    // ==========================================

    document.addEventListener(
      'keydown',
      (event) => {
        if (
          ['Space', 'KeyG'].includes(event.code)
        ) {
          event.preventDefault();
        }

        this.keys.add(event.code);

        if (
          event.code === 'KeyF' &&
          !event.repeat
        ) {
          this.flashlight.visible =
            !this.flashlight.visible;
        }

        if (
          event.code === 'Space' &&
          !event.repeat &&
          this.grounded
        ) {
          this.verticalSpeed = this.jumpSpeed;
          this.grounded = false;
        }

        if (
          event.code === 'KeyG' &&
          !event.repeat &&
          document.pointerLockElement === this.canvas
        ) {
          this.shiftGravity();
        }
      }
    );

    document.addEventListener(
      'keyup',
      (event) => {
        this.keys.delete(event.code);
      }
    );

    window.addEventListener('blur', () => {
      this.keys.clear();
    });
  }

  // ==========================================
  // CAMERA ORIENTATION
  // ==========================================

  private updateTargetRotation(): void {
    const yawRotation = new THREE.Quaternion()
      .setFromAxisAngle(
        new THREE.Vector3(0, 1, 0),
        this.yaw
      );

    const pitchRotation = new THREE.Quaternion()
      .setFromAxisAngle(
        new THREE.Vector3(1, 0, 0),
        this.pitch
      );

    this.targetCameraRotation
      .copy(this.frame)
      .multiply(yawRotation)
      .multiply(pitchRotation);
  }

  // ==========================================
  // GRAVITY SHIFTING
  // ==========================================

  private shiftGravity(): void {
    // Refresh targeting immediately.
    this.gravityTarget.update(this.camera);

    const hit = this.gravityTarget.getHit();

    if (!hit) return;

    const axis = hit.normal.clone();

    if (axis.dot(this.up) > 0.99) {
      return;
    }

    const forward = new THREE.Vector3(
      0, 0, -1
    ).applyQuaternion(this.camera.quaternion);

    let projectedForward = forward.clone()
      .addScaledVector(
        axis,
        -forward.dot(axis)
      );

    if (
      projectedForward.lengthSq() < 0.001
    ) {
      const right = new THREE.Vector3(
        1, 0, 0
      ).applyQuaternion(
        this.camera.quaternion
      );

      projectedForward = right.cross(axis);
    }

    projectedForward.normalize();

    const right = projectedForward.clone()
      .cross(axis)
      .normalize();

    const backward =
      projectedForward.clone().negate();

    const rotationMatrix = new THREE.Matrix4()
      .makeBasis(
        right,
        axis,
        backward
      );

    this.frame.setFromRotationMatrix(
      rotationMatrix
    );

    this.up.copy(axis);
    this.gravity.copy(axis).negate();

    this.yaw = 0;
    this.pitch = 0;

    this.verticalSpeed = 0;
    this.grounded = false;
    this.wasGrounded = false;

    this.physics.setUpDirection(this.up);

    const capsuleRotation =
      new THREE.Quaternion()
        .setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          this.up
        );

    this.collider.setRotation({
      x: capsuleRotation.x,
      y: capsuleRotation.y,
      z: capsuleRotation.z,
      w: capsuleRotation.w
    });

    this.updateTargetRotation();

    // Cinematic gravity-shift effect.
    this.gravityShiftPulse = 1;

    this.triggerCameraShake(
      0.035,
      0.35
    );

    // Preserve existing HUD behavior.
    this.hud.setGravity(this.up);
    this.hud.triggerShift();
  }

  // ==========================================
  // CAMERA SHAKE API
  // ==========================================

  public triggerCameraShake(
    intensity: number,
    duration: number
  ): void {
    this.shakeIntensity = Math.max(
      this.shakeIntensity,
      intensity
    );

    this.shakeDuration = Math.max(
      this.shakeDuration,
      duration
    );

    this.shakeElapsed = 0;
  }

  // ==========================================
  // SHIP TREMORS
  // ==========================================

  private updateTremors(delta: number): void {
    this.nextTremor -= delta;

    if (this.nextTremor > 0) {
      return;
    }

    // Occasional distant hull vibrations.
    const intensity =
      0.018 + Math.random() * 0.025;

    const duration =
      0.35 + Math.random() * 0.45;

    this.triggerCameraShake(
      intensity,
      duration
    );

    this.nextTremor =
      15 + Math.random() * 22;
  }

  // ==========================================
  // PHYSICS MOVEMENT
  // ==========================================

  public update(delta: number): void {
    const dt = Math.min(delta, 0.05);

    const input = new THREE.Vector3();

    if (
      document.pointerLockElement === this.canvas
    ) {
      if (this.keys.has('KeyW')) input.z -= 1;
      if (this.keys.has('KeyS')) input.z += 1;
      if (this.keys.has('KeyA')) input.x -= 1;
      if (this.keys.has('KeyD')) input.x += 1;
    }

    const movement = new THREE.Vector3();

    if (input.lengthSq() > 0) {
      input.normalize();

      const walkingRotation = this.frame.clone()
        .multiply(
          new THREE.Quaternion()
            .setFromAxisAngle(
              new THREE.Vector3(0, 1, 0),
              this.yaw
            )
        );

      movement.copy(input)
        .applyQuaternion(walkingRotation)
        .multiplyScalar(this.speed * dt);
    }

    this.previousVerticalSpeed =
      this.verticalSpeed;

    this.verticalSpeed -=
      this.gravityStrength * dt;

    movement.addScaledVector(
      this.up,
      this.verticalSpeed * dt
    );

    this.physics.controller.computeColliderMovement(
      this.collider,
      {
        x: movement.x,
        y: movement.y,
        z: movement.z
      }
    );

    const corrected =
      this.physics.controller.computedMovement();

    const position = this.body.translation();

    this.body.setNextKinematicTranslation({
      x: position.x + corrected.x,
      y: position.y + corrected.y,
      z: position.z + corrected.z
    });

    this.grounded =
      this.physics.controller.computedGrounded();

    // Detect landing.
    if (
      this.grounded &&
      !this.wasGrounded &&
      this.previousVerticalSpeed < -3
    ) {
      const impact = Math.min(
        Math.abs(this.previousVerticalSpeed) / 15,
        1
      );

      this.landingIntensity = Math.max(
        this.landingIntensity,
        impact
      );

      this.triggerCameraShake(
        0.015 + impact * 0.025,
        0.18
      );
    }

    this.wasGrounded = this.grounded;

    if (
      this.grounded &&
      this.verticalSpeed < 0
    ) {
      this.verticalSpeed = 0;
    }
  }

  // ==========================================
  // CINEMATIC CAMERA ANIMATION
  // ==========================================

  private updateCameraEffects(
    delta: number
  ): void {
    this.cameraTime += delta;

    // Subtle idle breathing motion.
    const breathing =
      Math.sin(this.cameraTime * 1.3) *
      0.003;

    // Landing compression.
    const landingOffset =
      -Math.sin(
        this.landingIntensity * Math.PI
      ) * this.landingIntensity * 0.055;

    this.landingIntensity = Math.max(
      0,
      this.landingIntensity - delta * 2.8
    );

    // Gravity-shift visual pulse.
    const shift = this.gravityShiftPulse;

    this.gravityShiftPulse = Math.max(
      0,
      shift - delta * 1.8
    );

    // Decaying camera shake.
    let shakeAmount = 0;

    if (
      this.shakeElapsed < this.shakeDuration
    ) {
      this.shakeElapsed += delta;

      const progress = Math.min(
        this.shakeElapsed /
          Math.max(this.shakeDuration, 0.001),
        1
      );

      shakeAmount =
        this.shakeIntensity *
        Math.pow(1 - progress, 2);
    } else {
      this.shakeIntensity = 0;
      this.shakeDuration = 0;
    }

    // Smooth vibration rather than random
    // jumps between frames.
    this.shakeOffset.set(
      Math.sin(this.cameraTime * 43) *
        shakeAmount,
      Math.sin(this.cameraTime * 37 + 1.2) *
        shakeAmount * 0.65,
      Math.cos(this.cameraTime * 31) *
        shakeAmount * 0.35
    );

    // Effects are expressed in the camera's
    // local coordinate system.
    const localOffset = new THREE.Vector3(
      this.shakeOffset.x,
      breathing +
        landingOffset +
        this.shakeOffset.y,
      this.shakeOffset.z
    );

    localOffset.applyQuaternion(
      this.camera.quaternion
    );

    this.camera.position.add(localOffset);

    // Small rotational vibration.
    const shakeEuler = new THREE.Euler(
      Math.sin(this.cameraTime * 35) *
        shakeAmount * 0.2,
      Math.cos(this.cameraTime * 29) *
        shakeAmount * 0.2,
      Math.sin(this.cameraTime * 33) *
        shakeAmount * 0.15,
      'XYZ'
    );

    this.shakeRotation.setFromEuler(
      shakeEuler
    );

    this.camera.quaternion.multiply(
      this.shakeRotation
    );

    // Short FOV pulse when changing gravity.
    const targetFov =
      this.baseFov + shift * 3;

    this.camera.fov = THREE.MathUtils.damp(
      this.camera.fov,
      targetFov,
      8,
      delta
    );

    this.camera.updateProjectionMatrix();
  }

  // ==========================================
  // CAMERA SYNCHRONIZATION
  // ==========================================

  public syncCamera(
    delta = 1 / 60
  ): void {
    const position = this.body.translation();

    // Always reset the camera position from
    // the physical body before adding effects.
    // This prevents camera-shake drift.
    this.camera.position.set(
      position.x + this.up.x * this.eyeOffset,
      position.y + this.up.y * this.eyeOffset,
      position.z + this.up.z * this.eyeOffset
    );

    const blend =
      1 - Math.exp(-8 * delta);

    // First remove the previous frame's
    // temporary shake rotation.
    this.camera.quaternion.multiply(
      this.shakeRotation.clone().invert()
    );

    // Preserve smooth gravity transitions.
    this.camera.quaternion.slerp(
      this.targetCameraRotation,
      blend
    );

    // Reset before applying the new shake.
    this.shakeRotation.identity();

    // Apply cinematic effects only after
    // physical camera synchronization.
    this.updateCameraEffects(delta);
  }
}
