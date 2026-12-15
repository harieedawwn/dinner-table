/**
 * Framework-agnostic YouTube IFrame Player API wrapper with the Smart Skip state machine.
 * The iframe element is owned by the view; this engine only attaches to it.
 */

export interface YTPlayer {
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  getPlaybackRate(): number;
  setPlaybackRate(rate: number): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  loadVideoById(videoId: string): void;
  playVideo(): void;
}

interface YTEvent {
  data: number;
  target: YTPlayer;
}

interface YTNamespace {
  Player: new (
    el: HTMLIFrameElement,
    opts: {
      playerVars: Record<string, string | number>;
      events: {
        onReady?: () => void;
        onStateChange?: (e: YTEvent) => void;
        onPlaybackRateChange?: (e: { data: number }) => void;
        onError?: (e: { data: number }) => void;
      };
    }
  ) => YTPlayer;
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export const YT_STATE = { ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3 } as const;

export const POLL_MS = 200;
export const KEYFRAME_BUFFER_S = 0.5;
const SEEK_JUMP_S = 1.5;
const END_GUARD_S = 1;
const IOS_AUTOPLAY_TIMEOUT_MS = 2000;

export interface SkipSegment {
  start: number;
  end: number;
  reason?: string;
}

export interface EngineCallbacks {
  onAutoSkip: (seg: SkipSegment) => void;
  onRequestNext: () => void;
  onNextBlocked: (blocked: boolean) => void;
  onError: (code: number) => void;
}

export function buildPlayerVars(): Record<string, string | number> {
  return {
    playsinline: 1,
    fs: 0,
    rel: 0,
    modestbranding: 1,
    enablejsapi: 1,
    origin: window.location.origin,
  };
}

export function buildEmbedSrc(videoId: string): string {
  const params = new URLSearchParams(
    Object.entries(buildPlayerVars()).map(([k, v]) => [k, String(v)])
  );
  return `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?${params.toString()}`;
}

let apiPromise: Promise<YTNamespace> | null = null;

export function loadYouTubeApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!apiPromise) {
    apiPromise = new Promise((resolve, reject) => {
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        previous?.();
        if (window.YT) resolve(window.YT);
      };
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => {
        apiPromise = null;
        reject(new Error("YouTube IFrame API failed to load"));
      };
      document.head.appendChild(script);
    });
  }
  return apiPromise;
}

export function isIOS(): boolean {
  const ua = navigator.userAgent;
  return (
    /iP(hone|ad|od)/.test(ua) ||
    (ua.includes("Mac") && navigator.maxTouchPoints > 1)
  );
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
    this.suppressed.add(segKey(seg));
    this.player.seekTo(seg.start, true);
    this.prevTime = seg.start;
    this.lastSkipped = null;
  }

  dispose(): void {
    this.disposed = true;
    this.stopPolling();
    if (this.nextCheckTimer !== null) window.clearTimeout(this.nextCheckTimer);
  }

  private resetTracking(): void {
    this.prevTime = null;
    this.lastSkipped = null;
    this.suppressed.clear();
  }

  private handleState(state: number): void {
    if (this.disposed || !this.player) return;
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

    for (const seg of this.skips) {
      if (!(prev < seg.start && cur >= seg.start && cur < seg.end)) continue;
      if (this.suppressed.has(segKey(seg))) continue;
      if (
        this.lastSkipped === seg &&
        Date.now() - this.lastSkippedAt < 2000 &&
        cur < seg.end + KEYFRAME_BUFFER_S
      ) {
        continue;
      }
      this.applySkip(seg, player);
      return;
    }
  }

  private applySkip(seg: SkipSegment, player: YTPlayer): void {
    const duration = player.getDuration();
    this.cb.onAutoSkip(seg);
    if (duration > 0 && seg.end >= duration - END_GUARD_S) {
      this.cb.onRequestNext();
      return;
    }
    this.lastSkipped = seg;
    this.lastSkippedAt = Date.now();
    player.seekTo(seg.end, true);
    this.prevTime = seg.end;
  }
}
