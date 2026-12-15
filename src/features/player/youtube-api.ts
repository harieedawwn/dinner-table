/**
 * YouTube IFrame Player API loader + shared types (framework-agnostic).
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
  pauseVideo(): void;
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

export function buildPlayerVars(): Record<string, string | number> {
  return {
    playsinline: 1,
    fs: 0,
    controls: 0,
    disablekb: 1,
    iv_load_policy: 3,
    rel: 0,
    modestbranding: 1,
    enablejsapi: 1,
    origin: window.location.origin,
  };
}

/** `startAt` (seconds) resumes a lesson where the learner stopped; only used for the first load. */
export function buildEmbedSrc(videoId: string, startAt = 0): string {
  const params = new URLSearchParams(
    Object.entries(buildPlayerVars()).map(([k, v]) => [k, String(v)])
  );
  if (startAt >= 1) params.set("start", String(Math.floor(startAt)));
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
