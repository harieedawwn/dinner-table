import { useEffect, useRef } from "react";
import { saveProgress } from "@shared/progress.store";
import type { PlayerController } from "@features/player/player-controller";

const SAVE_EVERY_MS = 4000;
/** Within this many seconds of the end the video counts as finished: next time starts it from the top. */
const FINISHED_TAIL_S = 8;

/**
 * Remembers where the learner stopped (video index + second) for this lesson:
 * every few seconds while playing, when the tab is hidden/closed, and when the video changes.
 */
export function useResumeProgress(tableId: string, videoIndex: number, ctrl: PlayerController | null, enabled: boolean): void {
  const indexRef = useRef(videoIndex);
  indexRef.current = videoIndex;

  // Switching video: the new one starts from 0. (The first render keeps the saved position untouched.)
  const prevIndex = useRef(videoIndex);
  useEffect(() => {
    if (prevIndex.current === videoIndex) return;
    prevIndex.current = videoIndex;
    if (enabled) saveProgress(tableId, videoIndex, 0);
  }, [tableId, videoIndex, enabled]);

  useEffect(() => {
    if (!ctrl || !enabled) return;
    const save = () => {
      const time = ctrl.getTime();
      const duration = ctrl.getDuration();
      const finished = duration > 0 && time >= duration - FINISHED_TAIL_S;
      saveProgress(tableId, indexRef.current, finished ? 0 : time);
    };
    const tick = () => {
      if (ctrl.isPlaying()) save();
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") save();
    };
    const id = window.setInterval(tick, SAVE_EVERY_MS);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", save);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", save);
    };
  }, [ctrl, tableId, enabled]);
}
