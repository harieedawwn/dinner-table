/** The six sounds, each built from the physical events it stands for. See sfx.engine.ts for the brief. */
import { Track } from "./sfx.dsp";

export type SfxName = "tap" | "skip" | "note" | "correct" | "wrong" | "ready";

// ───────────────────────── the six sounds ─────────────────────────

/** Glass / ceramic touch: fundamental + fast-dying inharmonic partials, tiny hard contact. */
function glass(s: Track, t: number, f: number, gain: number, tau: number) {
  s.tone(t, f, f, 1, tau, gain, 0.002);
  s.tone(t, f * 2.76, f * 2.76, 1, tau * 0.3, gain * 0.16, 0.001);
  s.tone(t, f * 5.4, f * 5.4, 1, tau * 0.12, gain * 0.05, 0.001);
  s.burst(t, 0.0012, gain * 0.22, "hp", 4200, 0.7, 0.0003);
}

export type Recipe = (ctx: BaseAudioContext, seed: number, detune: number) => AudioBuffer;

export const RECIPES: Record<SfxName, Recipe> = {
  tap: (ctx, seed, d) => {
    const s = new Track(ctx.sampleRate, 0.14, seed);
    s.burst(0, 0.0026, 1.15, "bp", 3300 * d, 1.1, 0.0003);        // contact: dry "tách"
    s.burst(0, 0.0014, 0.4, "hp", 2200, 0.7, 0.0002);
    s.tone(0, 205 * d, 128 * d, 0.016, 0.02, 0.95, 0.0012);        // body: low solid "cộc"
    s.tone(0, 430 * d, 430 * d, 1, 0.007, 0.16, 0.001);            // ceramic shell, dies in ms
    return s.finish(0.3, ctx);
  },
  skip: (ctx, seed, d) => {
    const s = new Track(ctx.sampleRate, 0.2, seed);
    const sweep = (t: number) => (t < 0.055 ? 320 + (1350 - 320) * Math.sin((Math.PI / 2) * (t / 0.055)) : 1350 - 800 * Math.min(1, (t - 0.055) / 0.075)) * d;
    s.swell(0, 0.13, 1, sweep, 1.7, (p) => -0.55 + 1.1 * p);        // cloth through air, L to R: a moving band, not a hiss
    s.swell(0.004, 0.12, 0.35, (t) => (220 + 380 * Math.min(1, t / 0.08)) * d, 1.2, (p) => -0.4 + 0.8 * p);
    return s.finish(0.28, ctx);
  },
  note: (ctx, seed, d) => {
    const s = new Track(ctx.sampleRate, 0.2, seed);
    s.tone(0, 330 * d, 560 * d, 0.02, 0.024, 0.9, 0.002);          // drop: pitch rises as the bubble closes
    s.tone(0, 660 * d, 1120 * d, 0.02, 0.014, 0.12, 0.001);
    s.burst(0, 0.003, 0.2, "bp", 2400, 0.9, 0.0005);
    return s.finish(0.34, ctx);
  },
  correct: (ctx, seed, d) => {
    const s = new Track(ctx.sampleRate, 0.5, seed);
    glass(s, 0, 784 * d, 0.8, 0.045);
    glass(s, 0.062, 1175 * d, 0.7, 0.06);
    s.tone(0, 196, 190, 0.02, 0.04, 0.35, 0.002);                  // a little wood under the first touch
    return s.finish(0.36, ctx);
  },
  wrong: (ctx, seed, d) => {
    const s = new Track(ctx.sampleRate, 0.4, seed);
    s.tone(0, 176 * d, 108 * d, 0.02, 0.038, 1, 0.0015);
    s.burst(0, 0.004, 0.3, "lp", 1500, 0.8, 0.0004);
    s.tone(0.08, 140 * d, 84 * d, 0.025, 0.05, 0.85, 0.0015);
    s.burst(0.08, 0.005, 0.22, "lp", 1100, 0.8, 0.0004);
    return s.finish(0.32, ctx);
  },
  ready: (ctx, seed, d) => {
    const s = new Track(ctx.sampleRate, 0.6, seed);
    glass(s, 0, 1047 * d, 0.7, 0.075);
    s.tone(0, 330, 310, 0.02, 0.03, 0.22, 0.002);                  // plate underside
    return s.finish(0.3, ctx);
  },
};

/** Small natural variation: rotate takes, each a few percent off. */
export const VARIANTS = [1, 0.965, 1.04];

