import { useLayoutEffect, useRef, useState } from "react";
import { useI18n } from "@shared/i18n.context";
import { playerPrefs, type FxStyle } from "@features/settings/player-prefs.store";
import { skipPreview } from "@features/settings/skip-preview.store";
import type { PlayerController, SkipEvent } from "./player-controller";
import { createFxCtx, sleep, type SkipStyle } from "./skip-fx.kit";
import { FX_TIMING, REDUCED_FX_TIMING } from "./skip-fx.timing";
import { clocheStyle } from "./skip-fx-cloche.view";
import { snipStyle } from "./skip-fx-snip.view";
import { glideStyle } from "./skip-fx-glide.view";
import "./skip-fx.css";

interface SkipTransitionProps {
  event: SkipEvent | null;
  ctrl: PlayerController;
}

const STYLES: Record<FxStyle, SkipStyle> = { cloche: clocheStyle, snip: snipStyle, glide: glideStyle };
const READY_CAP_MS = 1400;
/** Sample used by the Settings preview. */
const PREVIEW_SAVED_S = 135;

/** Resolves once playback is really running again past the landing point (or after the cap). */
async function untilResumed(ctrl: PlayerController, target: number, isDead: () => boolean): Promise<void> {
  const deadline = performance.now() + READY_CAP_MS;
  while (!isDead() && performance.now() < deadline) {
    if (ctrl.getTime() > target + 0.12) return;
    await sleep(50);
  }
}

/**
 * Smart Skip transition host. 100% code (SVG + WAAPI), only transform / opacity / stroke-dashoffset / clip-path:
 *   enter  cover the video (`inMs`)          -> the engine seeks the moment the cover is opaque
 *   show   icon animation + "-MM:SS · reason" (`brandMs`)
 *   leave  open the cover (`outMs`) once the lecture is playing
 * The look comes from the chosen style (cloche / snip / glide); timing from the speed (fast ~1.1 s, standard ~1.6 s, slow ~2.2 s).
 * Reduced motion: a single 150 ms fade each way. A Settings preview runs the same animation without any seek.
 */
export function SkipTransition({ event, ctrl }: SkipTransitionProps) {
  const { t } = useI18n();
  const [active, setActive] = useState<SkipEvent | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const previewReason = t.skipFxPreviewReason;

  useLayoutEffect(() => {
    if (event?.fx) setActive(event);
  }, [event]);

  useLayoutEffect(
    () =>
      skipPreview.listen(() => {
        const p = playerPrefs.get();
        setActive({
          id: -Date.now(),
          start: 0,
          end: PREVIEW_SAVED_S,
          reason: previewReason,
          saved: PREVIEW_SAVED_S,
          target: PREVIEW_SAVED_S,
          fx: true,
          fxSpeed: p.fxSpeed,
          fxStyle: p.fxStyle,
          preview: true,
        });
      }),
    [previewReason],
  );

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!active || !root) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tm = reduced ? REDUCED_FX_TIMING : FX_TIMING[active.fxSpeed];
    const style = STYLES[active.fxStyle];
    const anims: Animation[] = [];
    const c = createFxCtx(root, tm, anims);
    let dead = false;

    void (async () => {
      // 1. ENTER: cover the video.
      if (reduced) {
        await Promise.all(c.qa("[data-fx=scrim]").map((el) => c.done(c.play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: tm.inMs, easing: "ease-out" }))));
      } else {
        await style.enter(c);
      }
      if (dead) return;

      // 2. SHOW: icon + text while YouTube buffers underneath.
      c.play("[data-fx=brand]", [{ opacity: 0 }, { opacity: 1 }], { duration: reduced ? tm.inMs : 110, easing: "ease-out" });
      if (reduced) {
        c.qa("[data-draw]").forEach((el) => c.play(el, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 1 }));
        c.qa("[data-show]").forEach((el) => c.play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 1 }));
      } else {
        style.show(c);
      }
      await sleep(tm.brandMs);
      if (!active.preview) await untilResumed(ctrl, active.target, () => dead);
      if (dead) return;

      // 3. LEAVE: open the cover; the lecture is already running underneath.
      c.play("[data-fx=brand]", [{ opacity: 1 }, { opacity: 0 }], { duration: tm.outMs * 0.6, easing: "ease-in" });
      if (reduced) {
        c.play("[data-fx=layer]", [{ opacity: 1 }, { opacity: 0 }], { duration: tm.outMs, easing: "ease-out" });
        await Promise.all(c.qa("[data-fx=scrim]").map((el) => c.done(c.play(el, [{ opacity: 1 }, { opacity: 0 }], { duration: tm.outMs, easing: "ease-out" }))));
      } else {
        await style.leave(c);
      }
      if (!dead) setActive(null);
    })();

    return () => {
      dead = true;
      anims.forEach((a) => a.cancel());
    };
  }, [active, ctrl]);

  if (!active) return null;
  const reason = active.reason?.trim() || t.skipFxDefaultReason;
  const { Markup } = STYLES[active.fxStyle];

  return (
    <div ref={rootRef} aria-hidden="true" className="pointer-events-none absolute inset-0" data-style={active.fxStyle}>
      <Markup key={`${active.fxStyle}:${active.id}`} ev={active} reason={reason} />
    </div>
  );
}
