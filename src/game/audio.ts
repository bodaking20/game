import type { MusicTrackId } from './types';

export interface MusicTrackMeta {
  id: MusicTrackId;
  name: string;
  subtitle: string;
  bpm: number;
}

export const MUSIC_TRACKS: Record<MusicTrackId, MusicTrackMeta> = {
  tarab: {
    id: 'tarab',
    name: 'طرب شعبي قديم',
    subtitle: 'تقاسيم عود على مقام الحجاز مع إيقاع مقسوم بلدي دافي',
    bpm: 94,
  },
  lotus: {
    id: 'lotus',
    name: 'سهرة لوتس هادية',
    subtitle: 'أنغام قانون وناي رايقة على مقام النهاوند لقعدة القهوة',
    bpm: 74,
  },
};

export const MUSIC_TRACK_ORDER: MusicTrackId[] = ['tarab', 'lotus'];

export function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(Math.max(0, Math.min(1, value)) * 100) / 100;
}

export function computeEffectiveGain(
  volume: number,
  muted: boolean,
  enabled: boolean = true,
  maxGain: number = 1
): number {
  if (muted || !enabled) return 0;
  return clampVolume(volume) * maxGain;
}

// Traditional Egyptian Maqam Hijaz (D) melody pattern in Hz (32 sixteenth-note steps = 2 bars, seamless loop)
const TARAB_MELODY_HZ: (number | null)[] = [
  293.66, null, 311.13, 369.99, 392.0, null, 369.99, 311.13,
  293.66, null, 261.63, 293.66, 369.99, null, null, null,
  440.0, null, 466.16, 440.0, 392.0, null, 369.99, 392.0,
  369.99, 311.13, 293.66, null, 220.0, null, 293.66, null,
];

// Gentle Oud bass drone/ostinato for Tarab
const TARAB_BASS_HZ: (number | null)[] = [
  146.83, null, null, null, null, null, 110.0, null,
  146.83, null, null, null, 164.81, null, 146.83, null,
  196.0, null, null, null, 185.0, null, null, null,
  146.83, null, null, null, 110.0, null, 146.83, null,
];

// Classic Egyptian Maqsum percussion over 16 steps: D = Dum, T = Tak, k = soft Ka
const TARAB_PERC: ('D' | 'T' | 'k' | null)[] = [
  'D', null, 'T', null, null, 'k', 'T', null,
  'D', null, null, 'k', 'T', null, 'k', null,
];

// Relaxed Lotus / Vintage Nahawand Café melody (32 steps, gentle swaying evening feel)
const LOTUS_MELODY_HZ: (number | null)[] = [
  261.63, null, 293.66, null, 311.13, null, 392.0, null,
  349.23, null, 311.13, 293.66, 261.63, null, null, null,
  392.0, null, 415.3, null, 392.0, null, 349.23, null,
  311.13, null, 293.66, 261.63, 246.94, null, 261.63, null,
];

const LOTUS_PAD_HZ: (number | null)[] = [
  130.81, null, null, null, null, null, null, null,
  174.61, null, null, null, null, null, null, null,
  155.56, null, null, null, null, null, null, null,
  196.0, null, null, null, 130.81, null, null, null,
];

const LOTUS_PERC: ('D' | 'T' | 'k' | null)[] = [
  'D', null, null, null, 'k', null, 'T', null,
  'D', null, null, null, 'T', null, null, null,
];

class AhwaAudioEngine {
  private ctx: AudioContext | null = null;
  private musicMasterGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private loopTimer: number | null = null;
  private stepIndex = 0;
  private isPlayingLoop = false;

  public muted = false;
  public musicEnabled = true;
  public musicVolume = 0.45;
  public sfxVolume = 0.7;
  public musicTrack: MusicTrackId = 'tarab';

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      // Warm vintage Cairo radio filter chain for background music
      this.musicFilter = this.ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = 2400;
      this.musicFilter.Q.value = 0.7;

      this.musicMasterGain = this.ctx.createGain();
      this.musicMasterGain.gain.value = computeEffectiveGain(
        this.musicVolume,
        this.muted,
        this.musicEnabled,
        0.24
      );

      this.musicFilter.connect(this.musicMasterGain);
      this.musicMasterGain.connect(this.ctx.destination);

