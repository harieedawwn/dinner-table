import type { ComponentType } from "react";
import type { SkipEvent } from "./player-controller";
import type { FxTiming } from "./skip-fx.timing";

export const EASE_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";
export const EASE_IN_OUT = "cubic-bezier(0.65, 0, 0.35, 1)";
export const EASE_SOFT = "cubic-bezier(0.45, 0, 0.2, 1)";
/** Overshoots then settles: the "spring" of the cloche lid. */
export const SPRING = "cubic-bezier(0.34, 1.56, 0.64, 1)";

export const sleep = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

/** Helpers each style gets to drive WAAPI inside the transition root. All animations are cancelled by the host on cleanup. */
export interface FxCtx {
  tm: FxTiming;
  q: (sel: string) => Element | null;
  qa: (sel: string) => Element[];
  play: (target: string | Element | null, keyframes: Keyframe[], opts: KeyframeAnimationOptions) => Animation | null;
  done: (a: Animation | null) => Promise<void>;
}

export interface SkipMarkupProps {
  ev: SkipEvent;
  reason: string;
}

/**
 * One Smart Skip transition style.
 *  Markup  static SVG/HTML. Scrim elements carry `data-fx="scrim"` (inline opacity 0), the icon layer `data-fx="brand"`,
 *          strokes to draw `data-draw`, things reduced-motion must reveal `data-show`.
 *  enter   cover the video; resolves when fully opaque (the engine seeks right then).
 *  show    start the icon + text animation (the host waits `tm.brandMs`).
 *  leave   open the scrim; resolves when the lecture is fully revealed.
 * Only transform / opacity / stroke-dashoffset / clip-path are ever animated.
 */
export interface SkipStyle {
  Markup: ComponentType<SkipMarkupProps>;
  enter: (c: FxCtx) => Promise<void>;
  show: (c: FxCtx) => void;
  leave: (c: FxCtx) => Promise<void>;
}

export function createFxCtx(root: HTMLElement, tm: FxTiming, anims: Animation[]): FxCtx {
  const q = (sel: string) => root.querySelector(sel);
  const qa = (sel: string) => Array.from(root.querySelectorAll(sel));
  return {
    tm,
    q,
    qa,
    play(target, keyframes, opts) {
      const el = typeof target === "string" ? q(target) : target;
      if (!el) return null;
      const a = el.animate(keyframes, { fill: "both", ...opts });
      anims.push(a);
      return a;
    },
    async done(a) {
      try {
        await a?.finished;
      } catch {
        // cancelled by a newer skip or unmount
      }
    },
  };
}

/** Line-draw one `[data-draw]` stroke (pathLength=1) between two moments. */
export function draw(c: FxCtx, sel: string, delay: number, dur: number, easing = "ease-in-out"): Animation | null {
  return c.play(sel, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { delay, duration: dur, easing });
}

/** Soft rise + fade of the `−MM:SS · reason` block. */
export function revealNumbers(c: FxCtx, delay: number, dur: number): void {
  c.play(
    "[data-fx=numbers]",
    [
      { opacity: 0, transform: "translateY(8px)" },
      { opacity: 1, transform: "translateY(0)" },
    ],
    { delay, duration: dur, easing: EASE_OUT },
  );
}
