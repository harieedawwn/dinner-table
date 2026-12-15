import { useEffect } from "react";
import type { PlayerController } from "./player-controller";

const STEP_S = 5;

/** Desktop shortcuts: Space play/pause, ←/→ ∓5 s, F fullscreen. Ignored while typing or on a focused control. */
export function usePlayerHotkeys(ctrl: PlayerController): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target instanceof HTMLElement ? e.target : null;
      if (el) {
        if (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
        if (el.getAttribute("role") === "slider") return;
        if (e.key === " " && /^(BUTTON|A)$/.test(el.tagName)) return;
      }
      if (e.key === " ") {
        e.preventDefault();
        ctrl.toggle();
      } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        const dur = ctrl.getDuration();
        const next = ctrl.getTime() + (e.key === "ArrowRight" ? STEP_S : -STEP_S);
        ctrl.seekTo(Math.max(0, dur > 0 ? Math.min(dur, next) : next));
      } else if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        ctrl.toggleFullscreen();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ctrl]);
}
