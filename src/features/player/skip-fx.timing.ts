import type { FxSpeed } from "@features/settings/player-prefs.store";

export interface FxTiming {
  /** Glass scrim fades over the video. The player seeks the moment it is fully opaque. */
  inMs: number;
  /** Brand micro-animation holds the screen while YouTube buffers. */
  brandMs: number;
  /** Scrim wipes away to reveal the resumed lecture. */
  outMs: number;
}

export const FX_TIMING: Record<FxSpeed, FxTiming> = {
  standard: { inMs: 180, brandMs: 380, outMs: 220 },
  fast: { inMs: 110, brandMs: 230, outMs: 140 },
};

/** Reduced motion: one very light fade each way, no drawing or sliding. */
export const REDUCED_FX_TIMING: FxTiming = { inMs: 150, brandMs: 150, outMs: 150 };
