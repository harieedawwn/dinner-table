import { useEffect, useRef, useState } from "react";
import { sfx } from "@features/settings/sfx.engine";
import type { PlayerController } from "./player-controller";

export interface HudNote {
  at: number;
  duration?: number;
  pause?: boolean;
  md: string;
  /** Pop-ups cover both Timed Notes and timed References. */
  kind?: "note" | "ref";
  /** References: the heading shown above the summary. */
  title?: string;
}

const DEFAULT_SHOW_S = 6;
const DEFAULT_REF_S = 12;

/** How long a pop-up stays up. */
export const noteShowSeconds = (n: HudNote): number => n.duration ?? (n.kind === "ref" ? DEFAULT_REF_S : DEFAULT_SHOW_S);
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
      const key = `${n.kind ?? "note"}:${n.at}:${n.md}`;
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
    const id = window.setTimeout(() => setActive(null), noteShowSeconds(active) * 1000);
    return () => window.clearTimeout(id);
  }, [active]);

  return active;
}
