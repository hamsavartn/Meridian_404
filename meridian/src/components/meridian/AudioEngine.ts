'use client';

export type AudioStatusState = 'disposed' | 'running' | 'suspended' | 'closed' | 'muted';

declare global {
  interface Window {
    __meridianAudioState?: () => AudioStatusState;
  }
}

/**
 * FILE 04-A Haunted Receiver Synthesizer (Web Audio API, zero external assets).
 * Silent by default; initializes synchronously on user click; completely disposes on unmount.
 */
export class HauntedReceiverAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private humOsc: OscillatorNode | null = null;
  private humGain: GainNode | null = null;
  private carrierOsc: OscillatorNode | null = null;
  private carrierGain: GainNode | null = null;
  private staticSource: AudioBufferSourceNode | null = null;
  private staticFilter: BiquadFilterNode | null = null;
  private staticGain: GainNode | null = null;
  private ventLfo: OscillatorNode | null = null;
  private ventLfoGain: GainNode | null = null;
  private activeFragmentNodes: Array<{ stop: () => void; disconnect: () => void }> = [];
  private fragmentTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private isMuted = true;
  private afGain = 0.78;
  private lastTickAt = 0;

  public getState(): 'disposed' | 'running' | 'suspended' | 'closed' | 'muted' {
    if (!this.ctx) return 'disposed';
    if (this.ctx.state === 'closed') return 'closed';
    if (this.isMuted) return 'muted';
    return this.ctx.state as 'running' | 'suspended';
  }

  public init() {
    if (this.ctx && this.ctx.state !== 'closed') return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      // 1. Warm cabinet 60 Hz transformer hum
      this.humOsc = this.ctx.createOscillator();
      this.humOsc.type = 'triangle';
      this.humOsc.frequency.setValueAtTime(60, this.ctx.currentTime);
      const humFilter = this.ctx.createBiquadFilter();
      humFilter.type = 'lowpass';
      humFilter.frequency.setValueAtTime(115, this.ctx.currentTime);
      this.humGain = this.ctx.createGain();
      this.humGain.gain.setValueAtTime(0.02, this.ctx.currentTime);
      this.humOsc.connect(humFilter);
      humFilter.connect(this.humGain);
      this.humGain.connect(this.masterGain);
      this.humOsc.start();

      // 2. Soft carrier heterodyne oscillator (quiet until near lock)
      this.carrierOsc = this.ctx.createOscillator();
      this.carrierOsc.type = 'sine';
      this.carrierOsc.frequency.setValueAtTime(280, this.ctx.currentTime);
      this.carrierGain = this.ctx.createGain();
      this.carrierGain.gain.setValueAtTime(0, this.ctx.currentTime);
      this.carrierOsc.connect(this.carrierGain);
      this.carrierGain.connect(this.masterGain);
      this.carrierOsc.start();

      // 3. Atmospheric shortwave band static buffer (filtered gently)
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
      this.staticFilter.frequency.setValueAtTime(980, this.ctx.currentTime);
      this.staticFilter.Q.setValueAtTime(1.1, this.ctx.currentTime);

      this.staticGain = this.ctx.createGain();
      this.staticGain.gain.setValueAtTime(0.045, this.ctx.currentTime);

      this.staticSource.connect(this.staticFilter);
      this.staticFilter.connect(this.staticGain);
      this.staticGain.connect(this.masterGain);
      this.staticSource.start();

      // 4. Slow subterranean ventilation breathing LFO (0.08 Hz subtle air pressure variance)
      this.ventLfo = this.ctx.createOscillator();
      this.ventLfo.type = 'sine';
      this.ventLfo.frequency.setValueAtTime(0.08, this.ctx.currentTime);
      this.ventLfoGain = this.ctx.createGain();
      this.ventLfoGain.gain.setValueAtTime(0.005, this.ctx.currentTime);
      this.ventLfo.connect(this.ventLfoGain);
      this.ventLfoGain.connect(this.humGain.gain);
      this.ventLfo.start();
    } catch {
      // Restricted browser environment
    }
  }

  public setMuted(muted: boolean, afGainLevel?: number, scene: 'idle' | 'home' | 'receiver' = 'receiver') {
    this.isMuted = muted;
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
    } else {
      const targetCeiling = scene === 'home' ? 0.045 : 0.14;
      this.masterGain.gain.setTargetAtTime(targetCeiling * this.afGain, now, 0.04);
    }
  }

  public setSceneProfile(scene: 'idle' | 'home' | 'receiver', afGainLevel?: number) {
    if (!this.ctx || this.isMuted || !this.masterGain || this.ctx.state === 'closed') return;
    if (typeof afGainLevel === 'number') {
      this.afGain = Math.max(0.05, Math.min(1, afGainLevel));
    }
    const now = this.ctx.currentTime;
    const ceiling = scene === 'home' ? 0.045 : 0.14;
    this.masterGain.gain.setTargetAtTime(ceiling * this.afGain, now, 0.08);
    if (scene === 'home' && this.staticGain && this.carrierGain) {
      // Soft ambient cabinet room drone without scanning static screech
      this.staticGain.gain.setTargetAtTime(0.012, now, 0.08);
      this.carrierGain.gain.setTargetAtTime(0.004, now, 0.08);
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
    if (typeof afGainLevel === 'number' && this.masterGain) {
      this.afGain = Math.max(0.05, Math.min(1, afGainLevel));
      this.masterGain.gain.setTargetAtTime(0.14 * this.afGain, now, 0.04);
    }
    if (this.staticGain && this.staticFilter) {
      const staticLvl = Math.max(0.008, noiseFloor * 0.065);
      this.staticGain.gain.setTargetAtTime(staticLvl, now, 0.05);
      this.staticFilter.frequency.setTargetAtTime(650 + signalStrength * 750, now, 0.05);
    }
    if (this.carrierGain && this.carrierOsc) {
      const cGain = signalStrength > 0.35 ? (signalStrength - 0.35) * 0.045 : 0;
      const beatHz = 220 + Math.min(480, deltaMHz * 900);
      this.carrierGain.gain.setTargetAtTime(cGain, now, 0.05);
      this.carrierOsc.frequency.setTargetAtTime(beatHz, now, 0.04);
    }
  }

  public playRelayClick() {
    if (!this.ctx || this.isMuted || !this.masterGain || this.ctx.state === 'closed') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.025);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.032);
  }

  public playTuningDetent() {
    if (!this.ctx || this.isMuted || !this.masterGain || this.ctx.state === 'closed') return;
    const nowMs = performance.now();
    if (nowMs - this.lastTickAt < 45) return;
    this.lastTickAt = nowMs;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1080, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.009);
    gain.gain.setValueAtTime(0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.012);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.015);
  }

  public playLockTone() {
    if (!this.ctx || this.isMuted || !this.masterGain || this.ctx.state === 'closed') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(392, now);
    osc.frequency.setValueAtTime(587.33, now + 0.08);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playBroadcastConfirm() {
    if (!this.ctx || this.isMuted || !this.masterGain || this.ctx.state === 'closed') return;
    const notes = [293.66, 440.0, 587.33];
    const base = this.ctx.currentTime;
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const start = base + idx * 0.09;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.055, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.65);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.7);
    });
  }

  /**
   * User-initiated distant L-07 standby carrier voice-cadence & Morse echo (~3.1s).
   * Strictly bounded gain; immediately stoppable via stopTransmissionFragment() or mute.
   */
  public playTransmissionFragment(onDone?: () => void) {
    if (!this.ctx || this.isMuted || !this.masterGain || this.ctx.state === 'closed') {
      onDone?.();
      return;
    }
    this.stopTransmissionFragment();

    const base = this.ctx.currentTime + 0.04;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1080, base);
    bp.Q.setValueAtTime(2.6, base);

    const fragGain = this.ctx.createGain();
    fragGain.gain.setValueAtTime(0.085, base);
    bp.connect(fragGain);
    fragGain.connect(this.masterGain);

    // Subtle SSB-filtered carrier tones evoking distant watch cadence (· — · · | — — —)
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
      env.gain.linearRampToValueAtTime(0.32, base + s.off + 0.025);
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
      this.stopTransmissionFragment();
      onDone?.();
    }, 2850);
  }

  public stopTransmissionFragment() {
    if (this.fragmentTimeoutId) {
      clearTimeout(this.fragmentTimeoutId);
      this.fragmentTimeoutId = null;
    }
    for (const n of this.activeFragmentNodes) {
      n.stop();
      n.disconnect();
    }
    this.activeFragmentNodes = [];
  }

  public destroy() {
    this.isMuted = true;
    this.stopTransmissionFragment();
    try {
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
      }
    } catch {}
    try {
      this.humOsc?.stop();
      this.humOsc?.disconnect();
    } catch {}
    try {
      this.carrierOsc?.stop();
      this.carrierOsc?.disconnect();
    } catch {}
    try {
      this.staticSource?.stop();
      this.staticSource?.disconnect();
    } catch {}
    try {
      this.ventLfo?.stop();
      this.ventLfo?.disconnect();
      this.ventLfoGain?.disconnect();
    } catch {}
    try {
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
    this.masterGain = null;
    this.humOsc = null;
    this.humGain = null;
    this.carrierOsc = null;
    this.carrierGain = null;
    this.staticSource = null;
    this.staticFilter = null;
    this.staticGain = null;
    this.ventLfo = null;
    this.ventLfoGain = null;
  }
}