      // Short filtered white-noise buffer for gentle Riqq/Darbuka "Tak" strokes
      const sampleRate = this.ctx.sampleRate;
      const len = Math.floor(sampleRate * 0.08);
      const buf = this.ctx.createBuffer(1, len, sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
      }
      this.noiseBuffer = buf;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    this.updateMusicGain();
  }

  public configure(opts: {
    muted: boolean;
    musicEnabled: boolean;
    musicVolume: number;
    sfxVolume: number;
    musicTrack: MusicTrackId;
  }): void {
    const trackChanged = this.musicTrack !== opts.musicTrack;
    this.muted = opts.muted;
    this.musicEnabled = opts.musicEnabled;
    this.musicVolume = clampVolume(opts.musicVolume);
    this.sfxVolume = clampVolume(opts.sfxVolume);
    this.musicTrack = opts.musicTrack;

    this.updateMusicGain();

    if (this.isPlayingLoop && trackChanged) {
      this.restartScheduler();
    }
  }

  private updateMusicGain(): void {
    if (!this.ctx || !this.musicMasterGain) return;
    const target = computeEffectiveGain(this.musicVolume, this.muted, this.musicEnabled, 0.24);
    try {
      this.musicMasterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.06);
    } catch {
      this.musicMasterGain.gain.value = target;
    }
  }

  public startBackgroundMusic(): void {
    if (this.isPlayingLoop) {
      this.updateMusicGain();
      return;
    }
    this.isPlayingLoop = true;
    this.restartScheduler();
  }

  public stopBackgroundMusic(): void {
    this.isPlayingLoop = false;
    if (this.loopTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  private restartScheduler(): void {
    if (typeof window === 'undefined') return;
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    if (!this.isPlayingLoop) return;

    const meta = MUSIC_TRACKS[this.musicTrack];
    // 16th-note step duration in ms
    const stepMs = Math.round((60 / meta.bpm / 4) * 1000);
    this.stepIndex = 0;

    this.loopTimer = window.setInterval(() => {
      if (!this.isPlayingLoop || this.muted || !this.musicEnabled) return;
      if (!this.ctx || this.ctx.state !== 'running') return;
      this.playMusicStep(this.stepIndex);
      this.stepIndex = (this.stepIndex + 1) % 32;
    }, stepMs);
  }

  private playMusicStep(step: number): void {
    const ctx = this.ctx;
    const dest = this.musicFilter;
    if (!ctx || !dest) return;
    const now = ctx.currentTime;

    if (this.musicTrack === 'tarab') {
      const noteHz = TARAB_MELODY_HZ[step];
      if (noteHz) {
        this.triggerOudPluck(ctx, dest, noteHz, now, 0.36, 0.42);
      }
      const bassHz = TARAB_BASS_HZ[step];
      if (bassHz) {
        this.triggerOudPluck(ctx, dest, bassHz, now, 0.48, 0.25);
      }
      const perc = TARAB_PERC[step % 16];
      if (perc) {
        this.triggerDarbuka(ctx, dest, perc, now, 0.32);
      }
    } else {
      const noteHz = LOTUS_MELODY_HZ[step];
      if (noteHz) {
        this.triggerQanunPluck(ctx, dest, noteHz, now, 0.55, 0.34);
      }
      const padHz = LOTUS_PAD_HZ[step];
      if (padHz) {
        this.triggerNayWarmPad(ctx, dest, padHz, now, 1.5, 0.16);
      }
      const perc = LOTUS_PERC[step % 16];
      if (perc) {
        this.triggerDarbuka(ctx, dest, perc, now, 0.18);
      }
    }
  }

  private triggerOudPluck(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    now: number,
    duration: number,
    vol: number
  ): void {
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    harmonic.type = 'sawtooth';
    // Slight subtle pitch settle like a plucked wooden string
    osc.frequency.setValueAtTime(freq * 1.006, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.03);
    harmonic.frequency.setValueAtTime(freq * 2, now);

    const harmGain = ctx.createGain();
    harmGain.gain.value = 0.14;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    harmonic.connect(harmGain);
    harmGain.connect(gain);
    gain.connect(dest);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + duration + 0.02);
    harmonic.stop(now + duration + 0.02);
  }

  private triggerQanunPluck(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    now: number,
    duration: number,
    vol: number
  ): void {
    // Shimmering double-course Qanun pluck
    [1, 1.003].forEach((detune) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq * detune, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol * 0.55, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    });
  }

  private triggerNayWarmPad(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    now: number,
    duration: number,
    vol: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  private triggerDarbuka(
    ctx: AudioContext,
    dest: AudioNode,
    hit: 'D' | 'T' | 'k',
    now: number,
    vol: number
  ): void {
    if (hit === 'D') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(118, now);
      osc.frequency.exponentialRampToValueAtTime(56, now + 0.14);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.18);
    } else if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = hit === 'T' ? 1650 : 2400;
      bp.Q.value = 2.2;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(hit === 'T' ? vol * 0.65 : vol * 0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      src.connect(bp);
      bp.connect(gain);
      gain.connect(dest);
      src.start(now);
    }
  }

  private getSfxScale(): number {
    return computeEffectiveGain(this.sfxVolume, this.muted, true, 1);
  }

  public playCoin(): void {
    const scale = this.getSfxScale();
    if (scale <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const base = 880 * (0.95 + Math.random() * 0.1);
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.48, now + 0.08);
    gain.gain.setValueAtTime(0.09 * scale, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  public playMistakeAlert(): void {
    const scale = this.getSfxScale();
    if (scale <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.setValueAtTime(340, now + 0.09);
    gain.gain.setValueAtTime(0.065 * scale, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playFixChime(): void {
    const scale = this.getSfxScale();
    if (scale <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.085 * scale, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.19);
    });
  }

  public playUpgrade(): void {
    const scale = this.getSfxScale();
    if (scale <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.07;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.095 * scale, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playClick(): void {
    const scale = this.getSfxScale();
    if (scale <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.04);
    gain.gain.setValueAtTime(0.055 * scale, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }
}

export const ahwaAudio = new AhwaAudioEngine();
