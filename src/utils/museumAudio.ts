/**
 * Multi-channel Web Audio API procedural soundscape engine for The Great War Museum.
 * Synthesizes Forest & Canopy (wind + organic birdsong), Exhibition Hall Acoustics
 * (vaulted limestone resonance + gentle tonal warmth), and Historical Archive Room
 * (reading-room tone + subtle brass chronometer cadence).
 *
 * Muted by default; AudioContext is only initialized upon explicit user interaction.
 */

import type { SpatialViewMode } from './museumNavigation';
import {
  DEFAULT_SOUNDSCAPE_EFFECTS,
  MORSE_WORDS,
  clampGain,
  describeActiveZoneLabel,
  resolveChannelsForPreset,
  resolveMorsePattern,
  resolveZoneAutoMix,
  type SoundscapeChannelId,
  type SoundscapeEffectFlags,
  type SoundscapeEffectId,
  type SoundscapePresetId,
  type SoundscapeSnapshot,
} from './museumSoundscapeConfig';

const EFFECTS_STORAGE_KEY = 'gwm-soundscape-effects';

function loadSavedEffects(): SoundscapeEffectFlags {
  if (typeof window === 'undefined') return { ...DEFAULT_SOUNDSCAPE_EFFECTS };
  try {
    const raw = window.localStorage.getItem(EFFECTS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SOUNDSCAPE_EFFECTS };
    const parsed = JSON.parse(raw) as Partial<SoundscapeEffectFlags>;
    return {
      radioStatic: Boolean(parsed.radioStatic),
      telegraphClicks: Boolean(parsed.telegraphClicks),
      hallEcho: parsed.hallEcho === undefined ? true : Boolean(parsed.hallEcho),
    };
  } catch {
    return { ...DEFAULT_SOUNDSCAPE_EFFECTS };
  }
}

type SoundscapeListener = (snapshot: SoundscapeSnapshot) => void;

class MuseumSoundscape {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;

  private forestGain: GainNode | null = null;
  private hallGain: GainNode | null = null;
  private archiveGain: GainNode | null = null;
  private radioGain: GainNode | null = null;
  private telegraphGain: GainNode | null = null;
  private hallEchoWetGain: GainNode | null = null;
  private hallFeedbackNode: GainNode | null = null;

  private audioSources: Array<{ stop: () => void; disconnect: () => void }> = [];
  private audioNodes: AudioNode[] = [];
  private schedulerId: number | null = null;
  private stopTimerId: number | null = null;
  private morseWordIdx = 0;
  private running = false;
  private tickPhase = 0;

  private enabled = false;
  private masterVolume = 0.72;
  private preset: SoundscapePresetId = 'auto';
  private autoMatchScene = true;
  private activeZone: SpatialViewMode = 'rotunda';
  private channels: Record<SoundscapeChannelId, number> = resolveZoneAutoMix('rotunda');
  private effects: SoundscapeEffectFlags = loadSavedEffects();

  private listeners = new Set<SoundscapeListener>();

  public isEnabled(): boolean {
    return this.enabled;
  }

  public getSnapshot(): SoundscapeSnapshot {
    return {
      enabled: this.enabled,
      masterVolume: this.masterVolume,
      preset: this.preset,
      autoMatchScene: this.autoMatchScene,
      activeZone: this.activeZone,
      activeZoneLabel: describeActiveZoneLabel(this.activeZone),
      channels: { ...this.channels },
      effects: { ...this.effects },
    };
  }

  public subscribe(listener: SoundscapeListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((cb) => cb(snap));
  }

  public toggle(): boolean {
    if (this.enabled) {
      this.stop();
      return false;
    }
    this.start();
    return true;
  }

  public setEnabled(next: boolean): void {
    if (next === this.enabled) return;
    if (next) {
      this.start();
    } else {
      this.stop();
    }
  }

  public setMasterVolume(value: number): void {
    this.masterVolume = clampGain(value);
    this.applyGainsSmoothly(0.12);
    this.emit();
  }

