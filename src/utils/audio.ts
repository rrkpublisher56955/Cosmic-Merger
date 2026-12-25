// Cosmic Merger Web Audio Synthesizer
// Lazy-initialization to avoid browser autoplay restrictions.

class CosmicAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  
  // Ambient music sub-system with 3 soundscapes
  private ambientOsc1: OscillatorNode | null = null;
  private ambientOsc2: OscillatorNode | null = null;
  private ambientOsc3: OscillatorNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private ambientGain: GainNode | null = null;
  private lfo: OscillatorNode | null = null;
  private lfoGain: GainNode | null = null;

  private isMuted: boolean = false;
  private isMusicMuted: boolean = false;
  private mainVolume: number = 0.4;
  private ambientVolumePercent: number = 40; // Music volume percentage
  private musicTrackIndex: number = 0; // 0: Starlight Drift, 1: Nebula Echoes, 2: Supernova Pulse

  private scoreFactor: number = 0;
  private dangerFactor: number = 0;
  private currentBaseFilterFreq: number = 110;

  constructor() {
    // Left empty for lazy initiation
  }

  // Safe initialize triggered on first click/drag
  public init() {
    if (this.ctx) return;

    try {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtxClass) {
        console.warn("Web Audio API not supported in this environment.");
        return;
      }

      this.ctx = new AudioCtxClass();
      
      // Setup Master Gain
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.mainVolume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      // Setup Ambient Soundscapes
      this.setupAmbientHum();
    } catch (e) {
      console.error("Failed to initialize Web Audio Engine", e);
    }
  }

  private setupAmbientHum() {
    if (!this.ctx || !this.masterGain) return;

    try {
      // Clean up existing nodes if changing track
      this.stopAmbientNodes();

      this.ambientFilter = this.ctx.createBiquadFilter();
      this.ambientFilter.type = "lowpass";
      this.ambientFilter.Q.setValueAtTime(4, this.ctx.currentTime);

      this.ambientGain = this.ctx.createGain();
      const startVol = this.isMusicMuted ? 0 : (this.ambientVolumePercent / 100) * 0.12;
      this.ambientGain.gain.setValueAtTime(startVol, this.ctx.currentTime);

      // Configure Soundscapes (3 Deep Space Ambient Themes)
      // Soundscape 0: Starlight Drift (Low A & E harmonic pad)
      // Soundscape 1: Nebula Echoes (Detuned Minor 7th ethereal cosmic pad)
      // Soundscape 2: Supernova Pulse (Pulsing low F# synth rhythm)
      const tracks = [
        { f1: 55, f2: 82.4, f3: 110, type1: "sawtooth" as OscillatorType, type2: "triangle" as OscillatorType, filterFreq: 110, lfoFreq: 0.08, lfoDepth: 45 },
        { f1: 65.4, f2: 77.78, f3: 116.5, type1: "sine" as OscillatorType, type2: "triangle" as OscillatorType, filterFreq: 150, lfoFreq: 0.15, lfoDepth: 65 },
        { f1: 46.25, f2: 69.3, f3: 92.5, type1: "square" as OscillatorType, type2: "sawtooth" as OscillatorType, filterFreq: 95, lfoFreq: 0.3, lfoDepth: 80 },
      ];

      const currentTrack = tracks[this.musicTrackIndex] || tracks[0];
      this.currentBaseFilterFreq = currentTrack.filterFreq;

      this.ambientFilter.frequency.setValueAtTime(currentTrack.filterFreq, this.ctx.currentTime);

      this.ambientOsc1 = this.ctx.createOscillator();
      this.ambientOsc1.type = currentTrack.type1;
      this.ambientOsc1.frequency.setValueAtTime(currentTrack.f1, this.ctx.currentTime);

      this.ambientOsc2 = this.ctx.createOscillator();
      this.ambientOsc2.type = currentTrack.type2;
      this.ambientOsc2.frequency.setValueAtTime(currentTrack.f2, this.ctx.currentTime);

      this.ambientOsc3 = this.ctx.createOscillator();
      this.ambientOsc3.type = "sine";
      this.ambientOsc3.frequency.setValueAtTime(currentTrack.f3, this.ctx.currentTime);

      // LFO modulation
      this.lfo = this.ctx.createOscillator();
      this.lfo.type = "sine";
      this.lfo.frequency.setValueAtTime(currentTrack.lfoFreq, this.ctx.currentTime);

      this.lfoGain = this.ctx.createGain();
      this.lfoGain.gain.setValueAtTime(currentTrack.lfoDepth, this.ctx.currentTime);

      this.lfo.connect(this.lfoGain);
      this.lfoGain.connect(this.ambientFilter.frequency);

      this.ambientOsc1.connect(this.ambientFilter);
      this.ambientOsc2.connect(this.ambientFilter);
      this.ambientOsc3.connect(this.ambientFilter);

      this.ambientFilter.connect(this.ambientGain);
      this.ambientGain.connect(this.masterGain);

      this.ambientOsc1.start();
      this.ambientOsc2.start();
      this.ambientOsc3.start();
      this.lfo.start();
    } catch (e) {
      console.error("Error starting ambient hum", e);
    }
  }

  private stopAmbientNodes() {
    try {
      this.ambientOsc1?.stop();
      this.ambientOsc2?.stop();
      this.ambientOsc3?.stop();
      this.lfo?.stop();
    } catch (e) {
      // Ignore if already stopped
    }
    this.ambientOsc1 = null;
    this.ambientOsc2 = null;
    this.ambientOsc3 = null;
    this.lfo = null;
  }

  public setMusicTrack(index: number) {
    this.musicTrackIndex = ((index % 3) + 3) % 3;
    if (this.ctx) {
      this.setupAmbientHum();
    }
  }

  public getMusicTrack() {
    return this.musicTrackIndex;
  }

  public setMusicVolume(percent: number) {
    this.ambientVolumePercent = percent;
    this.updateAmbientGain();
  }

  public toggleMusicMute(): boolean {
    this.isMusicMuted = !this.isMusicMuted;
    this.updateAmbientGain();
    return this.isMusicMuted;
  }

  public getMusicMuted() {
    return this.isMusicMuted;
  }

  // Update volume settings
  public setVolume(volume: number) {
    this.mainVolume = volume;
    if (this.ctx && this.masterGain && !this.isMuted) {
      this.masterGain.gain.setValueAtTime(volume, this.ctx.currentTime);
    }
    // Scale ambient relative to master
    this.updateAmbientGain();
  }

  public setAmbientVolume(percent: number) {
    this.ambientVolumePercent = percent;
    this.updateAmbientGain();
  }

  public updateDynamicHum(score: number, timeRemaining: number) {
    this.dangerFactor = Math.max(0, Math.min(1, 1 - (timeRemaining / 4000)));
    this.scoreFactor = Math.min(1.5, score / 8000);
    this.updateAmbientGain();
  }

  private updateAmbientGain() {
    if (!this.ctx || !this.ambientGain) return;
    
    // Base volume
    const baseTargetVol = (this.isMuted || this.isMusicMuted) ? 0 : (this.ambientVolumePercent / 100) * this.mainVolume * 0.25;
    // Boost volume by up to 2.5x near game over or as score grows
    const targetVol = baseTargetVol * (1.0 + (this.dangerFactor * 1.5) + (this.scoreFactor * 0.5));
    
    this.ambientGain.gain.setTargetAtTime(targetVol, this.ctx.currentTime, 0.4);

    // Also modulate filter frequency for increased tension using the track's own baseline
    if (this.ambientFilter) {
      const targetFreq = this.currentBaseFilterFreq + (this.dangerFactor * 140) + (this.scoreFactor * 40);
      this.ambientFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.4);
    }
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.mainVolume, this.ctx.currentTime);
    }
    this.updateAmbientGain();
    
    // Resume context if suspended
    this.ensureContextRunning();

    return this.isMuted;
  }

  public getMuted() {
    return this.isMuted;
  }

  public getVolume() {
    return this.mainVolume;
  }

  public getAmbientVolumePercent() {
    return this.ambientVolumePercent;
  }

  private ensureContextRunning() {
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  // SFX: Drop body swoosh
  public playDropSwoosh() {
    this.init();
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    this.ensureContextRunning();

    const now = this.ctx.currentTime;
    
    // Soft frequency sweeping pitch down
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();
    
    osc.type = "triangle";
    osc.frequency.setValueAtTime(350, now);
    osc.frequency.exponentialRampToValueAtTime(100, now + 0.35);

    gainNode.gain.setValueAtTime(0.01, now);
    gainNode.gain.linearRampToValueAtTime(0.12, now + 0.05);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc.connect(gainNode);
    gainNode.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.4);
  }

  // SFX: Merge resonant pop
  public playMergePop(level: number) {
    this.init();
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    this.ensureContextRunning();

    const now = this.ctx.currentTime;
    
    // Scale pitch based on level: level 0 = 150Hz, level 10 = 800Hz
    const baseFreq = 160 + level * 45;
    
    // Primary sound (sine wave pop with short delay check/decay)
    const osc = this.ctx.createOscillator();
    const subOsc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();
    
    osc.type = "sine";
    osc.frequency.setValueAtTime(baseFreq * 1.5, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.25);

    subOsc.type = "triangle";
    subOsc.frequency.setValueAtTime(baseFreq * 0.5, now);
    subOsc.frequency.exponentialRampToValueAtTime(baseFreq * 0.25, now + 0.3);

    gainNode.gain.setValueAtTime(0.18, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    // Apply high pass filtered snap for high levels (twinkle)
    if (level >= 3) {
      const snapOsc = this.ctx.createOscillator();
      const snapFilter = this.ctx.createBiquadFilter();
      const snapGain = this.ctx.createGain();

      snapOsc.type = "triangle";
      snapOsc.frequency.setValueAtTime(baseFreq * 4, now);
      
      snapFilter.type = "highpass";
      snapFilter.frequency.setValueAtTime(1200, now);

      snapGain.gain.setValueAtTime(0.15, now);
      snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      snapOsc.connect(snapFilter);
      snapFilter.connect(snapGain);
      snapGain.connect(this.masterGain);

      snapOsc.start(now);
      snapOsc.stop(now + 0.1);
    }

    osc.connect(gainNode);
    subOsc.connect(gainNode);
    gainNode.connect(this.masterGain);

    osc.start(now);
    subOsc.start(now);
    
    osc.stop(now + 0.4);
    subOsc.stop(now + 0.4);
  }

  // SFX: Massive Supernova Event
  public playSupernova() {
    this.init();
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    this.ensureContextRunning();

    const now = this.ctx.currentTime;

    // 1. Deep rumble bass
    const bassOsc = this.ctx.createOscillator();
    const bassFilter = this.ctx.createBiquadFilter();
    const bassGain = this.ctx.createGain();

    bassOsc.type = "sawtooth";
    bassOsc.frequency.setValueAtTime(90, now);
    bassOsc.frequency.linearRampToValueAtTime(30, now + 1.2);

    bassFilter.type = "lowpass";
    bassFilter.frequency.setValueAtTime(120, now);

    bassGain.gain.setValueAtTime(0.3, now);
    bassGain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);

    bassOsc.connect(bassFilter);
    bassFilter.connect(bassGain);
    bassGain.connect(this.masterGain);

    bassOsc.start(now);
    bassOsc.stop(now + 1.6);

    // 2. Rising harmonic sweep (synth rise)
    const riseOsc = this.ctx.createOscillator();
    const riseGain = this.ctx.createGain();

    riseOsc.type = "triangle";
    riseOsc.frequency.setValueAtTime(120, now);
    riseOsc.frequency.exponentialRampToValueAtTime(1400, now + 1.0);

    riseGain.gain.setValueAtTime(0.05, now);
    riseGain.gain.linearRampToValueAtTime(0.2, now + 0.8);
    riseGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

    riseOsc.connect(riseGain);
    riseGain.connect(this.masterGain);

    riseOsc.start(now);
    riseOsc.stop(now + 1.3);

    // 3. Shimmer Bells (harmonic space sparkles)
    for (let i = 0; i < 4; i++) {
      const bell = this.ctx.createOscillator();
      const bellGain = this.ctx.createGain();
      const p = 800 + i * 360;

      bell.type = "sine";
      bell.frequency.setValueAtTime(p, now + i * 0.15);
      
      bellGain.gain.setValueAtTime(0.0, now);
      bellGain.gain.linearRampToValueAtTime(0.12, now + i * 0.15 + 0.05);
      bellGain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.15 + 0.8);

      bell.connect(bellGain);
      bellGain.connect(this.masterGain);

      bell.start(now);
      bell.stop(now + 2.0);
    }
  }

  // SFX: Warning alert (slow gentle pulsing beep)
  public playWarningBeep() {
    this.init();
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    this.ensureContextRunning();

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(660, now); // Soft retro radar beep

    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.12, now + 0.04);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

    osc.connect(gainNode);
    gainNode.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.5);
  }

  // SFX: Crisp hold/swap sphere chime
  public playSwapChime() {
    this.init();
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    this.ensureContextRunning();

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.12);
    gainNode.gain.setValueAtTime(0.08, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gainNode);
    gainNode.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  // SFX: Positive rescue shimmer when clearing danger zone
  public playRescueChime() {
    this.init();
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    this.ensureContextRunning();

    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      gainNode.gain.setValueAtTime(0.001, now);
      gainNode.gain.linearRampToValueAtTime(0.1, now + idx * 0.06 + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.35);
      osc.connect(gainNode);
      gainNode.connect(this.masterGain);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.38);
    });
  }

  // Soundboard Preview Helpers
  private previewBackupTrack: number | null = null;
  private previewBackupMusicMuted: boolean | null = null;
  private previewBackupMasterMuted: boolean | null = null;
  private previewOsc1: OscillatorNode | null = null;
  private previewOsc2: OscillatorNode | null = null;
  private previewOsc3: OscillatorNode | null = null;
  private previewLfo: OscillatorNode | null = null;
  private previewGain: GainNode | null = null;

  public getChimeFrequencyForLevel(level: number): number {
    return Math.min(1480, Math.round(160 + level * 24));
  }

  public getTrackMetadata() {
    return [
      {
        id: 0,
        name: "Starlight Drift",
        key: "A Major / Fifth",
        desc: "Warm harmonic low-pass analog pad",
        f1: 55,
        f2: 82.4,
        f3: 110,
        type1: "sawtooth" as OscillatorType,
        type2: "triangle" as OscillatorType,
        filterFreq: 110,
        lfoFreq: 0.08,
        lfoDepth: 45,
        accent: "#a78bfa",
      },
      {
        id: 1,
        name: "Nebula Echoes",
        key: "C Minor 7th",
        desc: "Detuned ethereal deep-space chord resonance",
        f1: 65.4,
        f2: 77.78,
        f3: 116.5,
        type1: "sine" as OscillatorType,
        type2: "triangle" as OscillatorType,
        filterFreq: 150,
        lfoFreq: 0.15,
        lfoDepth: 65,
        accent: "#38bdf8",
      },
      {
        id: 2,
        name: "Supernova Pulse",
        key: "F# Dark Synth",
        desc: "Low rhythmic sub-pulse with resonant sweep",
        f1: 46.25,
        f2: 69.3,
        f3: 92.5,
        type1: "square" as OscillatorType,
        type2: "sawtooth" as OscillatorType,
        filterFreq: 95,
        lfoFreq: 0.3,
        lfoDepth: 80,
        accent: "#f59e0b",
      },
    ];
  }

  public previewSoundscape(trackIndex: number, previewVolPercent = 65) {
    this.init();
    if (!this.ctx) return;
    this.ensureContextRunning();
    this.stopSoundscapePreview();

    if (this.previewBackupTrack === null) {
      this.previewBackupTrack = this.musicTrackIndex;
      this.previewBackupMusicMuted = this.isMusicMuted;
      this.previewBackupMasterMuted = this.isMuted;
    }

    // Duck background ambient so preview plays cleanly
    if (this.ambientGain) {
      this.ambientGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
    }

    const tracks = this.getTrackMetadata();
    const tr = tracks[((trackIndex % 3) + 3) % 3];

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.setValueAtTime(4.2, this.ctx.currentTime);
    filter.frequency.setValueAtTime(tr.filterFreq * 1.4, this.ctx.currentTime);

    const gain = this.ctx.createGain();
    const vol = Math.max(0.02, (previewVolPercent / 100) * 0.18);
    gain.gain.setValueAtTime(0.001, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(vol, this.ctx.currentTime + 0.18);

    const osc1 = this.ctx.createOscillator();
    osc1.type = tr.type1;
    osc1.frequency.setValueAtTime(tr.f1, this.ctx.currentTime);

    const osc2 = this.ctx.createOscillator();
    osc2.type = tr.type2;
    osc2.frequency.setValueAtTime(tr.f2, this.ctx.currentTime);

    const osc3 = this.ctx.createOscillator();
    osc3.type = "sine";
    osc3.frequency.setValueAtTime(tr.f3, this.ctx.currentTime);

    const lfo = this.ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.setValueAtTime(tr.lfoFreq * 1.5, this.ctx.currentTime);

    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(tr.lfoDepth * 1.2, this.ctx.currentTime);

    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    osc1.connect(filter);
    osc2.connect(filter);
    osc3.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    osc1.start();
    osc2.start();
    osc3.start();
    lfo.start();

    this.previewOsc1 = osc1;
    this.previewOsc2 = osc2;
    this.previewOsc3 = osc3;
    this.previewLfo = lfo;
    this.previewGain = gain;
  }

  public stopSoundscapePreview() {
    if (this.previewGain && this.ctx) {
      try {
        this.previewGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      } catch {}
    }
    try {
      this.previewOsc1?.stop();
      this.previewOsc2?.stop();
      this.previewOsc3?.stop();
      this.previewLfo?.stop();
    } catch {}
    this.previewOsc1 = null;
    this.previewOsc2 = null;
    this.previewOsc3 = null;
    this.previewLfo = null;
    this.previewGain = null;

    if (this.previewBackupTrack !== null) {
      this.previewBackupTrack = null;
      this.previewBackupMusicMuted = null;
      this.previewBackupMasterMuted = null;
      this.updateAmbientGain();
    }
  }

  public playFrequencyTone(
    freqHz: number,
    waveType: OscillatorType = "sine",
    durationSec = 0.55,
    volumePercent = 65
  ) {
    this.init();
    if (!this.ctx) return;
    this.ensureContextRunning();

    const now = this.ctx.currentTime;
    const clampedFreq = Math.max(80, Math.min(2000, freqHz));
    const gainLevel = Math.max(0.02, Math.min(0.28, (volumePercent / 100) * 0.2));

    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const overGain = this.ctx.createGain();

    osc.type = waveType;
    osc.frequency.setValueAtTime(clampedFreq, now);
    osc.frequency.exponentialRampToValueAtTime(clampedFreq * 0.992, now + durationSec);

    overtone.type = "sine";
    overtone.frequency.setValueAtTime(clampedFreq * 2, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainLevel, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    overGain.gain.setValueAtTime(0.001, now);
    overGain.gain.linearRampToValueAtTime(gainLevel * 0.35, now + 0.015);
    overGain.gain.exponentialRampToValueAtTime(0.001, now + durationSec * 0.6);

    osc.connect(gain);
    overtone.connect(overGain);
    gain.connect(this.ctx.destination);
    overGain.connect(this.ctx.destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + durationSec + 0.05);
    overtone.stop(now + durationSec + 0.05);
  }
}

// Export single shared instance for full application
export const CosmicAudio = new CosmicAudioEngine();

