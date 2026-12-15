import { useLayoutEffect, useRef, useState } from "react";
import { useI18n } from "@shared/i18n.context";
import { formatClock } from "@shared/format-time";
import type { PlayerController, SkipEvent } from "./player-controller";
import { FX_TIMING, REDUCED_FX_TIMING } from "./skip-fx.timing";
import "./skip-fx.css";

interface SkipTransitionProps {
  event: SkipEvent | null;
  ctrl: PlayerController;
}

const READY_CAP_MS = 1400;
const EASE_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";

const sleep = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

/** Resolves once playback is really running again past the landing point (or after the cap). */
async function untilResumed(ctrl: PlayerController, target: number, isDead: () => boolean): Promise<void> {
  const deadline = performance.now() + READY_CAP_MS;
  while (!isDead() && performance.now() < deadline) {
    if (ctrl.getTime() > target + 0.12) return;
    await sleep(50);
  }
}

/**
 * Dinner Table's signature Smart Skip transition, 100% code (SVG + WAAPI), 60 fps:
 *   in    glass scrim covers the video                       (~180 ms)
 *   brand cloche line-draws and lifts, two waves slide, "-2:23 · reason"  (~380 ms)
 *         -> the engine seeks under the opaque scrim, hiding YouTube's buffering frame
 *   out   scrim wipes away to the right once the lecture is playing  (~220 ms)
 * Reduced motion: a single 150 ms fade each way.
 */
export function SkipTransition({ event, ctrl }: SkipTransitionProps) {
  const { t } = useI18n();
  const [active, setActive] = useState<SkipEvent | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    if (event?.fx) setActive(event);
  }, [event]);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!active || !root) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tm = reduced ? REDUCED_FX_TIMING : FX_TIMING[active.fxSpeed];
    const anims: Animation[] = [];
    let dead = false;

    const q = (sel: string) => root.querySelector<SVGElement | HTMLElement>(sel);
    const play = (el: Element | null, keyframes: Keyframe[], opts: KeyframeAnimationOptions) => {
      if (!el) return null;
      const a = el.animate(keyframes, { fill: "both", ...opts });
      anims.push(a);
      return a;
    };
    const done = async (a: Animation | null) => {
      try {
        await a?.finished;
      } catch {
        // cancelled by a newer skip or unmount
      }
    };

    void (async () => {
      const scrim = q("[data-fx=scrim]");
      const brand = q("[data-fx=brand]");

      // 1. IN: glass scrim over the video.
      await done(play(scrim, [{ opacity: 0 }, { opacity: 1 }], { duration: tm.inMs, easing: "ease-out" }));
      if (dead) return;

      // 2. BRAND: draw the cloche, lift the lid, slide the waves, reveal the numbers.
      play(brand, [{ opacity: 0 }, { opacity: 1 }], { duration: reduced ? tm.inMs : 110, easing: "ease-out" });
      const draw = (sel: string, delay: number, dur: number) =>
        play(q(sel), [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
          duration: reduced ? 1 : dur,
          delay: reduced ? 0 : delay,
          easing: "ease-in-out",
        });
      if (reduced) {
        ["plate", "dome", "knob", "shine"].forEach((name) => draw(`[data-draw="${name}"]`, 0, 1));
        play(q("[data-fx=numbers]"), [{ opacity: 0 }, { opacity: 1 }], { duration: 1 });
      } else {
        const b = tm.brandMs;
        draw('[data-draw="plate"]', 0, b * 0.35);
        draw('[data-draw="dome"]', b * 0.1, b * 0.55);
        draw('[data-draw="knob"]', b * 0.5, b * 0.25);
        draw('[data-draw="shine"]', b * 0.55, b * 0.25);
        play(q("[data-fx=lid]"), [{ transform: "translateY(0)" }, { transform: "translateY(-6px) rotate(-3deg)" }], {
          duration: b * 0.38,
          delay: b * 0.62,
          easing: "cubic-bezier(0.34, 1.56, 0.64, 1)",
        });
        play(q("[data-fx=wave-a]"), [
          { transform: "translateX(-10px)", opacity: 0 },
          { opacity: 1, offset: 0.3 },
          { transform: "translateX(12px)", opacity: 0.9 },
        ], { duration: b, easing: "ease-in-out" });
        play(q("[data-fx=wave-b]"), [
          { transform: "translateX(12px)", opacity: 0 },
          { opacity: 1, offset: 0.3 },
          { transform: "translateX(-10px)", opacity: 0.9 },
        ], { duration: b, easing: "ease-in-out" });
        play(q("[data-fx=numbers]"), [
          { opacity: 0, transform: "translateY(6px)" },
          { opacity: 1, transform: "translateY(0)" },
        ], { duration: b * 0.55, delay: b * 0.2, easing: EASE_OUT });
      }
      await sleep(tm.brandMs);
      await untilResumed(ctrl, active.target, () => dead);
      if (dead) return;

      // 3. OUT: the scrim wipes away; the lecture is already running underneath.
      play(brand, [{ opacity: 1 }, { opacity: 0 }], { duration: tm.outMs * 0.6, easing: "ease-in" });
      await done(
        reduced
          ? play(scrim, [{ opacity: 1 }, { opacity: 0 }], { duration: tm.outMs, easing: "ease-out" })
          : play(scrim, [{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], { duration: tm.outMs, easing: "cubic-bezier(0.65, 0, 0.35, 1)" })
      );
      if (!dead) setActive(null);
    })();

    return () => {
      dead = true;
      anims.forEach((a) => a.cancel());
    };
  }, [active, ctrl]);

  if (!active) return null;
  const reason = active.reason?.trim() || t.skipFxDefaultReason;

  return (
    <div ref={rootRef} aria-hidden="true" className="pointer-events-none absolute inset-0">
      <div data-fx="scrim" className="skip-scrim absolute inset-0" style={{ opacity: 0 }} />
      <div data-fx="brand" className="skip-brand absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center" style={{ opacity: 0 }}>
        <svg viewBox="0 0 96 76" className="h-auto overflow-visible" style={{ width: "clamp(64px, 14vmin, 104px)" }}>
          <path data-fx="wave-a" className="skip-wave" d="M12 62 q6 -5 12 0 t12 0 t12 0 t12 0 t12 0" />
          <path data-fx="wave-b" className="skip-wave" d="M26 69 q5 -4 10 0 t10 0 t10 0 t10 0 t10 0" />
          <path data-draw="plate" className="skip-stroke" pathLength={1} d="M10 52 H86" />
          <g data-fx="lid" className="skip-lid">
            <path data-draw="dome" className="skip-stroke" pathLength={1} d="M18 52 C18 31 32 21 48 21 C64 21 78 31 78 52" />
            <path data-draw="knob" className="skip-stroke" pathLength={1} d="M48 21 V15 M48 8.5 a3.2 3.2 0 1 0 0.01 0" />
            <path data-draw="shine" className="skip-stroke" pathLength={1} style={{ strokeWidth: 2, opacity: 0.55 }} d="M28 41 C29 34 34 30 40 28" />
          </g>
        </svg>
        <div data-fx="numbers" style={{ opacity: 0 }} className="flex flex-col items-center gap-0.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/65">{t.skipFxSaved}</span>
          <span className="text-[clamp(1.75rem,7vmin,2.75rem)] font-semibold leading-none tabular-nums text-accent-ink">
            {"−"}
            {formatClock(Math.round(active.saved))}
          </span>
          <span className="mt-1 max-w-[80%] truncate text-sm font-medium text-ink/85">{reason}</span>
        </div>
      </div>
    </div>
  );
}
