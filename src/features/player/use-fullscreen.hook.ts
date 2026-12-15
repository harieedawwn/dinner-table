import { useCallback, useEffect, useState, type RefObject } from "react";

interface OrientationLockable {
  lock?: (o: string) => Promise<void>;
  unlock?: () => void;
}

/**
 * Hybrid fullscreen: native Fullscreen API (+ landscape lock) where available,
 * otherwise a CSS fullscreen (`position: fixed; inset: 0; 100dvw x 100dvh`) for iPhone Safari PWA.
 * The stage's ancestors must not use `transform` or `overflow: hidden`.
 */
export function useFullscreen(ref: RefObject<HTMLElement | null>) {
  const [nativeFs, setNativeFs] = useState(false);
  const [cssFullscreen, setCssFullscreen] = useState(false);

  const nativeSupported =
    typeof document !== "undefined" &&
    typeof Element !== "undefined" &&
    typeof Element.prototype.requestFullscreen === "function" &&
    document.fullscreenEnabled !== false;

  useEffect(() => {
    const sync = () => setNativeFs(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  const toggle = useCallback(async () => {
    const orientation = (screen as unknown as { orientation?: OrientationLockable }).orientation;
    if (nativeSupported) {
      if (document.fullscreenElement) {
        orientation?.unlock?.();
        await document.exitFullscreen();
        return;
      }
      try {
        await ref.current?.requestFullscreen();
        await orientation?.lock?.("landscape").catch(() => undefined);
        return;
      } catch {
        // fall through to CSS fullscreen
      }
    }
    setCssFullscreen((v) => !v);
  }, [nativeSupported, ref]);

  return { isFullscreen: nativeFs || cssFullscreen, cssFullscreen, supported: true, toggle };
}
