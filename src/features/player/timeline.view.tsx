import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useI18n } from "@shared/i18n.context";
import { formatClock } from "@shared/format-time";

export interface TimelineProps {
  time: number;
  duration: number;
  /** Cut segments (seconds). Kept parts get the accent colour, cut parts fade out. */
  skips: { start: number; end: number }[];
  noteAts: number[];
  quizAts: number[];
  onSeek: (seconds: number) => void;
  glass?: boolean;
}

/** Complement of the (merged, clamped) skips: the parts the learner actually watches. */
function keptRanges(duration: number, skips: { start: number; end: number }[]): [number, number][] {
  const cuts = skips
    .map((s) => [Math.max(0, s.start), Math.min(duration, s.end)] as [number, number])
    .filter(([a, b]) => b > a)
    .sort((a, b) => a[0] - b[0]);
  const kept: [number, number][] = [];
  let cursor = 0;
  for (const [a, b] of cuts) {
    if (a > cursor) kept.push([cursor, a]);
    cursor = Math.max(cursor, b);
  }
  if (cursor < duration) kept.push([cursor, duration]);
  return kept;
}

export function Timeline({ time, duration, skips, noteAts, quizAts, onSeek, glass }: TimelineProps) {
  const { t } = useI18n();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [scrub, setScrub] = useState<number | null>(null);
  const ready = duration > 0;
  const progress = ready ? Math.min(1, Math.max(0, (scrub ?? time) / duration)) : 0;
  const kept = useMemo(() => (ready ? keptRanges(duration, skips) : []), [ready, duration, skips]);

  const fractionAt = (e: PointerEvent) => {
    const r = trackRef.current?.getBoundingClientRect();
    if (!r || r.width === 0) return 0;
    return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!ready) return;
    const step = e.key === "ArrowRight" ? 5 : e.key === "ArrowLeft" ? -5 : 0;
    if (step) {
      e.preventDefault();
      onSeek(Math.min(duration, Math.max(0, time + step)));
    }
  };

  const keptLayer = (cls: string, clip?: string) => (
    <div className="absolute inset-0" style={clip ? { clipPath: clip, transition: scrub === null ? "clip-path 250ms linear" : "none" } : undefined}>
      {kept.map(([a, b]) => (
        <span
          key={`${a}-${b}`}
          className={`absolute inset-y-0 rounded-full ${cls}`}
          style={{ left: `${(a / duration) * 100}%`, width: `calc(${((b - a) / duration) * 100}% - 2px)` }}
        />
      ))}
    </div>
  );

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={t.seekLabel}
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(scrub !== null ? scrub * duration : time)}
      aria-valuetext={formatClock(time)}
      onKeyDown={onKeyDown}
      onPointerDown={(e) => {
        if (!ready) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        setScrub(fractionAt(e) * duration);
      }}
      onPointerMove={(e) => scrub !== null && setScrub(fractionAt(e) * duration)}
      onPointerUp={(e) => {
        if (scrub === null) return;
        onSeek(fractionAt(e) * duration);
        setScrub(null);
      }}
      onPointerCancel={() => setScrub(null)}
      data-sfx="off"
      className="pointer-events-auto relative flex h-11 w-full cursor-pointer items-center [@media(max-height:520px)]:h-9"
      style={{ touchAction: "none", containerType: "inline-size" }}
    >
      <div ref={trackRef} className="relative h-1.5 w-full">
        {/* cut parts: faint base. kept parts: accent, brighter once played */}
        <span className={`absolute inset-0 rounded-full ${glass ? "bg-white/18" : "bg-ink/10"}`} />
        {keptLayer("bg-accent/35")}
        {keptLayer("bg-accent", `inset(0 ${(1 - progress) * 100}% 0 0)`)}

        {noteAts.map((at) => (
          <span
            key={`n${at}`}
            title={t.noteMarker}
            className="absolute -top-2.5 size-1.5 -translate-x-1/2 rounded-full bg-accent"
            style={{ left: `${(at / duration) * 100}%` }}
          />
        ))}
        {quizAts.map((at) => (
          <span
            key={`q${at}`}
            title={t.quizMarker}
            className={`absolute -top-2.5 size-1.5 -translate-x-1/2 rotate-45 border border-accent ${glass ? "bg-black/60" : "bg-surface"}`}
            style={{ left: `${(at / duration) * 100}%` }}
          />
        ))}

        {ready && (
          <span
            aria-hidden="true"
            className="absolute -left-[7px] top-1/2 -mt-[7px] size-3.5 rounded-full border-2 border-accent bg-white shadow-sm"
            style={{
              transform: `translateX(calc(${progress} * (100cqw - 0px)))`,
              transition: scrub === null ? "transform 250ms linear" : "none",
            }}
          />
        )}
      </div>
    </div>
  );
}
