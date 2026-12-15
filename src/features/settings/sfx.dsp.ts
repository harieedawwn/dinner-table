/** Tiny offline DSP kit for the micro-SFX: seeded noise, SVF filters, decaying tones, loudness match. */

// ───────────────────────── tiny DSP kit ─────────────────────────

export type Rng = () => number;
const mulberry = (seed: number): Rng => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export class Track {
  readonly n: number;
  readonly L: Float32Array;
  readonly R: Float32Array;
  readonly rand: Rng;

  constructor(readonly sr: number, seconds: number, seed: number) {
    this.n = Math.ceil(seconds * sr);
    this.L = new Float32Array(this.n);
    this.R = new Float32Array(this.n);
    this.rand = mulberry(seed);
  }

  private noise(len: number): Float32Array {
    const x = new Float32Array(len);
    for (let i = 0; i < len; i++) x[i] = this.rand() * 2 - 1;
    return x;
  }

  /** State-variable filter. `f` is Hz or a function of time. */
  private filt(x: Float32Array, type: "lp" | "bp" | "hp", f: number | ((t: number) => number), q: number) {
    const y = new Float32Array(x.length);
    const k = 1 / q;
    let a = 0, b = 0, a1 = 0, a2 = 0, a3 = 0;
    for (let i = 0; i < x.length; i++) {
      if (i === 0 || (typeof f === "function" && i % 16 === 0)) {
        const hz = Math.min(this.sr * 0.45, Math.max(20, typeof f === "function" ? f(i / this.sr) : f));
        const w = Math.tan((Math.PI * hz) / this.sr);
        a1 = 1 / (1 + w * (w + k));
        a2 = w * a1;
        a3 = w * a2;
      }
      const v3 = x[i] - b;
      const v1 = a1 * a + a2 * v3;
      const v2 = b + a2 * a + a3 * v3;
      a = 2 * v1 - a;
      b = 2 * v2 - b;
      y[i] = type === "lp" ? v2 : type === "bp" ? k * v1 : x[i] - k * v1 - v2;
    }
    return y;
  }

  private put(x: Float32Array, t: number, gain: number, pan: number | ((p: number) => number), env: (s: number) => number) {
    const at = Math.round(t * this.sr);
    for (let i = 0; i < x.length && at + i < this.n; i++) {
      const p = typeof pan === "function" ? pan(i / x.length) : pan;
      const th = ((Math.max(-1, Math.min(1, p)) + 1) * Math.PI) / 4;
      const v = x[i] * gain * env(i / this.sr) * Math.SQRT2;
      this.L[at + i] += v * Math.cos(th);
      this.R[at + i] += v * Math.sin(th);
    }
  }

  /** Filtered noise burst: the "contact" and "texture" layers. */
  burst(t: number, tau: number, gain: number, type: "lp" | "bp" | "hp", f: number | ((t: number) => number), q = 0.8, att = 0.0004, pan: number | ((p: number) => number) = 0) {
    const x = this.filt(this.noise(Math.ceil((att + tau * 7) * this.sr)), type, f, q);
    this.put(x, t, gain, pan, (s) => (s < att ? s / att : Math.exp(-(s - att) / tau)));
  }

  /** Decaying sine with an optional pitch glide: the "body" layer, or one partial of a ringing object. */
  tone(t: number, f0: number, f1: number, glideTau: number, tau: number, gain: number, att = 0.0015, pan = 0) {
    const len = Math.ceil((att + tau * 7) * this.sr);
    const x = new Float32Array(len);
    let ph = 0;
    for (let i = 0; i < len; i++) {
      const s = i / this.sr;
      ph += (2 * Math.PI * (f1 + (f0 - f1) * Math.exp(-s / glideTau))) / this.sr;
      x[i] = Math.sin(ph);
    }
    this.put(x, t, gain, pan, (s) => (s < att ? s / att : Math.exp(-(s - att) / tau)));
  }

  /** Raised-cosine shaped noise (whoosh body): soft attack and release, no clicks. */
  swell(t: number, dur: number, gain: number, f: (t: number) => number, q: number, pan: (p: number) => number) {
    const x = this.filt(this.noise(Math.ceil(dur * this.sr)), "bp", f, q);
    this.put(x, t, gain, pan, (s) => {
      const u = Math.min(1, s / dur);
      return Math.pow(Math.sin(Math.PI * Math.pow(u, 0.75)), 2);
    });
  }

  /** DC-block, loudness-match (loudest 100 ms RMS), soft-limit, trim, fade tail. */
  finish(targetRms: number, ctx: BaseAudioContext): AudioBuffer {
    const L = this.filt(this.L, "hp", 28, 0.707);
    const R = this.filt(this.R, "hp", 28, 0.707);
    const w = Math.round(this.sr * 0.1);
    let sum = 0, best = 1e-12, peak = 1e-9, end = 0;
    for (let i = 0; i < this.n; i++) {
      const e = L[i] * L[i] + R[i] * R[i];
      sum += e;
      if (i >= w) sum -= L[i - w] * L[i - w] + R[i - w] * R[i - w];
      best = Math.max(best, sum / (2 * w));
      const m = Math.max(Math.abs(L[i]), Math.abs(R[i]));
      peak = Math.max(peak, m);
    }
    for (let i = 0; i < this.n; i++) {
      if (Math.max(Math.abs(L[i]), Math.abs(R[i])) > peak * 0.01) end = i;
    }
    const len = Math.min(this.n, end + Math.round(this.sr * 0.012));
    const gain = Math.min(targetRms / Math.sqrt(best), 0.95 / peak);
    const fade = Math.round(this.sr * 0.01);
    const buf = ctx.createBuffer(2, len, this.sr);
    const outL = buf.getChannelData(0);
    const outR = buf.getChannelData(1);
    const soft = (v: number) => (Math.abs(v) <= 0.7 ? v : Math.sign(v) * (0.7 + 0.25 * Math.tanh((Math.abs(v) - 0.7) / 0.25)));
    for (let i = 0; i < len; i++) {
      const tail = Math.min(1, (len - 1 - i) / fade);
      outL[i] = soft(L[i] * gain) * tail;
      outR[i] = soft(R[i] * gain) * tail;
    }
    return buf;
  }
}

