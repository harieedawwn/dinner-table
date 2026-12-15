import { useEffect, useRef } from "react";
import { useI18n } from "@shared/i18n.context";
import type { HudNote } from "@features/player/use-timed-note.hook";
import { RichMath } from "@shared/rich-math.view";
import { TimeChip } from "./time-chip.view";

interface NotesTabProps {
  notes: HudNote[];
  activeAt: number | null;
  onSeek: (seconds: number) => void;
}

export function NotesTab({ notes, activeAt, onSeek }: NotesTabProps) {
  const { t } = useI18n();
  const activeRef = useRef<HTMLLIElement | null>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    activeRef.current?.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
  }, [activeAt]);

  if (notes.length === 0) return <p className="py-10 text-center text-sm text-ink/55">{t.emptyNotes}</p>;

  return (
    <ul className="space-y-3">
      {notes.map((n) => {
        const active = n.at === activeAt;
        return (
          <li
            key={`${n.at}:${n.md}`}
            ref={active ? activeRef : undefined}
            className={`rounded-2xl border bg-surface p-3.5 text-sm transition-[opacity,transform] ${
              active ? "border-accent shadow-[0_0_0_2px_color-mix(in_oklab,var(--accent)_30%,transparent)]" : "border-ink/10"
            }`}
          >
            <div className="mb-2">
              <TimeChip at={n.at} onSeek={onSeek} />
            </div>
            <RichMath md={n.md} />
          </li>
        );
      })}
    </ul>
  );
}
