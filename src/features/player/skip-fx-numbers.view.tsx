import { formatClock } from "@shared/format-time";

/** The `−MM:SS · reason` line shared by every skip style. */
export function SkipNumbers({ saved, reason }: { saved: number; reason: string }) {
  return (
    <div data-fx="numbers" data-show="" style={{ opacity: 0 }} className="flex max-w-[88%] items-baseline justify-center gap-2 text-ink">
      <span className="text-[clamp(1.5rem,6vmin,2.4rem)] font-semibold leading-none tabular-nums text-accent-ink">
        {"−"}
        {formatClock(Math.round(saved))}
      </span>
      <span aria-hidden="true" className="text-ink/45">
        ·
      </span>
      <span className="truncate text-[clamp(0.8rem,2.6vmin,1rem)] font-medium text-ink/85">{reason}</span>
    </div>
  );
}
