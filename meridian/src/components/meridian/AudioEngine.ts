'use client';

export type AudioStatusState = 'disposed' | 'running' | 'suspended' | 'closed' | 'muted';
export type AudioChapterId = 1 | 2 | 3 | 4 | 5 | 6;
export type TransmissionFragmentId = 'watch-01' | 'watch-02' | 'watch-03';

export interface MeridianAudioDetails {
  state: AudioStatusState;
  scoreEnabled: boolean;
  receiverEnabled: boolean;
  voiceEnabled: boolean;
  scoreLevel: number;
  receiverLevel: number;
  voiceLevel: number;
  duckingActive: boolean;
  activeFragmentId: TransmissionFragmentId | null;
  chapter: AudioChapterId;
  phantomWidened: boolean;
  scoreGain: number;
  receiverGain: number;
  voiceGain: number;
}

declare global {
  interface Window {
    __meridianAudioState?: () => AudioStatusState;
    __meridianAudioDetails?: () => MeridianAudioDetails;
  }
}

const SCORE_STEM_URL = '/audio/meridian-nocturne-score.ogg';

/**
 * FILE 04-A Haunted Receiver & Dark-Ambient Score Synthesizer (Web Audio API).
 * - Single shared AudioContext created strictly on explicit user gesture.
 * - Three independent buses (scoreBus, receiverBus, voiceBus) summed into a master DynamicsCompressorNode limiter.
 * - Voice playback occurs ONLY on explicit PLAY action, smoothly ducking score + receiver static while active.
 */
export class HauntedReceiverAudio {
  private ctx: AudioContext | null = null;
  private masterLimiter: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;

  private scoreBus: GainNode | null = null;
  private receiverBus: GainNode | null = null;
  private voiceBus: GainNode | null = null;

  // Receiver synth nodes
  private humOsc: OscillatorNode | null = null;
  private humGain: GainNode | null = null;
  private carrierOsc: OscillatorNode | null = null;
  private carrierGain: GainNode | null = null;
  private staticSource: AudioBufferSourceNode | null = null;
  private staticFilter: BiquadFilterNode | null = null;
  private staticGain: GainNode | null = null;
  private ventLfo: OscillatorNode | null = null;
  private ventLfoGain: GainNode | null = null;

  // Score synth & stem nodes (procedural chapter-reactive harmony + seamless OGG buffer stem)
  private scoreSubOsc: OscillatorNode | null = null;
  private scoreSubGain: GainNode | null = null;
  private scoreFifthOsc: OscillatorNode | null = null;
  private scoreFifthGain: GainNode | null = null;
  private scoreUnresOsc: OscillatorNode | null = null;
  private scoreUnresGain: GainNode | null = null;
  private scoreStemSource: AudioBufferSourceNode | null = null;
  private scoreStemGain: GainNode | null = null;
  private scoreBuffer: AudioBuffer | null = null;
  private scoreLoading = false;
  private motifTimerId: ReturnType<typeof setInterval> | null = null;
  private motifStep = 0;

  // Voice asset cache + active voice playback tracking
  private voiceBufferCache = new Map<string, AudioBuffer>();
  private activeVoiceSource: AudioBufferSourceNode | null = null;
  private activeFragmentNodes: Array<{ stop: () => void; disconnect: () => void }> = [];
  private fragmentTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private playSeq = 0;

  // Layer mix parameters
  private isMuted = true;
  private scene: 'idle' | 'home' | 'receiver' = 'receiver';
  private afGain = 0.72;
  private scoreEnabled = true;
  private receiverEnabled = true;
  private voiceEnabled = true;
  private scoreLevel = 0.65;
  private receiverLevel = 0.78;
  private voiceLevel = 0.85;
  private duckingActive = false;
  private activeFragmentId: TransmissionFragmentId | null = null;
  private chapter: AudioChapterId = 1;
  private phantomWidened = false;
  private lastTickAt = 0;
  private disposed = false;

  public getState(): AudioStatusState {
    if (!this.ctx) return 'disposed';
    if (this.ctx.state === 'closed') return 'closed';
    if (this.isMuted) return 'muted';
    return this.ctx.state as 'running' | 'suspended';
  }

