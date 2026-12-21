const MUTE_KEY = 'orbix_muted_v2';

class OrbiXSoundEngine {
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
    gainPeak = 0.09,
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
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, f1), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.015, dur * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {
      /* ignore */
    }
  }

  /** Crisp retro console button tap */
  public playClick(): void {
    this.tone(520, 680, 0.05, 'triangle', 0.075);
  }

  /** Cheerful character selection pop */
  public playSelectChar(isCat = false): void {
    if (isCat) {
      this.tone(660, 880, 0.09, 'sine', 0.09, 0);
      this.tone(880, 740, 0.14, 'sine', 0.08, 0.08);
      return;
    }
    this.tone(440, 660, 0.07, 'triangle', 0.08, 0);
    this.tone(660, 880, 0.1, 'triangle', 0.08, 0.06);
  }

  /** Soft Professor Layton typewriter blip */
  public playDialogueBlip(isCommander = true): void {
    const base = isCommander ? 235 + Math.random() * 35 : 460 + Math.random() * 65;
    this.tone(base, base * 0.96, 0.032, isCommander ? 'triangle' : 'sine', 0.038);
  }

  /** Helmet bubble snap-on click + glass sparkle */
  public playHelmetLock(): void {
    this.tone(320, 180, 0.06, 'square', 0.07, 0);
    this.tone(880, 1320, 0.16, 'sine', 0.075, 0.05);
    this.tone(1760, 1760, 0.2, 'sine', 0.045, 0.09);
  }

  public playLaunch(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const dur = 0.85;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(160, now);
      filter.frequency.exponentialRampToValueAtTime(1500, now + dur * 0.55);
      filter.frequency.exponentialRampToValueAtTime(300, now + dur);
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
    this.tone(140, 420, 0.65, 'sawtooth', 0.04);
  }

  public playSuccess(): void {
    this.tone(523.25, 523.25, 0.12, 'triangle', 0.11, 0);
    this.tone(659.25, 659.25, 0.13, 'triangle', 0.11, 0.08);
    this.tone(783.99, 783.99, 0.15, 'triangle', 0.11, 0.16);
    this.tone(1046.5, 1046.5, 0.28, 'sine', 0.12, 0.24);
  }

  public playError(): void {
    this.tone(240, 150, 0.15, 'sawtooth', 0.065, 0);
    this.tone(175, 120, 0.2, 'sawtooth', 0.055, 0.11);
  }

  public playLaser(): void {
    this.tone(1280, 210, 0.2, 'sawtooth', 0.08, 0);
    this.tone(860, 160, 0.18, 'triangle', 0.06, 0.03);
  }

  public playFreeze(): void {
    this.tone(1600, 900, 0.15, 'sine', 0.085, 0);
    this.tone(1200, 2100, 0.22, 'triangle', 0.07, 0.08);
    this.tone(2200, 1100, 0.26, 'sine', 0.055, 0.16);
  }

  public playAsteroidHit(): void {
    this.tone(300, 68, 0.13, 'square', 0.075, 0);
    this.tone(130, 48, 0.15, 'sawtooth', 0.055, 0.02);
  }

  public playGravityFlip(): void {
    this.tone(660, 220, 0.25, 'sine', 0.085, 0);
    this.tone(220, 660, 0.25, 'triangle', 0.065, 0.16);
  }

  public playAlert(): void {
    this.tone(580, 420, 0.12, 'square', 0.06, 0);
    this.tone(420, 320, 0.14, 'square', 0.055, 0.11);
  }

  public playShield(): void {
    this.tone(440, 660, 0.14, 'sine', 0.085, 0);
    this.tone(660, 880, 0.2, 'triangle', 0.075, 0.09);
  }

  public playHyperspace(): void {
    this.tone(220, 1180, 0.4, 'sawtooth', 0.07, 0);
    this.tone(440, 1760, 0.46, 'sine', 0.085, 0.06);
  }

  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => {
      this.tone(n, n, 0.28, i % 2 === 0 ? 'triangle' : 'sine', 0.11, i * 0.1);
    });
  }
}

export const astroSound = new OrbiXSoundEngine();
