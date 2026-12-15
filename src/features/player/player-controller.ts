import type { FxSpeed, FxStyle } from "@features/settings/player-prefs.store";

/** What the view layer may do to the player. Built by the stage, consumed by the HUD and the side panel. */
export interface PlayerController {
  getTime(): number;
  getDuration(): number;
  getRate(): number;
  isPlaying(): boolean;
  play(): void;
  pause(): void;
  toggle(): void;
  seekTo(seconds: number): void;
  setRate(rate: number): void;
  setSmartSkip(enabled: boolean): void;
  unskip(seg: { start: number; end: number }): void;
  toggleFullscreen(): void;
}

export interface SkipEvent {
  id: number;
  start: number;
  end: number;
  reason?: string;
  /** Seconds of lecture actually skipped (after buffers). */
  saved: number;
  /** Where playback resumes. */
  target: number;
  /** Brand transition covers this jump (the seek happens under the scrim). */
  fx: boolean;
  fxSpeed: FxSpeed;
  fxStyle: FxStyle;
  /** Settings "preview": animation only, no seek, no toast. */
  preview?: boolean;
}