  public getDetails(): MeridianAudioDetails {
    const { scoreTarget, receiverTarget, voiceTarget } = this.computeBusTargets();
    return {
      state: this.getState(),
      scoreEnabled: this.scoreEnabled,
      receiverEnabled: this.receiverEnabled,
      voiceEnabled: this.voiceEnabled,
      scoreLevel: this.scoreLevel,
      receiverLevel: this.receiverLevel,
      voiceLevel: this.voiceLevel,
      duckingActive: this.duckingActive,
      activeFragmentId: this.activeFragmentId,
      chapter: this.chapter,
      phantomWidened: this.phantomWidened,
      scoreGain: Number(scoreTarget.toFixed(4)),
      receiverGain: Number(receiverTarget.toFixed(4)),
      voiceGain: Number(voiceTarget.toFixed(4)),
    };
  }

  public init() {
    this.disposed = false;
    if (this.ctx && this.ctx.state !== 'closed') return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      const now = this.ctx.currentTime;

      // Master safety limiter preventing clipping across headphones/laptop speakers
      this.masterLimiter = this.ctx.createDynamicsCompressor();
      this.masterLimiter.threshold.setValueAtTime(-14, now);
      this.masterLimiter.knee.setValueAtTime(12, now);
      this.masterLimiter.ratio.setValueAtTime(8, now);
      this.masterLimiter.attack.setValueAtTime(0.004, now);
      this.masterLimiter.release.setValueAtTime(0.12, now);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0, now);

      this.masterLimiter.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Independent three-layer mix buses
      this.scoreBus = this.ctx.createGain();
      this.receiverBus = this.ctx.createGain();
      this.voiceBus = this.ctx.createGain();
      this.scoreBus.gain.setValueAtTime(0, now);
      this.receiverBus.gain.setValueAtTime(0, now);
      this.voiceBus.gain.setValueAtTime(0, now);

      this.scoreBus.connect(this.masterLimiter);
      this.receiverBus.connect(this.masterLimiter);
      this.voiceBus.connect(this.masterLimiter);

      // 1. Receiver: Warm 60 Hz transformer hum + 0.08 Hz ventilation breathing
      this.humOsc = this.ctx.createOscillator();
      this.humOsc.type = 'triangle';
      this.humOsc.frequency.setValueAtTime(60, now);
      const humFilter = this.ctx.createBiquadFilter();
      humFilter.type = 'lowpass';
      humFilter.frequency.setValueAtTime(115, now);
      this.humGain = this.ctx.createGain();
      this.humGain.gain.setValueAtTime(0.08, now);
      this.humOsc.connect(humFilter);
      humFilter.connect(this.humGain);
      this.humGain.connect(this.receiverBus);
      this.humOsc.start(now);

      this.ventLfo = this.ctx.createOscillator();
      this.ventLfo.type = 'sine';
      this.ventLfo.frequency.setValueAtTime(0.08, now);
      this.ventLfoGain = this.ctx.createGain();
      this.ventLfoGain.gain.setValueAtTime(0.018, now);
      this.ventLfo.connect(this.ventLfoGain);
      this.ventLfoGain.connect(this.humGain.gain);
      this.ventLfo.start(now);

      // 2. Receiver: Soft heterodyne carrier oscillator
      this.carrierOsc = this.ctx.createOscillator();
      this.carrierOsc.type = 'sine';
      this.carrierOsc.frequency.setValueAtTime(280, now);
      this.carrierGain = this.ctx.createGain();
      this.carrierGain.gain.setValueAtTime(0, now);
      this.carrierOsc.connect(this.carrierGain);
      this.carrierGain.connect(this.receiverBus);
      this.carrierOsc.start(now);

