import { memo, useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import { useI18n } from "@shared/i18n.context";
import { buildEmbedSrc } from "./youtube-api";
import { playerPrefs } from "@features/settings/player-prefs.store";
import { SmartSkipEngine, type SkipSegment } from "./youtube-player.engine";
import { useFullscreen } from "./use-fullscreen.hook";
import type { PlayerController, SkipEvent } from "./player-controller";

export interface YouTubeStageProps {
  videoId: string;
  skips: SkipSegment[];
  /** Resume position (seconds) for the very first load only; later changes are ignored. */
  startAt?: number;
  /** Fired when the current video ends (or its last segment is skipped); parent advances. */
  onRequestNext: () => void;
  onController: (ctrl: PlayerController | null) => void;
  /** Receives the in-fullscreen overlay mount point (inside the fullscreen element). */
  onOverlayHost: (el: HTMLDivElement | null) => void;
  onSkipped: (ev: SkipEvent) => void;
  onFullscreenChange: (isFullscreen: boolean) => void;
  /** A tap on the video surface (used to reveal auto-hidden controls). */
  onSurfaceTap: () => void;
}

function YouTubeStageInner(props: YouTubeStageProps) {
  const { videoId, skips } = props;
  const { t } = useI18n();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const engineRef = useRef<SmartSkipEngine | null>(null);
  const initialVideoIdRef = useRef(videoId);
  const initialStartRef = useRef(props.startAt ?? 0);
  const loadedVideoIdRef = useRef(videoId);
  const skipsRef = useRef(skips);
  const propsRef = useRef(props);
  const skipIdRef = useRef(0);
  skipsRef.current = skips;
  propsRef.current = props;

  const [blocked, setBlocked] = useState(false);
  const [errored, setErrored] = useState(false);
  // Until the first play the iframe owns taps (iOS only starts playback from a tap inside it).
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [thumbFallback, setThumbFallback] = useState(0);
  const { isFullscreen, cssFullscreen, toggle } = useFullscreen(wrapperRef);
  const toggleFsRef = useRef(toggle);
  toggleFsRef.current = toggle;

  useEffect(() => {
    propsRef.current.onFullscreenChange(isFullscreen);
  }, [isFullscreen]);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    const engine = new SmartSkipEngine(iframe, {
      getPrefs: () => playerPrefs.get(),
      onAutoSkip: ({ seg, saved, target, fx, fxSpeed, fxStyle }) =>
        propsRef.current.onSkipped({
          id: ++skipIdRef.current,
          start: seg.start,
          end: seg.end,
          reason: seg.reason,
          saved,
          target,
          fx,
          fxSpeed,
          fxStyle,
        }),
      onRequestNext: () => propsRef.current.onRequestNext(),
      onNextBlocked: setBlocked,
      onError: () => setErrored(true),
      onPlayState: (isPlaying) => {
        setPlaying(isPlaying);
        if (isPlaying) setStarted(true);
      },
    });
    engine.setSkips(skipsRef.current);
    engineRef.current = engine;
    propsRef.current.onController({
      getTime: () => engine.getTime(),
      getDuration: () => engine.getDuration(),
      getRate: () => engine.getRate(),
      isPlaying: () => engine.isPlaying(),
      play: () => engine.play(),
      pause: () => engine.pause(),
      toggle: () => (engine.isPlaying() ? engine.pause() : engine.play()),
      seekTo: (s) => engine.seekTo(s),
      setRate: (r) => engine.setRate(r),
      setSmartSkip: (on) => engine.setEnabled(on),
      unskip: (seg) => engine.unskip(seg),
      toggleFullscreen: () => void toggleFsRef.current(),
    });
    void engine.init().catch(() => setErrored(true));
    return () => {
      engine.dispose();
      engineRef.current = null;
      propsRef.current.onController(null);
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
    setErrored(false);
    setThumbFallback(0);
    engineRef.current?.loadVideo(videoId);
  }, [videoId]);

  // No transform / overflow:hidden on this element or any ancestor: CSS fullscreen needs a clean `position: fixed`.
  const wrapperClass = cssFullscreen
    ? "fixed inset-0 z-50 bg-black"
    : "video-frame relative w-full bg-black";

  return (
    <div
      ref={wrapperRef}
      className={wrapperClass}
      style={cssFullscreen ? { width: "100dvw", height: "100dvh" } : undefined}
    >
      <iframe
        ref={iframeRef}
        title={videoId}
        src={buildEmbedSrc(initialVideoIdRef.current, initialStartRef.current)}
        referrerPolicy="strict-origin-when-cross-origin"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        className="absolute inset-0 h-full w-full border-0"
      />

      {!started && !errored && (
        <div className="absolute inset-0 z-[1] bg-black">
          <img
            key={`${videoId}-${thumbFallback}`}
            src={`https://i.ytimg.com/vi/${videoId}/${thumbFallback === 0 ? "maxresdefault" : "hqdefault"}.jpg`}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover"
            onLoad={(e) => e.currentTarget.naturalWidth <= 120 && setThumbFallback(1)}
            onError={() => setThumbFallback(1)}
          />
          <button
            type="button"
            data-sfx="off"
            aria-label={t.playLabel}
            title={t.playLabel}
            className="absolute inset-0 grid h-full w-full cursor-pointer place-items-center bg-black/20"
            onClick={() => {
              // Direct call inside the click: iOS only honours playVideo() from a user gesture.
              engineRef.current?.play();
              props.onSurfaceTap();
            }}
          >
            <span className="grid size-16 place-items-center rounded-full bg-black/55 text-white ring-1 ring-white/30">
              <Play className="size-7 translate-x-0.5 fill-current" />
            </span>
          </button>
        </div>
      )}

      {started && !errored && !blocked && (
        <button
          type="button"
          data-sfx="off"
          aria-label={playing ? t.pauseLabel : t.playLabel}
          tabIndex={-1}
          className={`absolute inset-0 z-[1] grid h-full w-full cursor-pointer place-items-center ${
            playing ? "bg-transparent" : "bg-black/30 backdrop-blur-[2px]"
          }`}
          onClick={() => {
            engineRef.current?.isPlaying() ? engineRef.current.pause() : engineRef.current?.play();
            props.onSurfaceTap();
          }}
        >
          {!playing && (
            <span className="grid size-14 place-items-center rounded-full bg-black/55 text-white ring-1 ring-white/30">
              <Play className="size-6 translate-x-0.5 fill-current" />
            </span>
          )}
        </button>
      )}

      <div ref={props.onOverlayHost} className="pointer-events-none absolute inset-0 z-[2]" />

      {errored && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#161618] p-4 text-center text-sm text-white">
          <p>{t.videoEmbedBlocked}</p>
          <a
            href={`https://www.youtube.com/watch?v=${videoId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl bg-accent-solid px-4 py-2.5 text-xs font-semibold text-white"
          >
            {t.openOnYoutube}
          </a>
        </div>
      )}

      {blocked && (
        <button
          type="button"
          onClick={() => engineRef.current?.playNow()}
          className="absolute inset-0 z-10 flex cursor-pointer flex-col items-center justify-center gap-3 bg-black/70 text-lg font-semibold text-white"
        >
          <Play className="h-14 w-14" />
          <span>{t.nextVideoPrompt}</span>
        </button>
      )}
    </div>
  );
}

function skipsKey(skips: SkipSegment[]): string {
  return skips.map((s) => `${s.start}-${s.end}-${s.reason ?? ""}`).join("|");
}

/** Memoized by `videoId` (+ skip content): Note/Quiz/Ref snapshots never reload the video. Callbacks must be stable. */
export const YouTubeStage = memo(
  YouTubeStageInner,
  (a, b) => a.videoId === b.videoId && skipsKey(a.skips) === skipsKey(b.skips)
);
