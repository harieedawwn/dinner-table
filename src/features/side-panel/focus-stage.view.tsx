import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, ChevronLeft, ChevronRight, ExternalLink, LocateFixed, NotebookPen } from "lucide-react";
import { useI18n } from "@shared/i18n.context";
import { RichMath } from "@shared/rich-math.view";
import { usePlayerClock } from "@features/player/use-player-clock.hook";
import type { PlayerController } from "@features/player/player-controller";
import { currentFocusIndex, type FocusItem } from "./focus-items";
import { TimeChip } from "./time-chip.view";
import "./focus.css";

const MAX_SEGMENTS = 24;
const SWAP_MS = 240;

interface FocusStageProps {
  ctrl: PlayerController | null;
  items: FocusItem[];
  onSeek: (seconds: number) => void;
}

function FocusCard({ item, className }: { item: FocusItem; className: string }) {
  const { t } = useI18n();
  const isRef = item.kind === "ref";
  const KindIcon = isRef ? BookOpen : NotebookPen;
  return (
    <article className={`focus-card absolute inset-0 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5 ${className}`}>
      <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink/65">
        <KindIcon className="size-4 flex-none text-accent-ink" aria-hidden="true" />
        <span>{isRef ? t.tabRefs : t.tabNotes}</span>
      </div>
      {isRef && item.title && (
        <h3 className="mb-2 text-xl font-semibold leading-snug">
          <RichMath md={item.title} inline />
        </h3>
      )}
      <RichMath md={item.md} className="md-lg" />
      {isRef && item.url && (
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="press mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-ink/15 bg-surface px-3.5 text-sm font-semibold text-accent-ink"
        >
          <span>{t.refOpenSource}</span>
          <ExternalLink className="size-4" aria-hidden="true" />
        </a>
      )}
    </article>
  );
}

/**
 * Focus Stage: the whole panel shows ONE enlarged card, the Timed Note / Reference that is current.
 * It follows the video (slide/fade between moments); prev / next browse manually until the video reaches the next moment.
 */
export function FocusStage({ ctrl, items, onSeek }: FocusStageProps) {
  const { t } = useI18n();
  const clock = usePlayerClock(ctrl);
  const auto = currentFocusIndex(items, clock.time);
  const [manual, setManual] = useState<number | null>(null);
  const shownIdx = manual !== null ? Math.min(manual, items.length - 1) : auto;

  // The video reaching a new moment hands control back to it.
  const lastAuto = useRef(auto);
  useEffect(() => {
    if (lastAuto.current !== auto) {
      lastAuto.current = auto;
      setManual(null);
    }
  }, [auto]);

  // Keep the outgoing card around for one swap so it can fade out underneath the incoming one.
  const [leaving, setLeaving] = useState<{ item: FocusItem; dir: "fwd" | "back" } | null>(null);
  const prev = useRef<{ idx: number; item: FocusItem | null }>({ idx: shownIdx, item: items[shownIdx] ?? null });
  const dirRef = useRef<"fwd" | "back">("fwd");
  const shown = items[shownIdx] ?? null;
  if (prev.current.idx !== shownIdx) dirRef.current = shownIdx > prev.current.idx ? "fwd" : "back";

  useEffect(() => {
    const before = prev.current;
    prev.current = { idx: shownIdx, item: shown };
    if (before.idx === shownIdx || !before.item) return;
    setLeaving({ item: before.item, dir: dirRef.current });
    const id = window.setTimeout(() => setLeaving(null), SWAP_MS);
    return () => window.clearTimeout(id);
  }, [shownIdx, shown]);

  const progress = useMemo(() => {
    if (shownIdx < 0 || !items[shownIdx]) return 0;
    const from = items[shownIdx].at;
    const to = items[shownIdx + 1]?.at ?? (clock.duration > from ? clock.duration : from + 1);
    return Math.min(1, Math.max(0, (clock.time - from) / Math.max(0.5, to - from)));
  }, [items, shownIdx, clock.time, clock.duration]);

  if (items.length === 0) return <p className="p-8 text-center text-sm text-ink/60">{t.focusEmpty}</p>;

  const go = (delta: number) => setManual(Math.min(items.length - 1, Math.max(0, shownIdx + delta)));
  const grouped = items.length > MAX_SEGMENTS;
  const segments = grouped ? 1 : items.length;
  const fill = (i: number) =>
    Math.min(1, Math.max(0, grouped ? (shownIdx + progress) / items.length : i < shownIdx ? 1 : i === shownIdx ? progress : 0));
  const counter = t.focusCounter.replace("{n}", String(Math.max(shownIdx + 1, 0))).replace("{total}", String(items.length));
  const atLiveEdge = manual === null || manual === auto;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-none px-4 pt-3 sm:px-5">
        <div className="flex items-center gap-1" role="progressbar" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={Math.max(shownIdx + 1, 0)} aria-label={counter}>
          {Array.from({ length: segments }, (_, i) => (
            <div key={i} className="focus-seg h-1 flex-1 overflow-hidden rounded-full bg-ink/12">
              <span className="block h-full w-full rounded-full bg-accent" style={{ transform: `scaleX(${fill(i)})` }} />
            </div>
          ))}
        </div>
      </div>

      <div className="relative min-h-0 flex-1">
        {shown ? (
          <FocusCard key={shown.key} item={shown} className={`focus-in-${dirRef.current}`} />
        ) : (
          <div className="absolute inset-0 grid place-content-center gap-3 p-8 text-center">
            <p className="text-sm font-medium text-ink/60">{t.focusWaiting}</p>
            <div className="flex items-center justify-center gap-2 text-xs text-ink/60">
              <span>{t.focusUpcoming}</span>
              <TimeChip at={items[0].at} onSeek={onSeek} />
            </div>
          </div>
        )}
        {leaving && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <FocusCard key={`out-${leaving.item.key}`} item={leaving.item} className={`focus-out-${leaving.dir}`} />
          </div>
        )}
      </div>

      <div className="flex flex-none items-center gap-2 border-t border-ink/10 px-3 py-2 pb-[max(8px,env(safe-area-inset-bottom))]">
        <button type="button" className="ico-btn disabled:pointer-events-none disabled:opacity-35" aria-label={t.focusPrev} title={t.focusPrev} disabled={shownIdx <= 0} onClick={() => go(-1)}>
          <ChevronLeft size={20} strokeWidth={2} aria-hidden="true" />
        </button>
        <span className="flex-none text-xs font-semibold tabular-nums text-ink/65">{counter}</span>
        {shown && <TimeChip at={shown.at} onSeek={onSeek} />}
        <span className="flex-1" />
        {!atLiveEdge && (
          <button
            type="button"
            onClick={() => setManual(null)}
            className="press pop-in inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-accent-solid px-2.5 text-xs font-semibold text-white"
          >
            <LocateFixed className="size-4" aria-hidden="true" />
            <span>{t.focusLive}</span>
          </button>
        )}
        <button type="button" className="ico-btn disabled:pointer-events-none disabled:opacity-35" aria-label={t.focusNext} title={t.focusNext} disabled={shownIdx >= items.length - 1} onClick={() => go(1)}>
          <ChevronRight size={20} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
