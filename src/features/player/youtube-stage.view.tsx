import { memo, useCallback, useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2, Play } from "lucide-react";
import { useI18n } from "@shared/i18n.context";
import {
  buildEmbedSrc,
  SmartSkipEngine,
  type SkipSegment,
} from "./youtube-player.engine";
import { useFullscreen } from "./use-fullscreen.hook";

const TOAST_MS = 5000;
const RATES = [0.75, 1, 1.25, 1.5, 2];

export interface YouTubeStageProps {
  videoId: string;
  skips: SkipSegment[];
  /** Fired when the current video ends (or its last segment is skipped); parent advances. */
  onRequestNext: () => void;
}

function YouTubeStageInner({ videoId, skips, onRequestNext }: YouTubeStageProps) {
  const { t } = useI18n();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const engineRef = useRef<SmartSkipEngine | null>(null);
  const initialVideoIdRef = useRef(videoId);
  const loadedVideoIdRef = useRef(videoId);
  const nextRef = useRef(onRequestNext);
  const skipsRef = useRef(skips);
  nextRef.current = onRequestNext;
  skipsRef.current = skips;

  const [toast, setToast] = useState<SkipSegment | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [errored, setErrored] = useState(false);
  const [smartSkip, setSmartSkip] = useState(true);
  const [rate, setRate] = useState(1);
  const toastTimerRef = useRef<number | null>(null);
  const { isFullscreen, cssFullscreen, supported, toggle } = useFullscreen(wrapperRef);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    const engine = new SmartSkipEngine(iframe, {
      onAutoSkip: (seg) => {
        setToast(seg);
        if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = window.setTimeout(() => setToast(null), TOAST_MS);
      },
      onRequestNext: () => nextRef.current(),
      onNextBlocked: setBlocked,
      onError: () => setErrored(true),
    });
    engine.setSkips(skipsRef.current);
    engineRef.current = engine;
    void engine.init().catch(() => setErrored(true));
    return () => {
      engine.dispose();
      engineRef.current = null;
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Skip list edits (Firestore updates) never touch the iframe.
  useEffect(() => {
    engineRef.current?.setSkips(skips);
  }, [skips]);

  // Switch video on the same iframe instance.
  useEffect(() => {
    if (loadedVideoIdRef.current === videoId) return;
    loadedVideoIdRef.current = videoId;
    setToast(null);
    setErrored(false);
    engineRef.current?.loadVideo(videoId);
  }, [videoId]);

  const handleUnskip = useCallback(() => {
    if (toast) engineRef.current?.unskip(toast);
    setToast(null);
  }, [toast]);

  const wrapperClass = cssFullscreen
    ? "fixed inset-0 z-50 h-dvh w-dvw bg-black"
    : "relative aspect-video w-full bg-black";

  return (
    <div ref={wrapperRef} className={wrapperClass} style={cssFullscreen ? { width: "100dvw", height: "100dvh" } : undefined}>
      <iframe
        ref={iframeRef}
        title={videoId}
        src={buildEmbedSrc(initialVideoIdRef.current)}
        referrerPolicy="strict-origin-when-cross-origin"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        className="absolute inset-0 h-full w-full border-0"
      />

      {errored && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#161618] p-4 text-center text-sm text-white">
          <p>{t.videoEmbedBlocked}</p>
          <a
            href={`https://www.youtube.com/watch?v=${videoId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl bg-[#D96B43] px-4 py-2 text-xs font-semibold text-white"
          >
            {t.openOnYoutube}
          </a>
        </div>
      )}

      {blocked && (
        <button
          type="button"
          onClick={() => engineRef.current?.playNow()}
          className="absolute inset-0 flex cursor-pointer flex-col items-center justify-center gap-3 bg-black/70 text-lg font-semibold text-white"
        >
          <Play className="h-14 w-14" />
          <span>{t.nextVideoPrompt}</span>
        </button>
      )}

      {toast && (
        <div className="absolute bottom-14 left-3 right-3 flex items-center justify-between gap-3 rounded-xl bg-[#1E1E22]/90 px-4 py-2.5 text-xs text-white sm:left-auto sm:max-w-sm">
          <span className="min-w-0 truncate">
            {t.unskipToast}
            {toast.reason ? ` · ${t.skipReasonPrefix} ${toast.reason}` : ""}
          </span>
          <button
            type="button"
            onClick={handleUnskip}
            className="shrink-0 cursor-pointer rounded-lg bg-[#D96B43] px-3 py-1 font-semibold"
          >
            {t.unskipAction}
          </button>
        </div>
      )}

      <div className="absolute left-2 top-2 flex items-center gap-2 text-xs">
        <button
          type="button"
          aria-pressed={smartSkip}
          onClick={() => {
            engineRef.current?.setEnabled(!smartSkip);
            setSmartSkip(!smartSkip);
          }}
          className="cursor-pointer rounded-full bg-black/60 px-3 py-1 font-medium text-white"
        >
          {smartSkip ? t.smartSkipOn : t.smartSkipOff}
        </button>
        <label className="flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-white">
          <span>{t.speedLabel}</span>
          <select
            value={rate}
            onChange={(e) => {
              const next = Number(e.target.value);
              setRate(next);
              engineRef.current?.setRate(next);
            }}
            className="bg-transparent"
          >
            {RATES.map((r) => (
              <option key={r} value={r} className="text-black">
                {r}x
              </option>
            ))}
          </select>
        </label>
      </div>

      {supported && (
        <button
          type="button"
          onClick={() => void toggle()}
          aria-label={isFullscreen ? t.fullscreenExit : t.fullscreenEnter}
          className="absolute right-2 top-2 cursor-pointer rounded-full bg-black/60 p-2 text-white"
        >
          {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>
      )}
    </div>
  );
}

function skipsKey(skips: SkipSegment[]): string {
  return skips.map((s) => `${s.start}-${s.end}-${s.reason ?? ""}`).join("|");
}

/** Memoized by `videoId` (+ skip content): Note/Quiz/Ref snapshots never reload the video. */
export const YouTubeStage = memo(
  YouTubeStageInner,
  (a, b) => a.videoId === b.videoId && skipsKey(a.skips) === skipsKey(b.skips)
);