      // 3. Receiver: Band-filtered shortwave atmospheric static
      const bufSize = Math.floor(this.ctx.sampleRate * 2.0);
      const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.35;
      }
      this.staticSource = this.ctx.createBufferSource();
      this.staticSource.buffer = buffer;
      this.staticSource.loop = true;

      this.staticFilter = this.ctx.createBiquadFilter();
      this.staticFilter.type = 'bandpass';
      this.staticFilter.frequency.setValueAtTime(980, now);
      this.staticFilter.Q.setValueAtTime(1.1, now);

      this.staticGain = this.ctx.createGain();
      this.staticGain.gain.setValueAtTime(0.22, now);

      this.staticSource.connect(this.staticFilter);
      this.staticFilter.connect(this.staticGain);
      this.staticGain.connect(this.receiverBus);
      this.staticSource.start(now);

      // 4. Score: Chapter-reactive dark-ambient harmonic synth (sparse D2 + A2 + unresolved E3/F3)
      const scoreLp = this.ctx.createBiquadFilter();
      scoreLp.type = 'lowpass';
      scoreLp.frequency.setValueAtTime(920, now);
      scoreLp.connect(this.scoreBus);

      this.scoreSubOsc = this.ctx.createOscillator();
      this.scoreSubOsc.type = 'sine';
      this.scoreSubOsc.frequency.setValueAtTime(73.416, now); // D2
      this.scoreSubGain = this.ctx.createGain();
      this.scoreSubGain.gain.setValueAtTime(0.16, now);
      this.scoreSubOsc.connect(this.scoreSubGain);
      this.scoreSubGain.connect(scoreLp);
      this.scoreSubOsc.start(now);

      this.scoreFifthOsc = this.ctx.createOscillator();
      this.scoreFifthOsc.type = 'triangle';
      this.scoreFifthOsc.frequency.setValueAtTime(110.0, now); // A2
      this.scoreFifthGain = this.ctx.createGain();
      this.scoreFifthGain.gain.setValueAtTime(0.02, now);
      this.scoreFifthOsc.connect(this.scoreFifthGain);
      this.scoreFifthGain.connect(scoreLp);
      this.scoreFifthOsc.start(now);

      this.scoreUnresOsc = this.ctx.createOscillator();
      this.scoreUnresOsc.type = 'sine';
      this.scoreUnresOsc.frequency.setValueAtTime(164.81, now); // E3 unresolved ninth
      this.scoreUnresGain = this.ctx.createGain();
      this.scoreUnresGain.gain.setValueAtTime(0.0, now);
      this.scoreUnresOsc.connect(this.scoreUnresGain);
      this.scoreUnresGain.connect(scoreLp);
      this.scoreUnresOsc.start(now);

      // Score stem gain node + lazy post-gesture OGG asset load
      this.scoreStemGain = this.ctx.createGain();
      this.scoreStemGain.gain.setValueAtTime(0.0, now);
      this.scoreStemGain.connect(this.scoreBus);
      void this.ensureScoreStemLoaded();

      // Recurring 4-note remembered signal motif scheduler (D4 -> A4 -> F4 -> E4)
      const motifNotes = [293.66, 440.0, 349.23, 329.63];
      this.motifTimerId = setInterval(() => {
        if (
          this.disposed ||
          !this.ctx ||
          this.isMuted ||
          !this.scoreEnabled ||
          !this.scoreBus ||
          this.ctx.state !== 'running'
        ) {
          return;
        }
        // Restrained cadence: motif gently speaks during Carrier Search (Ch 2+), Phantom, or Transmission (Ch 5)
        if (this.chapter === 1 || this.chapter === 3 || this.chapter === 6) return;
        const noteHz = motifNotes[this.motifStep % motifNotes.length];
        this.motifStep += 1;
        this.playScoreMotifNote(noteHz);
      }, 3600);
    } catch {
      // Restricted browser environment
    }
  }

  private playScoreMotifNote(freq: number) {
    if (!this.ctx || !this.scoreBus || this.isMuted || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime + 0.02;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    const amp = this.phantomWidened ? 0.065 : 0.045;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.14);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);
    osc.connect(g);
    g.connect(this.scoreBus);
    osc.start(t);
    osc.stop(t + 2.9);
  }

  private isContextClosed(): boolean {
    return !this.ctx || this.ctx.state === 'closed';
  }

  private async ensureScoreStemLoaded() {
    if (this.scoreBuffer || this.scoreLoading || !this.ctx || this.disposed) return;
    this.scoreLoading = true;
    try {
      const res = await fetch(SCORE_STEM_URL);
      if (!res.ok) return;
      const arr = await res.arrayBuffer();
      if (this.disposed || this.isContextClosed() || !this.ctx) return;
      const decoded = await this.ctx.decodeAudioData(arr);
      if (this.disposed || this.isContextClosed()) return;
      this.scoreBuffer = decoded;
      this.startScoreStemLoop();
    } catch {
      // Procedural chapter synth remains active gracefully
    } finally {
      this.scoreLoading = false;
    }
  }

  private startScoreStemLoop() {
    if (!this.ctx || !this.scoreStemGain || !this.scoreBuffer || this.scoreStemSource || this.disposed) {
      return;
    }
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.scoreBuffer;
      src.loop = true;
      src.connect(this.scoreStemGain);
      const now = this.ctx.currentTime;
      src.start(now);
      this.scoreStemSource = src;
      this.scoreStemGain.gain.setTargetAtTime(0.45, now, 0.9);
    } catch {
      this.scoreStemSource = null;
    }
  }

  private computeChapterFactors(): {
    scoreScale: number;
    fifthAmp: number;
    unresAmp: number;
    unresFreq: number;
  } {
    switch (this.chapter) {
      case 1: // Near-silence opening in the listening room
        return { scoreScale: 0.36, fifthAmp: 0.015, unresAmp: 0.0, unresFreq: 164.81 };
      case 2: // Harmonic bed arrives; phantom widens unresolved interval
        return {
          scoreScale: this.phantomWidened ? 0.85 : 0.68,
          fifthAmp: 0.048,
          unresAmp: this.phantomWidened ? 0.045 : 0.022,
          unresFreq: this.phantomWidened ? 174.61 : 164.81,
        };
      case 3: // Deliberately sparse breather
        return { scoreScale: 0.24, fifthAmp: 0.01, unresAmp: 0.008, unresFreq: 164.81 };
      case 4: // Solid-state crystalline metallic overtone resonance
        return { scoreScale: 0.6, fifthAmp: 0.036, unresAmp: 0.028, unresFreq: 220.0 };
      case 5: // Warmer unresolved variation near recovered transmission
        return { scoreScale: 0.88, fifthAmp: 0.056, unresAmp: 0.04, unresFreq: 174.61 };
      case 6: // Calm retreat toward silence at way-back sanctuary
      default:
        return { scoreScale: 0.28, fifthAmp: 0.014, unresAmp: 0.006, unresFreq: 164.81 };
    }
  }

  private computeBusTargets(): {
    scoreTarget: number;
    receiverTarget: number;
    voiceTarget: number;
  } {
    if (this.isMuted) {
      return { scoreTarget: 0, receiverTarget: 0, voiceTarget: 0 };
    }
    const ch = this.computeChapterFactors();
    const scoreDuck = this.duckingActive ? 0.24 : 1.0;
    const rxDuck = this.duckingActive ? 0.34 : 1.0;
    const sceneScoreMult = this.scene === 'home' ? 0.55 : 1.0;
    const sceneRxMult = this.scene === 'home' ? 0.32 : 1.0;

    const scoreTarget = this.scoreEnabled
      ? this.scoreLevel * 0.42 * ch.scoreScale * scoreDuck * sceneScoreMult
      : 0;
    const receiverTarget = this.receiverEnabled
      ? this.receiverLevel * this.afGain * 0.38 * rxDuck * sceneRxMult
      : 0;
    const voiceTarget = this.voiceEnabled ? this.voiceLevel * 0.92 : 0;
    return { scoreTarget, receiverTarget, voiceTarget };
  }

  private syncBusGains(timeConstant = 0.06) {
    if (!this.ctx || !this.scoreBus || !this.receiverBus || !this.voiceBus || this.ctx.state === 'closed') {
      return;
    }
    const now = this.ctx.currentTime;
    const { scoreTarget, receiverTarget, voiceTarget } = this.computeBusTargets();
    const tc = this.isMuted ? 0.012 : timeConstant;
    this.scoreBus.gain.setTargetAtTime(scoreTarget, now, tc);
    this.receiverBus.gain.setTargetAtTime(receiverTarget, now, tc);
    this.voiceBus.gain.setTargetAtTime(voiceTarget, now, tc);

    const ch = this.computeChapterFactors();
    if (this.scoreFifthGain && this.scoreUnresGain && this.scoreUnresOsc) {
      this.scoreFifthGain.gain.setTargetAtTime(this.isMuted ? 0 : ch.fifthAmp, now, 0.5);
      this.scoreUnresGain.gain.setTargetAtTime(this.isMuted ? 0 : ch.unresAmp, now, 0.5);
      this.scoreUnresOsc.frequency.setTargetAtTime(ch.unresFreq, now, 0.6);
    }
  }

  public setMuted(
    muted: boolean,
    afGainLevel?: number,
    scene: 'idle' | 'home' | 'receiver' = this.scene
  ) {
    this.isMuted = muted;
    this.scene = scene;
    if (typeof afGainLevel === 'number') {
      this.afGain = Math.max(0.05, Math.min(1, afGainLevel));
    }
    if (!this.ctx || !this.masterGain || this.ctx.state === 'closed') return;
    if (!muted && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const now = this.ctx.currentTime;
    if (muted) {
      this.stopTransmissionFragment();
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(0, now);
      this.syncBusGains(0.01);
    } else {
      // Conservative master ceiling (0.48 into -14dB limiter) keeps loudness pleasant across laptop/headphones
      this.masterGain.gain.setTargetAtTime(0.48, now, 0.04);
      this.syncBusGains(0.08);
      if (this.scoreBuffer && !this.scoreStemSource) {
        this.startScoreStemLoop();
      }
    }
  }

  public setLayerSettings(opts: {
    scoreEnabled?: boolean;
    receiverEnabled?: boolean;
    voiceEnabled?: boolean;
    scoreLevel?: number;
    receiverLevel?: number;
    voiceLevel?: number;
  }) {
    if (typeof opts.scoreEnabled === 'boolean') this.scoreEnabled = opts.scoreEnabled;
    if (typeof opts.receiverEnabled === 'boolean') this.receiverEnabled = opts.receiverEnabled;
    if (typeof opts.voiceEnabled === 'boolean') {
      this.voiceEnabled = opts.voiceEnabled;
      if (!opts.voiceEnabled) this.stopTransmissionFragment();
    }
    if (typeof opts.scoreLevel === 'number') this.scoreLevel = Math.max(0, Math.min(1, opts.scoreLevel));
    if (typeof opts.receiverLevel === 'number') this.receiverLevel = Math.max(0, Math.min(1, opts.receiverLevel));
    if (typeof opts.voiceLevel === 'number') this.voiceLevel = Math.max(0, Math.min(1, opts.voiceLevel));
    this.syncBusGains(0.05);
  }

  public setChapterEvolution(chapter: AudioChapterId, phantomWidened: boolean) {
    if (this.chapter === chapter && this.phantomWidened === phantomWidened) return;
    this.chapter = chapter;
    this.phantomWidened = phantomWidened;
    if (!this.isMuted) {
      this.syncBusGains(0.65);
    }
  }

  public setSceneProfile(scene: 'idle' | 'home' | 'receiver', afGainLevel?: number) {
    this.scene = scene;
    if (typeof afGainLevel === 'number') {
      this.afGain = Math.max(0.05, Math.min(1, afGainLevel));
    }
    if (!this.ctx || this.isMuted || !this.masterGain || this.ctx.state === 'closed') return;
    const now = this.ctx.currentTime;
    this.syncBusGains(0.1);
    if (scene === 'home' && this.staticGain && this.carrierGain) {
      this.staticGain.gain.setTargetAtTime(0.08, now, 0.08);
      this.carrierGain.gain.setTargetAtTime(0.01, now, 0.08);
    }
  }

  public updateSignalTelemetry(
    signalStrength: number,
    noiseFloor: number,
    deltaMHz: number,
    afGainLevel?: number
  ) {
    if (!this.ctx || this.isMuted || this.ctx.state === 'closed') return;
    const now = this.ctx.currentTime;
    if (typeof afGainLevel === 'number') {
      this.afGain = Math.max(0.05, Math.min(1, afGainLevel));
      this.syncBusGains(0.04);
    }
    if (this.staticGain && this.staticFilter) {
      const staticLvl = Math.max(0.04, noiseFloor * 0.28);
      this.staticGain.gain.setTargetAtTime(staticLvl, now, 0.05);
      this.staticFilter.frequency.setTargetAtTime(650 + signalStrength * 750, now, 0.05);
    }
    if (this.carrierGain && this.carrierOsc) {
      const cGain = signalStrength > 0.35 ? (signalStrength - 0.35) * 0.16 : 0;
      const beatHz = 220 + Math.min(480, deltaMHz * 900);
      this.carrierGain.gain.setTargetAtTime(cGain, now, 0.05);
      this.carrierOsc.frequency.setTargetAtTime(beatHz, now, 0.04);
    }
  }

  public playRelayClick() {
    if (!this.ctx || this.isMuted || !this.receiverEnabled || !this.receiverBus || this.ctx.state === 'closed') {
      return;
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.025);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
    osc.connect(gain);
    gain.connect(this.receiverBus);
    osc.start(now);
    osc.stop(now + 0.032);
  }

  public playTuningDetent() {
    if (!this.ctx || this.isMuted || !this.receiverEnabled || !this.receiverBus || this.ctx.state === 'closed') {
      return;
    }
    const nowMs = performance.now();
    if (nowMs - this.lastTickAt < 45) return;
    this.lastTickAt = nowMs;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1080, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.009);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.012);
    osc.connect(gain);
    gain.connect(this.receiverBus);
    osc.start(now);
    osc.stop(now + 0.015);
  }

  public playLockTone() {
    if (!this.ctx || this.isMuted || !this.receiverEnabled || !this.receiverBus || this.ctx.state === 'closed') {
      return;
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(392, now);
    osc.frequency.setValueAtTime(587.33, now + 0.08);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(this.receiverBus);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playBroadcastConfirm() {
    if (!this.ctx || this.isMuted || !this.receiverEnabled || !this.receiverBus || this.ctx.state === 'closed') {
      return;
    }
    const notes = [293.66, 440.0, 587.33];
    const base = this.ctx.currentTime;
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.receiverBus) return;
      const start = base + idx * 0.09;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.15, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.65);
      osc.connect(gain);
      gain.connect(this.receiverBus);
      osc.start(start);
      osc.stop(start + 0.7);
    });
  }

  /**
   * User-initiated operator voice transmission playback with automatic score/receiver ducking.
   * Plays ONLY on explicit Play action; falls back to filtered shortwave cadence if fetch fails.
   */
  public playTransmissionFragment(
    fragmentId: TransmissionFragmentId = 'watch-01',
    onDone?: () => void
  ) {
    if (
      !this.ctx ||
      this.isMuted ||
      !this.voiceEnabled ||
      !this.voiceBus ||
      this.ctx.state === 'closed'
    ) {
      onDone?.();
      return;
    }

    this.stopTransmissionFragment();
    const seq = ++this.playSeq;
    this.activeFragmentId = fragmentId;
    this.duckingActive = true;
    this.syncBusGains(0.16);

    void this.startVoiceFileOrFallback(fragmentId, seq, onDone);
  }

  private async startVoiceFileOrFallback(
    fragmentId: TransmissionFragmentId,
    seq: number,
    onDone?: () => void
  ) {
    try {
      let decoded = this.voiceBufferCache.get(fragmentId);
      if (!decoded) {
        const res = await fetch(`/audio/transmission-${fragmentId}.ogg`);
        if (!res.ok) throw new Error('Audio asset HTTP error');
        const arr = await res.arrayBuffer();
        if (this.disposed || seq !== this.playSeq || this.isContextClosed() || !this.ctx) {
          return;
        }
        decoded = await this.ctx.decodeAudioData(arr);
        this.voiceBufferCache.set(fragmentId, decoded);
      }

      if (
        this.disposed ||
        seq !== this.playSeq ||
        this.isMuted ||
        !this.voiceEnabled ||
        this.isContextClosed() ||
        !this.ctx ||
        !this.voiceBus
      ) {
        return;
      }

      const src = this.ctx.createBufferSource();
      src.buffer = decoded;
      src.connect(this.voiceBus);
      this.activeVoiceSource = src;

      const finish = () => {
        if (seq !== this.playSeq) return;
        this.stopTransmissionFragment();
        onDone?.();
      };

      src.onended = finish;
      src.start(this.ctx.currentTime + 0.04);

      const ms = Math.ceil((decoded.duration + 0.35) * 1000);
      this.fragmentTimeoutId = setTimeout(finish, ms);
    } catch {
      if (seq !== this.playSeq || this.disposed || this.isMuted) return;
      this.playSynthesizedCadenceFallback(seq, onDone);
    }
  }

  private playSynthesizedCadenceFallback(seq: number, onDone?: () => void) {
    if (!this.ctx || !this.voiceBus || this.ctx.state === 'closed' || this.isMuted) {
      onDone?.();
      return;
    }
    const base = this.ctx.currentTime + 0.04;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1080, base);
    bp.Q.setValueAtTime(2.6, base);

    const fragGain = this.ctx.createGain();
    fragGain.gain.setValueAtTime(0.32, base);
    bp.connect(fragGain);
    fragGain.connect(this.voiceBus);

    const syllables = [
      { off: 0.0, dur: 0.14, hz: 495 },
      { off: 0.22, dur: 0.36, hz: 440 },
      { off: 0.66, dur: 0.14, hz: 523 },
      { off: 0.88, dur: 0.14, hz: 466 },
      { off: 1.24, dur: 0.38, hz: 392 },
      { off: 1.72, dur: 0.38, hz: 392 },
      { off: 2.2, dur: 0.42, hz: 349 },
    ];

    for (const s of syllables) {
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(s.hz, base + s.off);
      env.gain.setValueAtTime(0.0001, base + s.off);
      env.gain.linearRampToValueAtTime(0.45, base + s.off + 0.025);
      env.gain.exponentialRampToValueAtTime(0.0001, base + s.off + s.dur);
      osc.connect(env);
      env.connect(bp);
      osc.start(base + s.off);
      osc.stop(base + s.off + s.dur + 0.02);
      this.activeFragmentNodes.push({
        stop: () => {
          try {
            osc.stop();
          } catch {}
        },
        disconnect: () => {
          try {
            osc.disconnect();
            env.disconnect();
          } catch {}
        },
      });
    }

    this.activeFragmentNodes.push({
      stop: () => {},
      disconnect: () => {
        try {
          bp.disconnect();
          fragGain.disconnect();
        } catch {}
      },
    });

    this.fragmentTimeoutId = setTimeout(() => {
      if (seq !== this.playSeq) return;
      this.stopTransmissionFragment();
      onDone?.();
    }, 2850);
  }

  public stopTransmissionFragment() {
    this.playSeq += 1;
    if (this.fragmentTimeoutId) {
      clearTimeout(this.fragmentTimeoutId);
      this.fragmentTimeoutId = null;
    }
    if (this.activeVoiceSource) {
      try {
        this.activeVoiceSource.onended = null;
        this.activeVoiceSource.stop();
        this.activeVoiceSource.disconnect();
      } catch {}
      this.activeVoiceSource = null;
    }
    for (const n of this.activeFragmentNodes) {
      n.stop();
      n.disconnect();
    }
    this.activeFragmentNodes = [];
    this.activeFragmentId = null;
    if (this.duckingActive) {
      this.duckingActive = false;
      this.syncBusGains(0.65);
    }
  }

  public destroy() {
    this.disposed = true;
    this.isMuted = true;
    if (this.motifTimerId) {
      clearInterval(this.motifTimerId);
      this.motifTimerId = null;
    }
    this.stopTransmissionFragment();
    try {
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
      }
    } catch {}
    const stopAndDisc = (node: { stop?: () => void; disconnect?: () => void } | null) => {
      if (!node) return;
      try {
        node.stop?.();
      } catch {}
      try {
        node.disconnect?.();
      } catch {}
    };
    stopAndDisc(this.humOsc);
    stopAndDisc(this.carrierOsc);
    stopAndDisc(this.staticSource);
    stopAndDisc(this.ventLfo);
    stopAndDisc(this.scoreSubOsc);
    stopAndDisc(this.scoreFifthOsc);
    stopAndDisc(this.scoreUnresOsc);
    stopAndDisc(this.scoreStemSource);
    try {
      this.ventLfoGain?.disconnect();
      this.scoreBus?.disconnect();
      this.receiverBus?.disconnect();
      this.voiceBus?.disconnect();
      this.masterLimiter?.disconnect();
      this.masterGain?.disconnect();
    } catch {}
    if (this.ctx) {
      try {
        if (this.ctx.state !== 'closed') {
          void this.ctx.close();
        }
      } catch {}
    }
    this.ctx = null;
    this.masterLimiter = null;
    this.masterGain = null;
    this.scoreBus = null;
    this.receiverBus = null;
    this.voiceBus = null;
    this.humOsc = null;
    this.humGain = null;
    this.carrierOsc = null;
    this.carrierGain = null;
    this.staticSource = null;
    this.staticFilter = null;
    this.staticGain = null;
    this.ventLfo = null;
    this.ventLfoGain = null;
    this.scoreSubOsc = null;
    this.scoreSubGain = null;
    this.scoreFifthOsc = null;
    this.scoreFifthGain = null;
    this.scoreUnresOsc = null;
    this.scoreUnresGain = null;
    this.scoreStemSource = null;
    this.scoreStemGain = null;
    this.scoreBuffer = null;
    this.voiceBufferCache.clear();
  }
}
