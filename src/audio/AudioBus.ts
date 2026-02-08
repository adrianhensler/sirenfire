/**
 * AudioBus - Web Audio API wrapper for procedural sound generation.
 * Handles all game audio: SFX, atmospheric loops, mute, and pause ducking.
 */

class AudioBusManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private atmosphericGain: GainNode | null = null;

  // Atmospheric loops
  private sirenOscillator: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private staticSource: AudioBufferSourceNode | null = null;
  private staticGain: GainNode | null = null;
  private staticBuffer: AudioBuffer | null = null;

  // State
  private muted: boolean = false;
  private ducked: boolean = false;
  private initialized: boolean = false;

  /**
   * Initialize the audio context.
   * Must be called after user interaction (click/key press).
   */
  async init(): Promise<void> {
    if (this.initialized) return;

    try {
      this.ctx = new AudioContext();

      // Create gain nodes for mixing
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.atmosphericGain = this.ctx.createGain();

      // Connect gain hierarchy: sfx/atmospheric → master → destination
      this.sfxGain.connect(this.masterGain);
      this.atmosphericGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Set initial volumes
      this.masterGain.gain.value = 1.0;
      this.sfxGain.gain.value = 0.6;
      this.atmosphericGain.gain.value = 0.3;

      // Generate static noise buffer
      await this.generateStaticBuffer();

      // Start atmospheric loops
      this.startAtmosphericLoops();

      this.initialized = true;
    } catch (error) {
      console.error('Failed to initialize audio:', error);
    }
  }

  /**
   * Generate static noise buffer for atmospheric layer.
   */
  private async generateStaticBuffer(): Promise<void> {
    if (!this.ctx) return;

    const sampleRate = this.ctx.sampleRate;
    const duration = 2; // 2-second loop
    const bufferSize = sampleRate * duration;

    this.staticBuffer = this.ctx.createBuffer(1, bufferSize, sampleRate);
    const data = this.staticBuffer.getChannelData(0);

    // Generate pink noise (more natural than white noise)
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      b6 = white * 0.115926;
      data[i] = pink * 0.11; // Scale down
    }
  }

  /**
   * Start atmospheric sound loops (siren and static).
   */
  private startAtmosphericLoops(): void {
    if (!this.ctx || !this.atmosphericGain) return;

    // Siren oscillator (low frequency sweep)
    this.sirenOscillator = this.ctx.createOscillator();
    this.sirenGain = this.ctx.createGain();

    this.sirenOscillator.type = 'sine';
    this.sirenOscillator.frequency.value = 220; // A3
    this.sirenGain.gain.value = 0.0; // Start silent

    this.sirenOscillator.connect(this.sirenGain);
    this.sirenGain.connect(this.atmosphericGain);
    this.sirenOscillator.start();

    // Animate siren pitch (slow sweep)
    this.animateSirenPitch();

    // Static noise loop
    if (this.staticBuffer) {
      this.staticSource = this.ctx.createBufferSource();
      this.staticGain = this.ctx.createGain();

      this.staticSource.buffer = this.staticBuffer;
      this.staticSource.loop = true;
      this.staticGain.gain.value = 0.0; // Start silent

      this.staticSource.connect(this.staticGain);
      this.staticGain.connect(this.atmosphericGain);
      this.staticSource.start();
    }
  }

  /**
   * Animate siren pitch with slow sweep.
   */
  private animateSirenPitch(): void {
    if (!this.ctx || !this.sirenOscillator) return;

    const now = this.ctx.currentTime;
    const duration = 4; // 4-second cycle

    // Sweep from 220Hz to 280Hz and back
    this.sirenOscillator.frequency.setValueAtTime(220, now);
    this.sirenOscillator.frequency.linearRampToValueAtTime(280, now + duration / 2);
    this.sirenOscillator.frequency.linearRampToValueAtTime(220, now + duration);

    // Schedule next cycle
    setTimeout(() => this.animateSirenPitch(), duration * 1000);
  }

  /**
   * Update atmospheric volume based on city damage (0-24 hits).
   */
  updateAtmosphericIntensity(totalDamage: number): void {
    if (!this.ctx || !this.sirenGain || !this.staticGain) return;

    const now = this.ctx.currentTime;
    const normalizedDamage = Math.min(totalDamage / 24, 1.0);

    // Siren: ramps from 0 to 0.4 volume
    const sirenVolume = normalizedDamage * 0.4;
    this.sirenGain.gain.linearRampToValueAtTime(sirenVolume, now + 0.5);

    // Static: ramps from 0 to 0.6 volume
    const staticVolume = normalizedDamage * 0.6;
    this.staticGain.gain.linearRampToValueAtTime(staticVolume, now + 0.5);
  }

  /**
   * Play launch sound (low "thunk").
   */
  playLaunch(): void {
    if (!this.ctx || this.muted) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(80, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.15);

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);

    osc.connect(gain);
    gain.connect(this.sfxGain!);

    osc.start(now);
    osc.stop(now + 0.15);
  }

  /**
   * Play intercept sound (high "snap").
   */
  playIntercept(): void {
    if (!this.ctx || this.muted) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(1200, now);
    osc.frequency.exponentialRampToValueAtTime(400, now + 0.08);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);

    osc.connect(gain);
    gain.connect(this.sfxGain!);

    osc.start(now);
    osc.stop(now + 0.08);
  }

  /**
   * Play impact sound (mid "thud").
   */
  playImpact(): void {
    if (!this.ctx || this.muted) return;

    const now = this.ctx.currentTime;

    // Two-layer sound: low boom + noise burst
    // Layer 1: Low boom
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.2);

    oscGain.gain.setValueAtTime(0.4, now);
    oscGain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);

    osc.connect(oscGain);
    oscGain.connect(this.sfxGain!);

    osc.start(now);
    osc.stop(now + 0.2);

    // Layer 2: Noise burst
    const noiseBuffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.1, this.ctx.sampleRate);
    const noiseData = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseData.length; i++) {
      noiseData[i] = Math.random() * 2 - 1;
    }

    const noiseSource = this.ctx.createBufferSource();
    const noiseGain = this.ctx.createGain();
    const noiseFilter = this.ctx.createBiquadFilter();

    noiseSource.buffer = noiseBuffer;
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.value = 800;

    noiseGain.gain.setValueAtTime(0.2, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);

    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.sfxGain!);

    noiseSource.start(now);
  }

  /**
   * Toggle mute.
   */
  toggleMute(): void {
    this.muted = !this.muted;
    if (this.masterGain) {
      this.masterGain.gain.value = this.muted ? 0 : (this.ducked ? 0.5 : 1.0);
    }
  }

  /**
   * Duck audio (reduce volume during pause).
   */
  setDucked(ducked: boolean): void {
    if (!this.masterGain || this.muted) return;

    this.ducked = ducked;
    const now = this.ctx!.currentTime;
    const targetVolume = ducked ? 0.5 : 1.0;

    this.masterGain.gain.linearRampToValueAtTime(targetVolume, now + 0.1);
  }

  /**
   * Check if audio is initialized.
   */
  isInitialized(): boolean {
    return this.initialized;
  }

  /**
   * Resume audio context (required after page visibility changes).
   */
  resume(): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }
}

// Singleton instance
export const AudioBus = new AudioBusManager();
