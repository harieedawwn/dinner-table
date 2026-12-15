import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useI18n } from "@shared/i18n.context";
import { formatClock } from "@shared/format-time";

export interface TimelineProps {
  time: number;
  duration: number;
  /** Cut segments (seconds). Kept parts get the accent colour, cut parts fade out. */
  skips: { start: number; end: number; reason?: string }[];
  noteAts: number[];
  /** Note text aligned with `noteAts` (tooltip preview). */
  noteTexts?: string[];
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

const MARKER_HIT_PX = 8;
const TIP_MAX_CHARS = 40;

interface Hover {
  /** Pixel offset from the track's left edge. */
  x: number;
  time: number;
}

function notePreview(md: string): string {
  const plain = md.replace(/[#*_`>\-\[\]$\\]/g, "").replace(/\s+/g, " ").trim();
  return plain.length > TIP_MAX_CHARS ? `${plain.slice(0, TIP_MAX_CHARS)}…` : plain;
}

export function Timeline({ time, duration, skips, noteAts, noteTexts, quizAts, onSeek, glass }: TimelineProps) {
  const { t } = useI18n();
  const trackRef = useRef<HTMLDivElement | null>(null);
  // While scrubbing the UI follows the pointer immediately; the player poll is ignored (engine seek lock).
  const [scrub, setScrub] = useState<number | null>(null);
  const [hover, setHover] = useState<Hover | null>(null);
  const ready = duration > 0;
  const scrubbing = scrub !== null;
  const progress = ready ? Math.min(1, Math.max(0, (scrub ?? time) / duration)) : 0;
  const kept = useMemo(() => (ready ? keptRanges(duration, skips) : []), [ready, duration, skips]);

  const measure = (e: PointerEvent): Hover => {
    const r = trackRef.current?.getBoundingClientRect();
    if (!r || r.width === 0) return { x: 0, time: 0 };
    const x = Math.min(r.width, Math.max(0, e.clientX - r.left));
    return { x, time: (x / r.width) * duration };
  };

  const tipText = (h: Hover): string | null => {
    const width = trackRef.current?.getBoundingClientRect().width ?? 0;
    if (width > 0) {
      const idx = noteAts.findIndex((at) => Math.abs((at / duration) * width - h.x) <= MARKER_HIT_PX);
      const text = idx >= 0 ? noteTexts?.[idx] : undefined;
      if (text) return notePreview(text);
    }
    const cut = skips.find((s) => h.time >= s.start && h.time < s.end);
    return cut ? (cut.reason ?? t.unskipToast) : null;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!ready) return;
    const step = e.key === "ArrowRight" ? 5 : e.key === "ArrowLeft" ? -5 : 0;
    if (step) {
      e.preventDefault();
      e.stopPropagation();
      onSeek(Math.min(duration, Math.max(0, time + step)));
    }
  };

  const keptLayer = (cls: string, clip?: string) => (
    <div className="absolute inset-0" style={clip ? { clipPath: clip, transition: scrubbing ? "none" : "clip-path 250ms linear" } : undefined}>
      {kept.map(([a, b]) => (
        <span
          key={`${a}-${b}`}
          className={`absolute inset-y-0 rounded-full ${cls}`}
          style={{ left: `${(a / duration) * 100}%`, width: `calc(${((b - a) / duration) * 100}% - 2px)` }}
        />
      ))}
    </div>
  );

  const tip = hover && ready ? tipText(hover) : null;
  const active = scrubbing || hover !== null;

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={t.seekLabel}
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(scrub ?? time)}
      aria-valuetext={formatClock(scrub ?? time)}
      onKeyDown={onKeyDown}
      onPointerDown={(e) => {
        if (!ready) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        const h = measure(e);
        setScrub(h.time);
        setHover(h);
      }}
      onPointerMove={(e) => {
        if (!ready) return;
        const h = measure(e);
        setHover(h);
        if (scrubbing) setScrub(h.time);
      }}
      onPointerUp={(e) => {
        if (scrub === null) return;
        onSeek(measure(e).time);
        setScrub(null);
        if (e.pointerType !== "mouse") setHover(null);
      }}
      onPointerCancel={() => {
        setScrub(null);
        setHover(null);
      }}
      onPointerLeave={() => !scrubbing && setHover(null)}
      data-sfx="off"
      className="pointer-events-auto relative flex h-11 w-full cursor-pointer items-center [@media(max-height:520px)]:h-9"
      style={{ touchAction: "none", containerType: "inline-size" }}
    >
      {hover && ready && (
        <div
          role="tooltip"
          className="pointer-events-none absolute bottom-[calc(50%+14px)] z-10 max-w-[70cqw] -translate-x-1/2 rounded-lg bg-black/85 px-2 py-1 text-center text-xs font-medium leading-tight text-white shadow-md"
          style={{ left: `clamp(24px, ${hover.x}px, calc(100% - 24px))` }}
        >
          <span className="tabular-nums">{formatClock(hover.time)}</span>
          {tip && <span className="block truncate text-[11px] text-white/75">{tip}</span>}
        </div>
      )}

      <div ref={trackRef} className={`relative w-full ${active ? "h-1.5" : "h-1"}`} style={{ transition: scrubbing ? "none" : "height 120ms ease-out" }}>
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
            className="absolute -left-[5px] top-1/2 -mt-[5px] size-2.5 rounded-full border-2 border-accent bg-white shadow-sm"
            style={{
              transform: `translateX(calc(${progress} * 100cqw)) scale(${active ? 1.2 : 1})`,
              transition: scrubbing ? "none" : "transform 250ms linear",
            }}
          />
        )}
      </div>
    </div>
  );
}
