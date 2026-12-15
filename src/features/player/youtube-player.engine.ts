/**
 * Smart Skip state machine on top of the YouTube IFrame Player API.
 * The iframe element is owned by the view; this engine only attaches to it.
 */
import {
  isIOS,
  loadYouTubeApi,
  buildPlayerVars,
  YT_STATE,
  type YTPlayer,
} from "./youtube-api";
import { effectiveCut } from "./skip-buffer";
import { FX_TIMING } from "./skip-fx.timing";
import type { FxSpeed, FxStyle } from "@features/settings/player-prefs.store";

export const POLL_MS = 200;
export const KEYFRAME_BUFFER_S = 0.5;
const SEEK_JUMP_S = 1.5;
const END_GUARD_S = 1;
const IOS_AUTOPLAY_TIMEOUT_MS = 2000;
/** After a user seek, polling ignores getCurrentTime() while YouTube settles on the new position. */
const SEEK_LOCK_MS = 700;

export interface SkipSegment {
  start: number;
  end: number;
  reason?: string;
}

export interface SkipInfo {
  seg: SkipSegment;
  saved: number;
  target: number;
  fx: boolean;
  fxSpeed: FxSpeed;
  fxStyle: FxStyle;
}

export interface SkipPrefs {
  skipFx: boolean;
  fxSpeed: FxSpeed;
  fxStyle: FxStyle;
  leadInSec: number;
  leadOutSec: number;
}

export interface EngineCallbacks {
  onAutoSkip: (info: SkipInfo) => void;
  /** Read at the moment of each skip, so settings changes apply immediately. */
  getPrefs: () => SkipPrefs;
  onRequestNext: () => void;
  onNextBlocked: (blocked: boolean) => void;
  onError: (code: number) => void;
  onPlayState?: (playing: boolean) => void;
}

function segKey(seg: SkipSegment): string {
  return `${seg.start}-${seg.end}`;
}

export class SmartSkipEngine {
  private player: YTPlayer | null = null;
  private skips: SkipSegment[] = [];
  private enabled = true;
  private timer: number | null = null;
  private prevTime: number | null = null;
  private lastSkipped: SkipSegment | null = null;
  private lastSkippedAt = 0;
  private suppressed = new Set<string>();
  private savedRate = 1;
  private pendingRateRestore = false;
  private nextCheckTimer: number | null = null;
  private disposed = false;
  private seekLockUntil = 0;
  private seekTarget = 0;
  /** A skip is waiting for its transition scrim before the seek. */
  private skipTimer: number | null = null;

  constructor(
    private readonly iframe: HTMLIFrameElement,
    private readonly cb: EngineCallbacks
  ) {}

  async init(): Promise<void> {
    const YT = await loadYouTubeApi();
    if (this.disposed) return;
    this.player = new YT.Player(this.iframe, {
      playerVars: buildPlayerVars(),
      events: {
        onStateChange: (e) => this.handleState(e.data),
        onPlaybackRateChange: (e) => {
          if (!this.pendingRateRestore) this.savedRate = e.data;
        },
        onError: (e) => this.cb.onError(e.data),
      },
    });
  }