  public setChannelLevel(channel: SoundscapeChannelId, value: number): void {
    this.channels[channel] = clampGain(value);
    if (this.autoMatchScene || this.preset === 'auto') {
      this.autoMatchScene = false;
    }
    this.applyGainsSmoothly(0.12);
    this.emit();
  }

  public setPreset(preset: SoundscapePresetId): void {
    this.preset = preset;
    this.autoMatchScene = preset === 'auto';
    this.channels = resolveChannelsForPreset(preset, this.activeZone);
    this.applyGainsSmoothly(0.45);
    this.emit();
  }

  public setAutoMatchScene(autoMatch: boolean, viewMode?: SpatialViewMode): void {
    if (viewMode) {
      this.activeZone = viewMode;
    }
    this.autoMatchScene = autoMatch;
    if (autoMatch) {
      this.preset = 'auto';
      this.channels = resolveZoneAutoMix(this.activeZone);
      this.applyGainsSmoothly(0.55);
    }
    this.emit();
  }

  public syncSceneContext(viewMode: SpatialViewMode): void {
    if (this.activeZone === viewMode) return;
    this.activeZone = viewMode;
    if (this.autoMatchScene) {
      this.channels = resolveZoneAutoMix(viewMode);
      this.applyGainsSmoothly(0.9);
    }
    this.emit();
  }

