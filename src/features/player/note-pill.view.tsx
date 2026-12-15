import { useRef } from "react";
import { BookOpen, Clock, NotebookPen, PanelRight } from "lucide-react";
import { useI18n } from "@shared/i18n.context";
import { formatClock } from "@shared/format-time";
import { RichMath } from "@shared/rich-math.view";
import { usePresence } from "@shared/use-presence.hook";
import { noteShowSeconds, type HudNote } from "./use-timed-note.hook";

interface NotePillProps {
  note: HudNote | null;
  /** Leaves fullscreen if needed and opens the side panel in Focus mode. */
  onOpenPanel: () => void;
}

/**
 * Pop-up card for a Timed Note / Reference: pinned to the top safe zone (never covers the board or subtitles),
 * high-contrast frosted dark card, accent edge, readable 15-16 px text, a countdown line and a one-tap
 * jump to the side panel for deeper reading.
 */
export function NotePill({ note, onOpenPanel }: NotePillProps) {
  const { t } = useI18n();
  const last = useRef<HudNote | null>(null);
  if (note) last.current = note;
  const shown = note ?? last.current;
  const { mounted, state } = usePresence(note !== null, 220);
  if (!mounted || !shown) return null;

  const isRef = shown.kind === "ref";
  const KindIcon = isRef ? BookOpen : NotebookPen;
  const seconds = noteShowSeconds(shown);

  return (
    <div
      key={`${shown.kind ?? "note"}:${shown.at}:${shown.md}`}
      role="status"
      aria-live="polite"
      className={`note-card on-dark pointer-events-auto absolute left-1/2 flex w-[min(94%,720px)] flex-col gap-2 rounded-2xl p-3 pb-3.5 shadow-xl ${
        state === "in" ? "drop-in" : "drop-out"
      }`}
      style={{ top: "max(10px, env(safe-area-inset-top))", translate: "-50% 0" }}
    >
      <div className="flex items-center gap-2">
        <span className="inline-flex flex-none items-center gap-1 rounded-lg bg-accent-solid px-2 py-1 text-xs font-semibold tabular-nums text-white">
          <Clock className="size-3" aria-hidden="true" />
          {formatClock(shown.at)}
        </span>
        <span className="inline-flex min-w-0 items-center gap-1 text-xs font-semibold uppercase tracking-wide text-ink/80">
          <KindIcon className="size-3.5 flex-none" aria-hidden="true" />
          <span className="truncate">{isRef ? t.tabRefs : t.tabNotes}</span>
        </span>
        <span className="flex-1" />
        <button
          type="button"
          onClick={onOpenPanel}
          className="press relative inline-flex min-h-9 flex-none items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-2.5 text-xs font-semibold text-white"
        >
          <span aria-hidden="true" className="absolute -inset-y-1 inset-x-0" />
          <PanelRight className="size-4" aria-hidden="true" />
          <span>{t.notePopupOpenPanel}</span>
        </button>
      </div>

      <div className="max-h-[min(38dvh,18rem)] overflow-y-auto overscroll-contain pr-0.5">
        {isRef && shown.title && <RichMath md={shown.title} inline className="mb-1 block text-base font-semibold leading-snug" />}
        <RichMath md={shown.md} className="text-[15px] leading-relaxed sm:text-base" />
      </div>

      <span aria-hidden="true" className="absolute inset-x-3.5 bottom-0 h-0.5 rounded-full bg-white/10">
        <span key={shown.at} className="countdown absolute inset-0 rounded-full bg-accent" style={{ animationDuration: `${seconds}s` }} />
      </span>
    </div>
  );
}
