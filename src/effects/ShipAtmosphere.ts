
import * as THREE from 'three';

type FlickerLight = {
  light: THREE.PointLight;
  baseIntensity: number;
  phase: number;
};

export class ShipAtmosphere {
  public group = new THREE.Group();

  private time = 0;
  private failureTimer = 14;
  private failureDuration = 0;
  private failureTime = 0;
  private isFailing = false;

  private lights: FlickerLight[] = [];
  private warningMaterials: THREE.MeshStandardMaterial[] = [];

  private audioContext?: AudioContext;
  private masterGain?: GainNode;
  private droneOscillators: OscillatorNode[] = [];
  private droneGains: GainNode[] = [];
  private noiseSource?: AudioBufferSourceNode;
  private noiseGain?: GainNode;

  private readonly random = Math.random;

  constructor() {
    this.group.name = 'ShipAtmosphere';

    this.buildEmergencyLights();
    this.buildServiceLights();
  }

  private createFixture(
    x: number,
    y: number,
    z: number,
    color: number,
    intensity: number,
    range: number,
    emergency = false
  ): void {
    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.16, 0.42),
      new THREE.MeshStandardMaterial({
        color: 0x202b35,
        metalness: 0.7,
        roughness: 0.6
      })
    );

    housing.position.set(x, y + 0.12, z);
    housing.userData.solid = false;
    housing.userData.gravitySurface = false;
    this.group.add(housing);

    const material = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: emergency ? 1.1 : 0.65
    });

    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.035, 0.3),
      material
    );

    panel.position.set(x, y, z);
    panel.userData.solid = false;
    panel.userData.gravitySurface = false;

    this.group.add(panel);

    const light = new THREE.PointLight(
      color,
      intensity,
      range,
      2
    );

    light.position.set(x, y - 0.25, z);
    this.group.add(light);

    this.lights.push({
      light,
      baseIntensity: intensity,
      phase: this.random() * Math.PI * 2
    });

    if (emergency) {
      this.warningMaterials.push(material);
    }
  }

  private buildEmergencyLights(): void {
    // Main Engineering Bay.
    for (const x of [-14, 14]) {
      for (const z of [-12, 12]) {
        this.createFixture(
          x, 12.8, z,
          0xff3038, 2.2, 5,
          true
        );
      }
    }

    // Cargo Storage.
    this.createFixture(
      -29, 8.35, -5,
      0xff3930, 2.5, 5,
      true
    );

    // Control Room.
    this.createFixture(
      0, 8.35, -27,
      0xff3038, 2.5, 5,
      true
    );

    // Gravity Laboratory.
    this.createFixture(
      25, 8.3, 5,
      0xff3949, 2.5, 5,
      true
    );
  }

  private buildServiceLights(): void {
    // Main bay.
    for (const x of [-8, 8]) {
      for (const z of [-9, 9]) {
        this.createFixture(
          x, 12.9, z,
          0x8bc8e8, 2.8, 7
        );
      }
    }

    // Side rooms.
    this.createFixture(
      -25, 8.3, 0,
      0x8bc8e8, 3, 7
    );

    this.createFixture(
      0, 8.3, -23,
      0x8bc8e8, 3, 7
    );

    this.createFixture(
      25, 8.3, 0,
      0xa48dff, 3, 7
    );
  }

  // ========================================
  // PROCEDURAL AUDIO
  // ========================================

  public async startAudio(): Promise<void> {
    if (this.audioContext) {
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }
      return;
    }

    const context = new AudioContext();
    this.audioContext = context;

    const master = context.createGain();
    master.gain.value = 0.16;
    master.connect(context.destination);

    this.masterGain = master;

    // Low-frequency machinery drone.
    const frequencies = [42, 57, 84];

    for (let i = 0; i < frequencies.length; i++) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();

      oscillator.type =
        i === 0 ? 'sine' : 'triangle';

      oscillator.frequency.value = frequencies[i];
      gain.gain.value = i === 0 ? 0.14 : 0.025;

      oscillator.connect(gain);
      gain.connect(master);

      oscillator.start();

      this.droneOscillators.push(oscillator);
      this.droneGains.push(gain);
    }

    // Filtered noise for ventilation and
    // distant machinery.
    const length = context.sampleRate * 3;
    const buffer = context.createBuffer(
      1,
      length,
      context.sampleRate
    );

    const samples = buffer.getChannelData(0);

    for (let i = 0; i < length; i++) {
      samples[i] = this.random() * 2 - 1;
    }

    const noise = context.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 250;

    const noiseGain = context.createGain();
    noiseGain.gain.value = 0.035;

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(master);

    noise.start();

    this.noiseSource = noise;
    this.noiseGain = noiseGain;

    await context.resume();
  }

  private playImpact(): void {
    if (!this.audioContext || !this.masterGain) {
      return;
    }

    if (this.audioContext.state !== 'running') {
      return;
    }

    const context = this.audioContext;
    const now = context.currentTime;

    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(
      65, now
    );
    oscillator.frequency.exponentialRampToValueAtTime(
      28, now + 0.55
    );

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(
      0.18, now + 0.02
    );
    gain.gain.exponentialRampToValueAtTime(
      0.0001, now + 0.65
    );

    oscillator.connect(gain);
    gain.connect(this.masterGain);

    oscillator.start(now);
    oscillator.stop(now + 0.7);
  }

  // ========================================
  // ELECTRICAL FAILURES
  // ========================================

  private beginFailure(): void {
  this.isFailing = true;
  this.failureTime = 0;

  this.failureDuration =
    2.5 + Math.random() * 2.5;

  const intensity =
    0.035 + Math.random() * 0.035;

  this.playImpact();

  // Notify the game that the ship
  // has experienced a major malfunction.
  this.onMajorFailure?.(
    intensity,
    this.failureDuration
  );
}

  private updateLights(delta: number): void {
    if (this.isFailing) {
      this.failureTime += delta;

      if (this.failureTime >= this.failureDuration) {
        this.isFailing = false;
        this.failureTimer =
          15 + this.random() * 20;
      }
    } else {
      this.failureTimer -= delta;

      if (this.failureTimer <= 0) {
        this.beginFailure();
      }
    }

    const failureFlicker =
    Math.sin(this.time * 24) > -0.3
    ? 0.0
    : 0.35;

    for (let i = 0; i < this.lights.length; i++) {
      const entry = this.lights[i];

      const subtleFlicker =
        0.94 +
        Math.sin(
          this.time * 2.3 + entry.phase
        ) * 0.06;

      // First seven lights are emergency
      // fixtures; they remain powered when
      // normal service lighting fails.
      const emergency = i < 7;

      const multiplier =
        this.isFailing
          ? emergency
            ? 1.35
            : failureFlicker
          : subtleFlicker;

      entry.light.intensity =
        entry.baseIntensity * multiplier;
    }

    for (let i = 0; i < this.warningMaterials.length; i++) {
      const material = this.warningMaterials[i];

      material.emissiveIntensity =
        this.isFailing
          ? 1.8
          : 0.85 +
            Math.max(
              0,
              Math.sin(this.time * 2.5 + i)
            ) * 0.45;
    }

    // ==========================================
// GLOBAL POWER FAILURE
// ==========================================

const powerLevel = this.isFailing
  ? failureFlicker * 0.25
  : 1;

for (const entry of this.ambientLights) {
  const targetIntensity =
    entry.originalIntensity * powerLevel;

  entry.light.intensity = THREE.MathUtils.damp(
    entry.light.intensity,
    targetIntensity,
    this.isFailing ? 18 : 3,
    delta
  );
}
  }

  private updateAudio(): void {
    if (!this.audioContext) return;

    const now = this.audioContext.currentTime;

    for (let i = 0; i < this.droneOscillators.length; i++) {
      const oscillator = this.droneOscillators[i];

      oscillator.frequency.setTargetAtTime(
        [42, 57, 84][i] +
          Math.sin(this.time * 0.45 + i) * 1.4,
        now,
        0.12
      );
    }

    if (this.noiseGain) {
      this.noiseGain.gain.setTargetAtTime(
        this.isFailing ? 0.075 : 0.035,
        now,
        0.15
      );
    }
  }

  public update(delta: number): void {
    this.time += delta;

    this.updateLights(delta);
    this.updateAudio();
  }

  public dispose(): void {
    for (const oscillator of this.droneOscillators) {
      oscillator.stop();
      oscillator.disconnect();
    }

    this.noiseSource?.stop();
    this.noiseSource?.disconnect();

    this.audioContext?.close();

    this.droneOscillators = [];
    this.droneGains = [];
    this.audioContext = undefined;
  }

  public onMajorFailure?: (
  intensity: number,
  duration: number
) => void;

private ambientLights: {
  light: THREE.Light;
  originalIntensity: number;
}[] = [];

public registerAmbientLight(light: THREE.Light): void {
  this.ambientLights.push({
    light,
    originalIntensity: light.intensity
  });
}
}