  public setEffectEnabled(effect: SoundscapeEffectId, enabled: boolean): void {
    this.effects[effect] = enabled;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(EFFECTS_STORAGE_KEY, JSON.stringify(this.effects));
      } catch {
        // ignore storage errors
      }
    }
    if (enabled && !this.enabled) {
      this.start();
    } else {
      this.applyGainsSmoothly(0.28);
      this.emit();
    }
    if (effect === 'telegraphClicks' && enabled) {
      this.triggerTelegraphBurst();
    }
  }

  public toggleEffect(effect: SoundscapeEffectId): boolean {
    const next = !this.effects[effect];
    this.setEffectEnabled(effect, next);
    return next;
  }

  public triggerTelegraphBurst(word?: string): void {
    if (!this.enabled) {
      this.start();
    }
    if (!this.ctx || !this.telegraphGain) return;
    const chosen = word ?? MORSE_WORDS[this.morseWordIdx % MORSE_WORDS.length];
    this.morseWordIdx += 1;
    const pulses = resolveMorsePattern(chosen, 82);
    const baseTime = this.ctx.currentTime + 0.04;
    for (const p of pulses) {
      this.scheduleTelegraphClick(baseTime + p.offsetMs / 1000, p.durationMs / 1000);
    }
  }

  public start(): void {
    if (typeof window === 'undefined') return;
    try {
      if (this.stopTimerId !== null) {
        window.clearTimeout(this.stopTimerId);
        this.stopTimerId = null;
      }

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }

      if (!this.running) {
        this.buildAudioGraph();
      }

      this.enabled = true;
      this.applyGainsSmoothly(0.85);
      this.emit();
    } catch {
      this.enabled = false;
      this.emit();
    }
  }

  public stop(): void {
    this.enabled = false;
    this.emit();
    if (typeof window === 'undefined') return;
    try {
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
        this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      }
      if (this.stopTimerId !== null) {
        window.clearTimeout(this.stopTimerId);
      }
      this.stopTimerId = window.setTimeout(() => {
        this.teardownAudioGraph();
        this.stopTimerId = null;
      }, 280);
    } catch {
      this.teardownAudioGraph();
    }
  }

  public playStepChime(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(528, now);
      osc.frequency.exponentialRampToValueAtTime(396, now + 0.34);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.042 * Math.max(0.2, this.masterVolume), now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.45);
    } catch {
      // ignore audio context interruptions
    }
  }

  private buildNoiseBuffer(seconds: number, pinkWeight: number): AudioBuffer | null {
    if (!this.ctx) return null;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let brown = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      const pink = (b0 + b1 + b2 + white * 0.1848) * 0.16;
      brown = (brown + 0.02 * white) / 1.02;
      data[i] = pink * pinkWeight + brown * (1 - pinkWeight) * 1.6;
    }
    return buffer;
  }

  private buildAudioGraph(): void {
    if (!this.ctx || this.running) return;
    const ctx = this.ctx;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.ratio.value = 3;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.connect(compressor);
    compressor.connect(ctx.destination);

    // -----------------------------------------------------------------------
    // CHANNEL 1: FOREST & CANOPY (Wind rustle + distant thrush birdsong)
    // -----------------------------------------------------------------------
    const forestGain = ctx.createGain();
    forestGain.gain.value = 0.0001;
    forestGain.connect(master);

    const windBuf = this.buildNoiseBuffer(4.0, 0.78);
    if (windBuf) {
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = windBuf;
      windSrc.loop = true;

      const canopyFilter = ctx.createBiquadFilter();
      canopyFilter.type = 'bandpass';
      canopyFilter.frequency.value = 380;
      canopyFilter.Q.value = 0.95;

      const foliageFilter = ctx.createBiquadFilter();
      foliageFilter.type = 'bandpass';
      foliageFilter.frequency.value = 1650;
      foliageFilter.Q.value = 1.6;

      const foliageTrim = ctx.createGain();
      foliageTrim.gain.value = 0.24;

      const windLfo = ctx.createOscillator();
      windLfo.type = 'sine';
      windLfo.frequency.value = 0.11;
      const windLfoDepth = ctx.createGain();
      windLfoDepth.gain.value = 140;
      windLfo.connect(windLfoDepth);
      windLfoDepth.connect(canopyFilter.frequency);

      const canopyOut = ctx.createGain();
      canopyOut.gain.value = 0.55;

      windSrc.connect(canopyFilter);
      canopyFilter.connect(canopyOut);
      canopyOut.connect(forestGain);

      windSrc.connect(foliageFilter);
      foliageFilter.connect(foliageTrim);
      foliageTrim.connect(forestGain);

      windSrc.start();
      windLfo.start();
      this.audioSources.push(windSrc, windLfo);
      this.audioNodes.push(canopyFilter, foliageFilter, foliageTrim, windLfoDepth, canopyOut);
    }

    // -----------------------------------------------------------------------
    // CHANNEL 2: EXHIBITION HALL ACOUSTICS (Vaulted stone air & subtle chord)
    // -----------------------------------------------------------------------
    const hallGain = ctx.createGain();
    hallGain.gain.value = 0.0001;
    hallGain.connect(master);

    const hallAirFilter = ctx.createBiquadFilter();
    hallAirFilter.type = 'lowpass';
    hallAirFilter.frequency.value = 320;

    // Controllable vaulted limestone hall dual-tap echo return
    const hallDelay = ctx.createDelay(0.9);
    hallDelay.delayTime.value = 0.28;
    const hallEchoTap2 = ctx.createDelay(0.9);
    hallEchoTap2.delayTime.value = 0.44;
    const hallFeedback = ctx.createGain();
    hallFeedback.gain.value = this.effects.hallEcho ? 0.48 : 0.08;
    const hallEchoWetGain = ctx.createGain();
    hallEchoWetGain.gain.value = this.effects.hallEcho ? 0.72 : 0.0001;
    const hallEchoLp = ctx.createBiquadFilter();
    hallEchoLp.type = 'lowpass';
    hallEchoLp.frequency.value = 920;

    hallAirFilter.connect(hallDelay);
    hallDelay.connect(hallFeedback);
    hallFeedback.connect(hallEchoTap2);
    hallEchoTap2.connect(hallEchoLp);
    hallEchoLp.connect(hallEchoWetGain);
    hallEchoLp.connect(hallDelay);
    hallEchoWetGain.connect(hallGain);
    hallAirFilter.connect(hallGain);

    const freqs = [73.42, 110.0, 146.83, 185.0];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      g.gain.value = idx === 0 ? 0.14 : 0.048;
      osc.connect(g);
      g.connect(hallAirFilter);
      osc.start();
      this.audioSources.push(osc);
      this.audioNodes.push(g);
    });

    if (windBuf) {
      const roomAirSrc = ctx.createBufferSource();
      roomAirSrc.buffer = windBuf;
      roomAirSrc.loop = true;
      const roomAirBp = ctx.createBiquadFilter();
      roomAirBp.type = 'bandpass';
      roomAirBp.frequency.value = 210;
      roomAirBp.Q.value = 0.7;
      const roomAirLevel = ctx.createGain();
      roomAirLevel.gain.value = 0.18;
      roomAirSrc.connect(roomAirBp);
      roomAirBp.connect(roomAirLevel);
      roomAirLevel.connect(hallGain);
      roomAirSrc.start();
      this.audioSources.push(roomAirSrc);
      this.audioNodes.push(roomAirBp, roomAirLevel);
    }

    // -----------------------------------------------------------------------
    // CHANNEL 3: HISTORICAL ARCHIVE ROOM (Reading room floor + chronometer)
    // -----------------------------------------------------------------------
    const archiveGain = ctx.createGain();
    archiveGain.gain.value = 0.0001;
    archiveGain.connect(master);

    if (windBuf) {
      const archAir = ctx.createBufferSource();
      archAir.buffer = windBuf;
      archAir.loop = true;
      const archLp = ctx.createBiquadFilter();
      archLp.type = 'lowpass';
      archLp.frequency.value = 180;
      const archTrim = ctx.createGain();
      archTrim.gain.value = 0.16;
      archAir.connect(archLp);
      archLp.connect(archTrim);
      archTrim.connect(archiveGain);
      archAir.start();
      this.audioSources.push(archAir);
      this.audioNodes.push(archLp, archTrim);
    }

    // -----------------------------------------------------------------------
    // CHANNEL 4: WARTIME SHORTWAVE RADIO STATIC (Hiss + flutter + valve pops)
    // -----------------------------------------------------------------------
    const radioGain = ctx.createGain();
    radioGain.gain.value = 0.0001;
    radioGain.connect(master);
    if (windBuf) {
      const staticSrc = ctx.createBufferSource();
      staticSrc.buffer = windBuf;
      staticSrc.loop = true;

      const staticBp = ctx.createBiquadFilter();
      staticBp.type = 'bandpass';
      staticBp.frequency.value = 2150;
      staticBp.Q.value = 1.15;

      const staticShelf = ctx.createBiquadFilter();
      staticShelf.type = 'highpass';
      staticShelf.frequency.value = 900;

      const carrierLfo = ctx.createOscillator();
      carrierLfo.type = 'sine';
      carrierLfo.frequency.value = 0.38;
      const carrierDepth = ctx.createGain();
      carrierDepth.gain.value = 460;
      carrierLfo.connect(carrierDepth);
      carrierDepth.connect(staticBp.frequency);

      // Subtle nostalgic heterodyne carrier hum far beneath the hiss
      const carrierTone = ctx.createOscillator();
      carrierTone.type = 'sine';
      carrierTone.frequency.value = 1040;
      const carrierToneGain = ctx.createGain();
      carrierToneGain.gain.value = 0.012;
      carrierTone.connect(carrierToneGain);
      carrierToneGain.connect(radioGain);

      staticSrc.connect(staticShelf);
      staticShelf.connect(staticBp);
      staticBp.connect(radioGain);

      staticSrc.start();
      carrierLfo.start();
      carrierTone.start();
      this.audioSources.push(staticSrc, carrierLfo, carrierTone);
      this.audioNodes.push(staticBp, staticShelf, carrierDepth, carrierToneGain);
    }

    // -----------------------------------------------------------------------
    // CHANNEL 5: ACOUSTIC TELEGRAPH CLICKS (Mechanical brass Morse relay bus)
    // -----------------------------------------------------------------------
    const telegraphGain = ctx.createGain();
    telegraphGain.gain.value = 0.0001;
    telegraphGain.connect(master);
    // Feed subtle echo into hall delay when hallEcho is active
    telegraphGain.connect(hallEchoTap2);

    this.compressor = compressor;
    this.masterGain = master;
    this.forestGain = forestGain;
    this.hallGain = hallGain;
    this.archiveGain = archiveGain;
    this.radioGain = radioGain;
    this.telegraphGain = telegraphGain;
    this.hallEchoWetGain = hallEchoWetGain;
    this.hallFeedbackNode = hallFeedback;
    this.audioNodes.push(
      compressor,
      master,
      forestGain,
      hallGain,
      archiveGain,
      radioGain,
      telegraphGain,
      hallAirFilter,
      hallDelay,
      hallEchoTap2,
      hallEchoLp,
      hallEchoWetGain,
      hallFeedback
    );
    this.running = true;

    // Gentle scheduler for organic birdsong, archive chronometer, radio crackle & Morse dispatches
    this.schedulerId = window.setInterval(() => {
      if (!this.enabled || !this.ctx || !this.running) return;
      this.tickPhase += 1;

      if (this.channels.archive > 0.08 && this.archiveGain) {
        this.triggerArchiveChronometerTick();
      }
      if (
        this.channels.forest > 0.15 &&
        this.forestGain &&
        this.tickPhase % 3 === 0 &&
        Math.random() < 0.72
      ) {
        this.triggerForestBirdsongNote();
      }
      if (this.effects.radioStatic && this.radioGain && Math.random() < 0.65) {
        this.triggerRadioCrackle();
      }
      if (
        this.effects.telegraphClicks &&
        this.telegraphGain &&
        this.tickPhase % 5 === 0
      ) {
        const word = MORSE_WORDS[this.morseWordIdx % MORSE_WORDS.length];
        this.morseWordIdx += 1;
        const pulses = resolveMorsePattern(word, 85);
        const tBase = this.ctx.currentTime + 0.05;
        for (const p of pulses) {
          this.scheduleTelegraphClick(tBase + p.offsetMs / 1000, p.durationMs / 1000);
        }
      }
    }, 1000);
  }

  private triggerRadioCrackle(): void {
    if (!this.ctx || !this.radioGain) return;
    try {
      const pops = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < pops; i++) {
        const t = this.ctx.currentTime + Math.random() * 0.65;
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(1600 + Math.random() * 2400, t);
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.032 + Math.random() * 0.025, t + 0.002);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.018);
        osc.connect(env);
        env.connect(this.radioGain);
        osc.start(t);
        osc.stop(t + 0.022);
      }
    } catch {
      // ignore transient audio glitches
    }
  }

  private scheduleTelegraphClick(startTime: number, durationSec: number): void {
    if (!this.ctx || !this.telegraphGain) return;
    try {
      // Down-stroke mechanical brass clack
      const makeClack = (t: number, pitch: number, gainPeak: number) => {
        if (!this.ctx || !this.telegraphGain) return;
        const osc = this.ctx.createOscillator();
        const bp = this.ctx.createBiquadFilter();
        const env = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(pitch, t);
        osc.frequency.exponentialRampToValueAtTime(pitch * 0.42, t + 0.022);
        bp.type = 'bandpass';
        bp.frequency.value = 1850;
        bp.Q.value = 2.4;
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(gainPeak, t + 0.002);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.026);
        osc.connect(bp);
        bp.connect(env);
        env.connect(this.telegraphGain);
        osc.start(t);
        osc.stop(t + 0.03);
      };
      // Contact make click + faint brass buzz coil tone + contact break click
      makeClack(startTime, 1980, 0.22);
      makeClack(startTime + Math.max(0.045, durationSec), 1460, 0.14);

      const coil = this.ctx.createOscillator();
      const coilEnv = this.ctx.createGain();
      coil.type = 'triangle';
      coil.frequency.setValueAtTime(760, startTime);
      coilEnv.gain.setValueAtTime(0.0001, startTime);
      coilEnv.gain.linearRampToValueAtTime(0.06, startTime + 0.006);
      coilEnv.gain.setValueAtTime(0.048, startTime + Math.max(0.02, durationSec - 0.01));
      coilEnv.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec + 0.012);
      coil.connect(coilEnv);
      coilEnv.connect(this.telegraphGain);
      coil.start(startTime);
      coil.stop(startTime + durationSec + 0.018);
    } catch {
      // ignore transient audio glitches
    }
  }

  private triggerArchiveChronometerTick(): void {
    if (!this.ctx || !this.archiveGain) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const env = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(this.tickPhase % 2 === 0 ? 1180 : 960, now);
      filter.type = 'bandpass';
      filter.frequency.value = 1100;
      filter.Q.value = 3.2;

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.045, now + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);

      osc.connect(filter);
      filter.connect(env);
      env.connect(this.archiveGain);
      osc.start(now);
      osc.stop(now + 0.045);
    } catch {
      // ignore audio glitches
    }
  }

  private triggerForestBirdsongNote(): void {
    if (!this.ctx || !this.forestGain) return;
    try {
      const now = this.ctx.currentTime;
      const phrases = 1 + Math.floor(Math.random() * 2);
      const basePitch = 2100 + Math.random() * 750;

      for (let i = 0; i < phrases; i++) {
        const t0 = now + i * 0.24;
        const osc = this.ctx.createOscillator();
        const mod = this.ctx.createOscillator();
        const modGain = this.ctx.createGain();
        const env = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(basePitch, t0);
        osc.frequency.exponentialRampToValueAtTime(basePitch * (i === 0 ? 1.18 : 0.86), t0 + 0.14);

        mod.type = 'sine';
        mod.frequency.value = 26;
        modGain.gain.value = 65;
        mod.connect(modGain);
        modGain.connect(osc.frequency);

        env.gain.setValueAtTime(0.0001, t0);
        env.gain.linearRampToValueAtTime(0.022, t0 + 0.028);
        env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.19);

        osc.connect(env);
        env.connect(this.forestGain);
        osc.start(t0);
        mod.start(t0);
        osc.stop(t0 + 0.21);
        mod.stop(t0 + 0.21);
      }
    } catch {
      // ignore audio glitches
    }
  }

  private applyGainsSmoothly(fadeSeconds = 0.25): void {
    if (!this.ctx || !this.running) return;
    const now = this.ctx.currentTime;
    const end = now + Math.max(0.05, fadeSeconds);

    const setSmooth = (node: GainNode | null, target: number) => {
      if (!node) return;
      const safeTarget = Math.max(0.0001, target);
      node.gain.cancelScheduledValues(now);
      node.gain.setValueAtTime(Math.max(0.0001, node.gain.value), now);
      node.gain.linearRampToValueAtTime(safeTarget, end);
    };

    const masterTarget = this.enabled ? Math.max(0.0001, this.masterVolume * 0.34) : 0.0001;
    setSmooth(this.masterGain, masterTarget);
    setSmooth(this.forestGain, this.channels.forest * 0.38);
    setSmooth(this.hallGain, this.channels.hall * 0.34);
    setSmooth(this.archiveGain, this.channels.archive * 0.36);
    setSmooth(this.radioGain, this.effects.radioStatic ? 0.34 : 0.0001);
    setSmooth(this.telegraphGain, this.effects.telegraphClicks ? 0.42 : 0.0001);
    setSmooth(this.hallEchoWetGain, this.effects.hallEcho ? 0.72 : 0.0001);
    setSmooth(this.hallFeedbackNode, this.effects.hallEcho ? 0.48 : 0.08);
  }

  private teardownAudioGraph(): void {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    this.audioSources.forEach((s) => {
      try {
        s.stop();
        s.disconnect();
      } catch {
        // already stopped
      }
    });
    this.audioNodes.forEach((n) => {
      try {
        n.disconnect();
      } catch {
        // already disconnected
      }
    });
    this.audioSources = [];
    this.audioNodes = [];
    this.forestGain = null;
    this.hallGain = null;
    this.archiveGain = null;
    this.radioGain = null;
    this.telegraphGain = null;
    this.hallEchoWetGain = null;
    this.hallFeedbackNode = null;
    this.masterGain = null;
    this.compressor = null;
    this.running = false;
  }
}

export const museumAudio = new MuseumSoundscape();
