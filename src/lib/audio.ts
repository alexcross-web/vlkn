/* Синтезированные звуки казино на Web Audio API — без внешних файлов */

type ToneOpts = {
  f: number;
  f2?: number;
  type?: OscillatorType;
  dur?: number;
  gain?: number;
  delay?: number;
  attack?: number;
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private droneGain: GainNode | null = null;
  private droneOscs: OscillatorNode[] = [];
  private tickTimer: number | null = null;
  private tickFlip = 0;
  muted = false;

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const AC: typeof AudioContext | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    try {
      this.ctx = new AC();
    } catch {
      return null;
    }
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.75;
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 8;
    this.master.connect(comp);
    comp.connect(this.ctx.destination);

    const sr = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, Math.floor(sr * 1.2), sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.noise = buf;
    return this.ctx;
  }

  unlock() {
    const c = this.ensure();
    if (c && c.state === "suspended") void c.resume();
  }

  setMuted(m: boolean) {
    this.muted = m;
    // контекст создаём только после жеста пользователя — здесь просто сохраняем флаг
    const c = this.ctx;
    if (!c || !this.master) return;
    const t = c.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setValueAtTime(this.master.gain.value, t);
    this.master.gain.linearRampToValueAtTime(m ? 0 : 0.75, t + 0.08);
  }

  private tone({ f, f2, type = "sine", dur = 0.2, gain = 0.25, delay = 0, attack = 0.006 }: ToneOpts) {
    const c = this.ensure();
    if (!c || !this.master) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f, t0);
    if (f2 !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  private burst({ dur = 0.08, gain = 0.2, delay = 0, f = 1600, q = 1.2, type = "bandpass" as BiquadFilterType }) {
    const c = this.ensure();
    if (!c || !this.master || !this.noise) return;
    const t0 = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = this.noise;
    const filt = c.createBiquadFilter();
    filt.type = type;
    filt.frequency.value = f;
    filt.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  click() {
    this.tone({ f: 720, f2: 480, type: "square", dur: 0.05, gain: 0.12 });
  }

  lever() {
    this.burst({ dur: 0.18, gain: 0.22, f: 900, q: 0.8 });
    this.tone({ f: 180, f2: 90, type: "triangle", dur: 0.22, gain: 0.22 });
    this.tone({ f: 1200, f2: 2200, type: "sawtooth", dur: 0.12, gain: 0.05, delay: 0.05 });
  }

  tick() {
    this.tickFlip = 1 - this.tickFlip;
    const f = this.tickFlip ? 2100 : 1750;
    this.burst({ dur: 0.028, gain: 0.08, f, q: 3 });
  }

  reelStop(index = 0) {
    const base = 190 - index * 22;
    this.tone({ f: base + 60, f2: base * 0.55, type: "triangle", dur: 0.24, gain: 0.3 });
    this.burst({ dur: 0.12, gain: 0.22, f: 420 + index * 60, q: 0.9 });
    this.tone({ f: 900 + index * 120, f2: 500, type: "square", dur: 0.05, gain: 0.07 });
  }

  noWin() {
    this.tone({ f: 330, f2: 300, type: "triangle", dur: 0.14, gain: 0.14 });
    this.tone({ f: 250, f2: 210, type: "triangle", dur: 0.2, gain: 0.13, delay: 0.13 });
  }

  coins(n = 8, delay = 0) {
    for (let i = 0; i < n; i++) {
      const f = 1500 + Math.random() * 1500;
      this.tone({ f, f2: f * 0.82, type: "triangle", dur: 0.11, gain: 0.12, delay: delay + i * 0.055 });
      this.burst({ dur: 0.04, gain: 0.05, f: f * 1.4, q: 4, delay: delay + i * 0.055 });
    }
  }

  win(multiplier: number) {
    if (multiplier >= 200) {
      this.jackpot();
      return;
    }
    if (multiplier >= 50) {
      const notes = [523, 659, 784, 1046, 1318, 1568];
      notes.forEach((f, i) => this.tone({ f, type: "triangle", dur: 0.3, gain: 0.2, delay: i * 0.09 }));
      this.tone({ f: 261, type: "sine", dur: 0.9, gain: 0.16, delay: 0.1 });
      this.tone({ f: 392, type: "sine", dur: 0.9, gain: 0.14, delay: 0.1 });
      this.coins(14, 0.5);
      return;
    }
    if (multiplier >= 15) {
      const notes = [523, 659, 784, 1046];
      notes.forEach((f, i) => this.tone({ f, type: "triangle", dur: 0.26, gain: 0.2, delay: i * 0.085 }));
      this.tone({ f: 1046, f2: 1568, type: "sine", dur: 0.4, gain: 0.12, delay: 0.36 });
      this.coins(6, 0.42);
      return;
    }
    const notes = multiplier >= 4 ? [659, 831, 988] : [659, 880];
    notes.forEach((f, i) => this.tone({ f, type: "triangle", dur: 0.18, gain: 0.18, delay: i * 0.08 }));
    if (multiplier >= 4) this.coins(3, 0.26);
  }

  jackpot() {
    const chord = [523, 659, 784, 1046, 1318];
    chord.forEach((f) => this.tone({ f, type: "sawtooth", dur: 1.5, gain: 0.07 }));
    const run = [523, 659, 784, 1046, 1318, 1568, 2093];
    run.forEach((f, i) => this.tone({ f, type: "triangle", dur: 0.34, gain: 0.22, delay: i * 0.11 }));
    this.tone({ f: 200, f2: 1400, type: "sawtooth", dur: 1.2, gain: 0.08 });
    this.coins(24, 0.75);
    setTimeout(() => this.coins(18, 0), 1400);
  }

  refill() {
    [392, 523, 659, 880].forEach((f, i) => this.tone({ f, type: "triangle", dur: 0.22, gain: 0.18, delay: i * 0.07 }));
    this.coins(6, 0.3);
  }

  broke() {
    [440, 349, 262, 196].forEach((f, i) =>
      this.tone({ f, f2: f * 0.9, type: "triangle", dur: 0.3, gain: 0.16, delay: i * 0.16 }),
    );
  }

  startSpin() {
    const c = this.ensure();
    if (!c || !this.master) return;
    this.stopSpin();
    const g = c.createGain();
    const filt = c.createBiquadFilter();
    filt.type = "lowpass";
    filt.frequency.value = 620;
    g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.linearRampToValueAtTime(0.09, c.currentTime + 0.12);
    g.connect(filt);
    filt.connect(this.master);

    const freqs = [72, 108, 145];
    this.droneOscs = freqs.map((f) => {
      const o = c.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = f;
      o.connect(g);
      o.start();
      return o;
    });
    this.droneGain = g;

    this.tickTimer = window.setInterval(() => this.tick(), 68);
  }

  stopSpin() {
    const c = this.ctx;
    if (c && this.droneGain) {
      const t = c.currentTime;
      this.droneGain.gain.cancelScheduledValues(t);
      this.droneGain.gain.setValueAtTime(this.droneGain.gain.value, t);
      this.droneGain.gain.linearRampToValueAtTime(0.0001, t + 0.14);
      const oscs = this.droneOscs;
      const gain = this.droneGain;
      setTimeout(() => {
        oscs.forEach((o) => {
          try {
            o.stop();
          } catch {
            /* noop */
          }
        });
        gain.disconnect();
      }, 220);
    }
    this.droneOscs = [];
    this.droneGain = null;
    if (this.tickTimer !== null) {
      window.clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
  }
}

export const sfx = new SoundEngine();
