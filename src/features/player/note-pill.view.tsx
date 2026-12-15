import { useMemo, useRef } from "react";
import { Clock } from "lucide-react";
import { formatClock } from "@shared/format-time";
import { renderMarkdown } from "@shared/markdown";
import { usePresence } from "@shared/use-presence.hook";
import type { HudNote } from "./use-timed-note.hook";

/** Frosted pill anchored to the top safe zone so it never covers the board, slides or subtitles. */
export function NotePill({ note }: { note: HudNote | null }) {
  const last = useRef<HudNote | null>(null);
  if (note) last.current = note;
  const shown = note ?? last.current;
  const { mounted, state } = usePresence(note !== null, 220);
  const html = useMemo(() => (shown ? renderMarkdown(shown.md, true) : ""), [shown]);
  if (!mounted || !shown) return null;

  return (
    <div
      key={`${shown.at}:${shown.md}`}
      role="status"
      aria-live="polite"
      className={`glass absolute left-1/2 flex w-max max-w-[min(92%,640px)] items-center gap-2 rounded-2xl py-1.5 pl-1.5 pr-3.5 text-[13px] leading-snug shadow-lg ${
        state === "in" ? "drop-in" : "drop-out"
      }`}
      style={{ top: "max(10px, env(safe-area-inset-top))", translate: "-50% 0" }}
    >
      <span className="inline-flex flex-none items-center gap-1 rounded-xl bg-accent-solid px-2 py-1 text-xs font-semibold tabular-nums text-white">
        <Clock className="size-3" aria-hidden="true" />
        {formatClock(shown.at)}
      </span>
      <span className="md md-inline line-clamp-2 min-w-0" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
