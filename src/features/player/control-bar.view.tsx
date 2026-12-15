import { Maximize2, Minimize2, Pause, Play } from "lucide-react";
import { useI18n } from "@shared/i18n.context";
import { assetUrl } from "@shared/asset-url";
import { formatClock } from "@shared/format-time";
import { Timeline, type TimelineProps } from "./timeline.view";

export const RATES = [0.75, 1, 1.25, 1.5, 2];

interface ControlBarProps extends Omit<TimelineProps, "glass"> {
  variant: "dock" | "glass";
  playing: boolean;
  rate: number;
  smartSkip: boolean;
  panelOpen: boolean;
  isFullscreen: boolean;
  onTogglePlay: () => void;
  onCycleRate: () => void;
  onToggleSmartSkip: () => void;
  onTogglePanel: () => void;
  onToggleFullscreen: () => void;
}

/** Timeline + transport. `dock` sits under the video on desktop; `glass` floats over it (phones, fullscreen). */
export function ControlBar(p: ControlBarProps) {
  const { t } = useI18n();
  const glass = p.variant === "glass";
  const playLabel = p.playing ? t.pauseLabel : t.playLabel;
  const skipLabel = p.smartSkip ? t.smartSkipOn : t.smartSkipOff;
  const panelLabel = p.panelOpen ? t.splitViewHide : t.splitViewShow;
  const fsLabel = p.isFullscreen ? t.fullscreenExit : t.fullscreenEnter;

  return (
    <div
      className={
        glass
          ? "glass pointer-events-auto mx-[max(10px,env(safe-area-inset-left))] mb-[max(8px,env(safe-area-inset-bottom))] rounded-2xl px-3 pb-1.5 pt-0.5"
          : "border-t border-ink/8 px-3 pb-2.5 pt-1 sm:px-4"
      }
      style={glass ? { marginRight: "max(10px, env(safe-area-inset-right))" } : undefined}
    >
      <Timeline
        time={p.time}
        duration={p.duration}
        skips={p.skips}
        noteAts={p.noteAts}
        quizAts={p.quizAts}
        onSeek={p.onSeek}
        glass={glass}
      />

      <div className={`flex items-center gap-2 ${glass ? "text-white" : "text-ink"}`}>
        <button
          type="button"
          onClick={p.onTogglePlay}
          aria-label={playLabel}
          title={playLabel}
          className="press relative grid size-9 flex-none place-items-center rounded-full bg-accent-solid text-white"
        >
          <span aria-hidden="true" className="absolute -inset-1" />
          {p.playing ? <Pause className="size-4 fill-current" /> : <Play className="size-4 translate-x-px fill-current" />}
        </button>

        <span className="min-w-0 flex-none text-[13px] tabular-nums">
          {formatClock(p.time)}
          <span className={glass ? "text-white/60" : "text-ink/50"}> / {formatClock(p.duration)}</span>
        </span>

        <button
          type="button"
          onClick={p.onCycleRate}
          aria-label={t.speedLabel}
          title={t.speedLabel}
          className={`press relative flex-none rounded-full border px-2.5 py-1 text-xs font-semibold tabular-nums ${
            glass ? "border-white/25 bg-white/12" : "border-ink/15 bg-ink/5"
          }`}
        >
          <span aria-hidden="true" className="absolute -inset-y-2 inset-x-0" />
          {p.rate}x
        </button>

        <span className="flex-1" />

        <button
          type="button"
          className="ico-btn"
          aria-pressed={p.smartSkip}
          aria-label={skipLabel}
          title={skipLabel}
          data-active={p.smartSkip}
          onClick={p.onToggleSmartSkip}
        >
          <img src={assetUrl("assets/icon-smart-skip.png")} alt="" aria-hidden="true" className={p.smartSkip ? "" : "opacity-40 grayscale"} />
        </button>
        <button
          type="button"
          className="ico-btn"
          aria-pressed={p.panelOpen}
          aria-label={panelLabel}
          title={panelLabel}
          data-active={p.panelOpen}
          onClick={p.onTogglePanel}
        >
          <img src={assetUrl("assets/icon-splitview.png")} alt="" aria-hidden="true" />
        </button>
        <button type="button" className="ico-btn" aria-label={fsLabel} title={fsLabel} onClick={p.onToggleFullscreen}>
          {p.isFullscreen ? <Minimize2 className="size-[18px] text-[#1e1e22]" /> : <Maximize2 className="size-[18px] text-[#1e1e22]" />}
        </button>
      </div>
    </div>
  );
}
