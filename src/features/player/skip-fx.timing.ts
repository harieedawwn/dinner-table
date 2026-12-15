import type { FxSpeed } from "@features/settings/player-prefs.store";

export interface FxTiming {
  /** Scrim covers the video. The player seeks the moment it is fully opaque. */
  inMs: number;
  /** Icon animation + time-saved text hold the screen while YouTube buffers. */
  brandMs: number;
  /** Scrim opens to reveal the resumed lecture. */
  outMs: number;
}

/** fast ~1.1 s, standard ~1.6 s (default), slow ~2.2 s in total. */
export const FX_TIMING: Record<FxSpeed, FxTiming> = {
  fast: { inMs: 220, brandMs: 600, outMs: 280 },
  standard: { inMs: 320, brandMs: 920, outMs: 360 },
  slow: { inMs: 440, brandMs: 1280, outMs: 480 },
};

/** Reduced motion: one very light fade each way, no drawing or sliding. */
export const REDUCED_FX_TIMING: FxTiming = { inMs: 150, brandMs: 150, outMs: 150 };
