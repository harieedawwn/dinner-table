import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { sfx } from "@features/settings/sfx.engine";
import type { SkipSegment } from "./youtube-player.engine";
import type { PlayerController, SkipEvent } from "./player-controller";
import { ControlBar, RATES } from "./control-bar.view";
import { NotePill } from "./note-pill.view";
import { SkipTransition } from "./skip-transition.view";
import { FX_TIMING } from "./skip-fx.timing";
import { UnskipToast } from "./unskip-toast.view";
import { usePlayerClock } from "./use-player-clock.hook";
import { usePlayerHotkeys } from "./use-player-hotkeys.hook";
import { useTimedNote, type HudNote } from "./use-timed-note.hook";

const TOAST_MS = 5000;
const IDLE_HIDE_MS = 3200;
const TOP_CLEARANCE = "max(12px, env(safe-area-inset-top))";

export interface PlayerHudProps {
  ctrl: PlayerController;
  /** Mount point inside the fullscreen element (pill, toast, floating bar). */
  overlayHost: HTMLElement;
  /** Mount point under the video for the docked bar (desktop); null on phones. */
  dockHost: HTMLElement | null;
  videoId: string;
  skips: SkipSegment[];
  /** Timed Notes: timeline markers. */
  notes: HudNote[];
  /** Everything that pops up over the video: Timed Notes + timed References. */
  popups: HudNote[];
  quizAts: number[];
  skipEvent: SkipEvent | null;
  isFullscreen: boolean;
  panelOpen: boolean;
  /** Show the Timed Note pill over the video (fullscreen, or panel hidden). */
  showPill: boolean;
  /** Bumps whenever the video surface is tapped. */
  activity: number;
  onTogglePanel: () => void;
  /** Show the side panel in Focus mode (called from the pop-up card). */
  onOpenPanel: () => void;
  onActiveNote: (at: number | null) => void;
}

export function PlayerHud(p: PlayerHudProps) {
  const { ctrl } = p;
  const clock = usePlayerClock(ctrl);
  const [smartSkip, setSmartSkip] = useState(true);
  const [rate, setRate] = useState(1);
  const [toast, setToast] = useState<SkipEvent | null>(null);
  const [awake, setAwake] = useState(true);

  usePlayerHotkeys(ctrl);

  const docked = p.dockHost !== null && !p.isFullscreen;
  const note = useTimedNote(clock.time, p.popups, p.videoId, ctrl);
  const { onActiveNote, onOpenPanel, isFullscreen } = p;
  useEffect(() => onActiveNote(note && note.kind !== "ref" ? note.at : null), [note, onActiveNote]);

  const openPanel = useCallback(() => {
    if (isFullscreen) ctrl.toggleFullscreen();
    onOpenPanel();
  }, [isFullscreen, ctrl, onOpenPanel]);

  // Smart Skip fired: whoosh now, the 5 s "undo" toast once the brand transition has cleared.
  useEffect(() => {
    const ev = p.skipEvent;
    if (!ev) return;
    sfx.play("skip");
    const tm = FX_TIMING[ev.fxSpeed];
    const wait = ev.fx ? tm.inMs + tm.brandMs + tm.outMs : 0;
    const show = window.setTimeout(() => setToast(ev), wait);
    const hide = window.setTimeout(() => setToast(null), wait + TOAST_MS);
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
  }, [p.skipEvent]);

  // Floating bar auto-hides while playing, wakes on tap / pause.
  useEffect(() => {
    setAwake(true);
    if (!clock.playing) return;
    const id = window.setTimeout(() => setAwake(false), IDLE_HIDE_MS);
    return () => window.clearTimeout(id);
  }, [clock.playing, p.activity]);
  const barVisible = docked || !clock.playing || awake;

  const cycleRate = useCallback(() => {
    const next = RATES[(RATES.indexOf(rate) + 1) % RATES.length] ?? 1;
    setRate(next);
    ctrl.setRate(next);
  }, [rate, ctrl]);

  const toggleSmartSkip = useCallback(() => {
    setSmartSkip((v) => {
      ctrl.setSmartSkip(!v);
      return !v;
    });
  }, [ctrl]);

  const bar = (
    <ControlBar
      variant={docked ? "dock" : "glass"}
      time={clock.time}
      duration={clock.duration}
      playing={clock.playing}
      rate={rate}
      smartSkip={smartSkip}
      panelOpen={p.panelOpen}
      isFullscreen={p.isFullscreen}
      skips={p.skips}
      noteAts={p.notes.map((n) => n.at)}
      noteTexts={p.notes.map((n) => n.md)}
      quizAts={p.quizAts}
      onSeek={(s) => ctrl.seekTo(s)}
      onTogglePlay={() => ctrl.toggle()}
      onCycleRate={cycleRate}
      onToggleSmartSkip={toggleSmartSkip}
      onTogglePanel={p.onTogglePanel}
      onToggleFullscreen={() => ctrl.toggleFullscreen()}
    />
  );

  return (
    <>
      {docked && p.dockHost && createPortal(bar, p.dockHost)}
      {createPortal(
        <>
          <SkipTransition event={p.skipEvent} ctrl={ctrl} />
          {p.showPill && <NotePill note={note} onOpenPanel={openPanel} />}
          <UnskipToast
            event={toast}
            top={TOP_CLEARANCE}
            onUnskip={(ev) => {
              ctrl.unskip(ev);
              setToast(null);
            }}
          />
          {!docked && (
            <div
              className={`absolute inset-x-0 bottom-0 transition-[opacity,transform] duration-200 ${
                barVisible ? "opacity-100" : "pointer-events-none translate-y-2 opacity-0"
              }`}
            >
              {bar}
            </div>
          )}
        </>,
        p.overlayHost
      )}
    </>
  );
}
