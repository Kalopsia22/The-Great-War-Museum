import type { WartimeAudioRecord } from '../data/oralHistoryAndBroadcasts';

/**
 * Pure Web Audio API wireless & archival acetate ambience synthesizer.
 * Synthesizes valve hum, shortwave static hiss / 78-RPM surface crackle,
 * heterodyne station tuning sweeps, and BBC "V" call-sign chimes with zero external audio files.
 */
class WartimeRadioAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;
  private humOsc: OscillatorNode | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private lfoGain: GainNode | null = null;
  private bandpassFilter: BiquadFilterNode | null = null;
  private active = false;
  private ambientLevel = 0.35;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setAmbientLevel(level: number): void {
    this.ambientLevel = Math.max(0, Math.min(1, Number.isFinite(level) ? level : 0.35));
    if (this.ctx && this.masterGain && this.active) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(0.015 + this.ambientLevel * 0.045, now, 0.08);
    }
  }

  public startAmbient(profile: WartimeAudioRecord['ambientProfile']): void {
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      this.stopAmbientImmediate();

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(
        0.014 + this.ambientLevel * 0.042,
        ctx.currentTime + 0.35
      );
      master.connect(ctx.destination);

      // 2.5s seamless noise buffer with gentle crackle clicks
      const length = Math.floor(ctx.sampleRate * 2.5);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      const crackleProb = profile === 'phonograph_ww1' ? 0.0045 : 0.0022;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.04 * white) / 1.04;
        const click = Math.random() < crackleProb ? (Math.random() * 2 - 1) * 0.85 : 0;
        data[i] = Math.max(-1, Math.min(1, last * 1.9 + click));
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value =
        profile === 'phonograph_ww1' ? 1280 : profile === 'roof_broadcast' ? 1620 : 1850;
      bandpass.Q.value = profile === 'shortwave_ww2' ? 1.55 : 0.95;

      const noiseGain = ctx.createGain();
      noiseGain.gain.value = profile === 'shortwave_ww2' ? 0.85 : 0.65;

      // Subtle shortwave fading LFO
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = profile === 'shortwave_ww2' ? 0.28 : 0.14;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = profile === 'shortwave_ww2' ? 420 : 120;
      lfo.connect(lfoGain);
      lfoGain.connect(bandpass.frequency);

      // Warm 50/60Hz vacuum-tube transformer hum
      const hum = ctx.createOscillator();
      hum.type = 'sine';
      hum.frequency.value = profile === 'roof_broadcast' ? 60 : 50;
      const humGain = ctx.createGain();
      humGain.gain.value = 0.08;

      noise.connect(bandpass);
      bandpass.connect(noiseGain);
      noiseGain.connect(master);

      hum.connect(humGain);
      humGain.connect(master);

      noise.start();
      hum.start();
      lfo.start();

      this.masterGain = master;
      this.noiseSource = noise;
      this.bandpassFilter = bandpass;
      this.humOsc = hum;
      this.lfoOsc = lfo;
      this.lfoGain = lfoGain;
      this.active = true;
    } catch {
      this.active = false;
    }
  }

  public playTuningSweep(): void {
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1480, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.14);
      osc.frequency.exponentialRampToValueAtTime(1060, now + 0.28);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.032, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.32);
    } catch {
      // ignore blocked audio
    }
  }

  public playVCallSign(): void {
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      // Classic BBC rhythmic Morse 'V' (... -) mapped gently on 440Hz/349Hz tones
      const notes = [
        { offset: 0.0, dur: 0.08, freq: 440 },
        { offset: 0.14, dur: 0.08, freq: 440 },
        { offset: 0.28, dur: 0.08, freq: 440 },
        { offset: 0.44, dur: 0.32, freq: 349.23 },
      ];
      for (const n of notes) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(n.freq, now + n.offset);
        gain.gain.setValueAtTime(0.0005, now + n.offset);
        gain.gain.linearRampToValueAtTime(0.035, now + n.offset + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + n.offset + n.dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + n.offset);
        osc.stop(now + n.offset + n.dur + 0.02);
      }
    } catch {
      // ignore
    }
  }

  private stopAmbientImmediate(): void {
    try {
      this.noiseSource?.stop();
      this.noiseSource?.disconnect();
    } catch {
      // ignore
    }
    try {
      this.humOsc?.stop();
      this.humOsc?.disconnect();
    } catch {
      // ignore
    }
    try {
      this.lfoOsc?.stop();
      this.lfoOsc?.disconnect();
      this.lfoGain?.disconnect();
      this.bandpassFilter?.disconnect();
      this.masterGain?.disconnect();
    } catch {
      // ignore
    }
    this.noiseSource = null;
    this.humOsc = null;
    this.lfoOsc = null;
    this.lfoGain = null;
    this.bandpassFilter = null;
    this.masterGain = null;
    this.active = false;
  }

  public stopAmbient(): void {
    try {
      if (this.ctx && this.masterGain && this.active) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
        this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
        window.setTimeout(() => this.stopAmbientImmediate(), 200);
        return;
      }
    } catch {
      // ignore
    }
    this.stopAmbientImmediate();
  }

  public dispose(): void {
    this.stopAmbientImmediate();
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close().catch(() => {});
    }
    this.ctx = null;
  }
}

export const wartimeRadioAudio = new WartimeRadioAudioEngine();
