import { useEffect, useState } from "react";
import type { PlayerController } from "./player-controller";

export interface PlayerClock {
  time: number;
  duration: number;
  playing: boolean;
}

const IDLE: PlayerClock = { time: 0, duration: 0, playing: false };

/** Samples the player 4x/s: enough for a smooth CSS-transitioned playhead without re-render storms. */
export function usePlayerClock(ctrl: PlayerController | null): PlayerClock {
  const [clock, setClock] = useState<PlayerClock>(IDLE);

  useEffect(() => {
    if (!ctrl) {
      setClock(IDLE);
      return;
    }
    const tick = () => {
      const time = ctrl.getTime();
      const duration = ctrl.getDuration();
      const playing = ctrl.isPlaying();
      setClock((prev) =>
        Math.abs(prev.time - time) < 0.05 && prev.duration === duration && prev.playing === playing
          ? prev
          : { time, duration, playing }
      );
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [ctrl]);

  return clock;
}
