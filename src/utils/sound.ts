const MUTE_KEY = 'astro_eso_muted_v1';

class AstroSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        this.muted = window.localStorage.getItem(MUTE_KEY) === '1';
      } catch {
        this.muted = false;
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(val: boolean): void {
    this.muted = val;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(MUTE_KEY, val ? '1' : '0');
      } catch {
        /* ignore */
      }
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private getCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      try {
        this.ctx = new Ctx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        /* ignore */
      });
    }
    return this.ctx;
  }

  private tone(
    f0: number,
    f1: number,
    dur: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.1,
    delay = 0
  ): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, now);
      if (f1 !== f0) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(25, f1), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.02, dur * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    } catch {
      /* ignore */
    }
  }

  public playClick(): void {
    this.tone(580, 740, 0.055, 'triangle', 0.07);
  }

  public playLaunch(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const dur = 0.7;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(180, now);
      filter.frequency.exponentialRampToValueAtTime(1600, now + dur * 0.6);
      filter.frequency.exponentialRampToValueAtTime(320, now + dur);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.09);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + dur + 0.02);
    } catch {
      /* ignore */
    }
    this.tone(120, 380, 0.55, 'sawtooth', 0.04);
  }

  public playSuccess(): void {
    this.tone(523.25, 523.25, 0.13, 'triangle', 0.11, 0);
    this.tone(659.25, 659.25, 0.14, 'triangle', 0.11, 0.08);
    this.tone(783.99, 783.99, 0.16, 'triangle', 0.11, 0.16);
    this.tone(1046.5, 1046.5, 0.3, 'sine', 0.12, 0.24);
  }

  public playError(): void {
    this.tone(240, 150, 0.16, 'sawtooth', 0.07, 0);
    this.tone(170, 115, 0.22, 'sawtooth', 0.06, 0.12);
  }

  public playLaser(): void {
    this.tone(1380, 190, 0.22, 'sawtooth', 0.085, 0);
    this.tone(920, 150, 0.2, 'triangle', 0.065, 0.03);
  }

  public playFreeze(): void {
    this.tone(1600, 900, 0.16, 'sine', 0.09, 0);
    this.tone(1200, 2100, 0.22, 'triangle', 0.075, 0.08);
    this.tone(2200, 1100, 0.28, 'sine', 0.06, 0.18);
  }

  public playAsteroidHit(): void {
    this.tone(320, 68, 0.14, 'square', 0.08, 0);
    this.tone(140, 48, 0.16, 'sawtooth', 0.06, 0.02);
  }

  public playGravityFlip(): void {
    this.tone(660, 220, 0.28, 'sine', 0.09, 0);
    this.tone(220, 660, 0.28, 'triangle', 0.07, 0.18);
  }

  public playShield(): void {
    this.tone(440, 660, 0.15, 'sine', 0.09, 0);
    this.tone(660, 880, 0.22, 'triangle', 0.08, 0.09);
  }

  public playHyperspace(): void {
    this.tone(220, 1180, 0.42, 'sawtooth', 0.075, 0);
    this.tone(440, 1760, 0.48, 'sine', 0.09, 0.06);
  }

  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => {
      this.tone(n, n, 0.28, i % 2 === 0 ? 'triangle' : 'sine', 0.11, i * 0.1);
    });
  }
}

export const astroSound = new AstroSoundEngine();
