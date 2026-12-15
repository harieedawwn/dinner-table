import { useEffect, useRef, useState } from "react";
import { sfx } from "@features/settings/sfx.engine";
import type { PlayerController } from "./player-controller";

export interface HudNote {
  at: number;
  duration?: number;
  pause?: boolean;
  md: string;
}

const DEFAULT_SHOW_S = 6;
const CROSS_WINDOW_S = 1.2;

/**
 * Fires a Timed Note when playback crosses (or a seek lands on) its timestamp, hides it after `duration`
 * seconds. Rewinding re-arms it. Returns the note to show, or null.
 */
export function useTimedNote(
  time: number,
  notes: HudNote[],
  videoId: string,
  ctrl: PlayerController | null
): HudNote | null {
  const [active, setActive] = useState<HudNote | null>(null);
  const fired = useRef(new Set<string>());

  useEffect(() => {
    fired.current.clear();
    setActive(null);
  }, [videoId]);

  useEffect(() => {
    for (const n of notes) {
      const key = `${n.at}:${n.md}`;
      if (time < n.at - 0.6) fired.current.delete(key);
      else if (time >= n.at && time < n.at + CROSS_WINDOW_S && !fired.current.has(key)) {
        fired.current.add(key);
        setActive(n);
        sfx.play("note");
        if (n.pause) ctrl?.pause();
      }
    }
  }, [time, notes, ctrl]);

  useEffect(() => {
    if (!active) return;
    const id = window.setTimeout(() => setActive(null), (active.duration ?? DEFAULT_SHOW_S) * 1000);
    return () => window.clearTimeout(id);
  }, [active]);

  return active;
}
