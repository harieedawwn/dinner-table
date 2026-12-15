import { Clock } from "lucide-react";
import { formatClock } from "@shared/format-time";

/** Accent time chip; tapping it jumps the video to that second. */
export function TimeChip({ at, onSeek }: { at: number; onSeek: (seconds: number) => void }) {
  return (
    <button
      type="button"
      onClick={() => onSeek(at)}
      className="press relative inline-flex items-center gap-1 rounded-full bg-accent-solid px-2.5 py-1 text-xs font-semibold tabular-nums text-white"
    >
      <span aria-hidden="true" className="absolute -inset-y-2 inset-x-0" />
      <Clock className="size-3" aria-hidden="true" />
      {formatClock(at)}
    </button>
  );
}