  setSkips(skips: SkipSegment[]): void {
    this.skips = [...skips].sort((a, b) => a.start - b.start);
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  getTime(): number {
    if (Date.now() < this.seekLockUntil) return this.seekTarget;
    return this.player?.getCurrentTime?.() ?? 0;
  }

  getDuration(): number {
    return this.player?.getDuration?.() ?? 0;
  }

  getRate(): number {
    return this.player?.getPlaybackRate?.() ?? this.savedRate;
  }

  isPlaying(): boolean {
    const s = this.player?.getPlayerState?.();
    return s === YT_STATE.PLAYING || s === YT_STATE.BUFFERING;
  }

  play(): void {
    this.player?.playVideo();
  }

  pause(): void {
    this.player?.pauseVideo();
  }

  /** User-driven seek (timeline / note chips). Never auto-cuts the segment the user lands in. */
  seekTo(seconds: number): void {
    if (!this.player) return;
    this.cancelPendingSkip();
    this.player.seekTo(seconds, true);
    this.seekTarget = seconds;
    this.seekLockUntil = Date.now() + SEEK_LOCK_MS;
    this.prevTime = null;
  }

  setRate(rate: number): void {
    this.savedRate = rate;
    this.player?.setPlaybackRate(rate);
  }

  /** Switches video on the SAME iframe instance, preserving the user's playback rate. */
  loadVideo(videoId: string): void {
    if (!this.player) return;
    this.savedRate = this.player.getPlaybackRate() || this.savedRate;
    this.pendingRateRestore = true;
    this.resetTracking();
    this.cb.onNextBlocked(false);
    this.player.loadVideoById(videoId);
    if (this.nextCheckTimer !== null) window.clearTimeout(this.nextCheckTimer);
    if (isIOS()) {
      this.nextCheckTimer = window.setTimeout(() => {
        if (this.player && this.player.getPlayerState() !== YT_STATE.PLAYING) {
          this.cb.onNextBlocked(true);
        }
      }, IOS_AUTOPLAY_TIMEOUT_MS);
    }
  }

  /** Called from a user tap when iOS blocked autoplay of the next video. */
  playNow(): void {
    this.player?.playVideo();
    this.cb.onNextBlocked(false);
  }

  /** Jump back to the start of a just-skipped segment and ignore it until playback leaves it. */
  unskip(seg: SkipSegment): void {
    if (!this.player) return;
    this.cancelPendingSkip();
    this.suppressed.add(segKey(seg));
    this.player.seekTo(seg.start, true);
    this.prevTime = seg.start;
    this.lastSkipped = null;
  }

  dispose(): void {
    this.disposed = true;
    this.stopPolling();
    this.cancelPendingSkip();
    if (this.nextCheckTimer !== null) window.clearTimeout(this.nextCheckTimer);
  }

  private cancelPendingSkip(): void {
    if (this.skipTimer === null) return;
    window.clearTimeout(this.skipTimer);
    this.skipTimer = null;
  }

  private resetTracking(): void {
    this.cancelPendingSkip();
    this.prevTime = null;
    this.lastSkipped = null;
    this.suppressed.clear();
  }

  private handleState(state: number): void {
    if (this.disposed || !this.player) return;
    this.cb.onPlayState?.(state === YT_STATE.PLAYING || state === YT_STATE.BUFFERING);
    if (state === YT_STATE.PLAYING) {
      if (this.nextCheckTimer !== null) {
        window.clearTimeout(this.nextCheckTimer);
        this.nextCheckTimer = null;
      }
      this.cb.onNextBlocked(false);
      if (this.pendingRateRestore) {
        this.pendingRateRestore = false;
        if (this.player.getPlaybackRate() !== this.savedRate) {
          this.player.setPlaybackRate(this.savedRate);
        }
      }
      const now = this.player.getCurrentTime();
      // Start just before 0 so a skip segment beginning at 0:00 can still be crossed.
      this.prevTime = now < 0.3 ? -0.01 : now;
      this.startPolling();
    } else {
      this.stopPolling();
      if (state === YT_STATE.ENDED) this.cb.onRequestNext();
    }
  }

  private startPolling(): void {
    if (this.timer !== null) return;
    this.timer = window.setInterval(() => this.tick(), POLL_MS);
  }

  private stopPolling(): void {
    if (this.timer === null) return;
    window.clearInterval(this.timer);
    this.timer = null;
  }

  private tick(): void {
    const player = this.player;
    if (!player || this.disposed) return;
    if (Date.now() < this.seekLockUntil || this.skipTimer !== null) return;
    const cur = player.getCurrentTime();
    const prev = this.prevTime;
    this.prevTime = cur;

    for (const key of [...this.suppressed]) {
      const seg = this.skips.find((s) => segKey(s) === key);
      if (!seg || cur < seg.start || cur > seg.end) this.suppressed.delete(key);
    }

    if (!this.enabled || prev === null) return;
    // A big jump means the user scrubbed: never auto-cut a segment they landed in.
    if (Math.abs(cur - prev) > SEEK_JUMP_S) return;

    const { leadInSec, leadOutSec } = this.cb.getPrefs();
    for (const seg of this.skips) {
      const cut = effectiveCut(seg, leadInSec, leadOutSec);
      if (!(prev < cut.from && cur >= cut.from && cur < cut.to)) continue;
      if (this.suppressed.has(segKey(seg))) continue;
      if (
        this.lastSkipped === seg &&
        Date.now() - this.lastSkippedAt < 2000 &&
        cur < seg.end + KEYFRAME_BUFFER_S
      ) {
        continue;
      }
      this.applySkip(seg, cut.to, cur, player);
      return;
    }
  }

  private applySkip(seg: SkipSegment, target: number, cur: number, player: YTPlayer): void {
    const prefs = this.cb.getPrefs();
    const duration = player.getDuration();
    const toEnd = duration > 0 && seg.end >= duration - END_GUARD_S;
    const fx = prefs.skipFx;
    this.cb.onAutoSkip({ seg, saved: Math.max(0, target - cur), target, fx, fxSpeed: prefs.fxSpeed, fxStyle: prefs.fxStyle });

    const jump = () => {
      this.skipTimer = null;
      if (this.disposed) return;
      if (toEnd) {
        this.cb.onRequestNext();
        return;
      }
      this.lastSkipped = seg;
      this.lastSkippedAt = Date.now();
      player.seekTo(target, true);
      this.prevTime = target;
    };

    if (!fx) {
      jump();
      return;
    }
    // The seek happens under the fully opaque scrim, so YouTube's buffering frame is never visible.
    this.skipTimer = window.setTimeout(jump, FX_TIMING[prefs.fxSpeed].inMs + 20);
  }
}
