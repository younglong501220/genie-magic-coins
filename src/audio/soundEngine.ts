class SoundEngine {
  private audioCtx: AudioContext | null = null;
  public isMuted: boolean = false;

  private getContext(): AudioContext | null {
    if (this.isMuted) return null;
    if (!this.audioCtx && typeof window !== 'undefined') {
      const AudioContextClass =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  public playTone(
    freq: number,
    type: OscillatorType,
    duration: number,
    endFreq: number | null = null,
    gainVal: number = 0.15
  ) {
    if (this.isMuted) return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, ctx.currentTime + duration);
      }
      gain.gain.setValueAtTime(gainVal, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Ignore audio interaction restrictions
    }
  }

  public shoot(isPiercing = false, isMulti = false) {
    if (isPiercing) {
      this.playTone(420, 'sawtooth', 0.28, 980, 0.16);
      setTimeout(() => this.playTone(640, 'sine', 0.22, 1280, 0.15), 45);
    } else if (isMulti) {
      this.playTone(300, 'sine', 0.22, 720, 0.18);
      setTimeout(() => this.playTone(380, 'sine', 0.22, 880, 0.16), 55);
    } else {
      this.playTone(320, 'sine', 0.25, 780, 0.2);
    }
  }

  public hit(combo = 1) {
    const pitchBoost = Math.min(combo - 1, 8) * 65;
    this.playTone(980 + pitchBoost, 'triangle', 0.12, 1400 + pitchBoost, 0.18);
    setTimeout(() => {
      this.playTone(1560 + pitchBoost, 'sine', 0.18, 1960 + pitchBoost, 0.12);
    }, 40);
  }

  public rubyHit() {
    this.playTone(1240, 'triangle', 0.16, 1860, 0.2);
    setTimeout(() => this.playTone(1760, 'sine', 0.24, 2340, 0.15), 45);
  }

  public orbRestore() {
    [587, 880, 1174].forEach((f, i) => {
      setTimeout(() => this.playTone(f, 'sine', 0.25, f * 1.1, 0.18), i * 70);
    });
  }

  public wishActivate() {
    [440, 554, 659, 880].forEach((f, i) => {
      setTimeout(() => this.playTone(f, 'triangle', 0.22, f * 1.06, 0.16), i * 65);
    });
  }

  public bounce() {
    this.playTone(260, 'sine', 0.08, 180, 0.1);
  }

  public win() {
    [523, 659, 783, 1046, 1318].forEach((f, i) => {
      setTimeout(() => this.playTone(f, 'triangle', 0.4, f * 1.05, 0.2), i * 110);
    });
  }

  public lose() {
    [380, 310, 240, 170].forEach((f, i) => {
      setTimeout(() => this.playTone(f, 'sawtooth', 0.35, f * 0.7, 0.15), i * 130);
    });
  }
}

export const Sound = new SoundEngine();
