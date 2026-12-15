import { ExternalLink, Play } from "lucide-react";
import { useI18n } from "@shared/i18n.context";
import type { LessonVideoItem } from "@shared/table.store";

interface PlaylistTabProps {
  videos: LessonVideoItem[];
  current: number;
  onSelect: (index: number) => void;
}

export function PlaylistTab({ videos, current, onSelect }: PlaylistTabProps) {
  const { t } = useI18n();
  return (
    <ul className="space-y-2">
      {videos.map((v, i) => (
        <li
          key={v.id || i}
          className={`flex items-center gap-1 rounded-2xl border bg-surface ${
            i === current ? "border-accent shadow-[0_0_0_2px_color-mix(in_oklab,var(--accent)_25%,transparent)]" : "border-ink/10"
          }`}
        >
          <button
            type="button"
            onClick={() => onSelect(i)}
            aria-current={i === current}
            className="flex min-h-12 min-w-0 flex-1 items-center gap-3 px-3.5 py-2 text-left text-sm"
          >
            <span
              className={`grid size-7 flex-none place-items-center rounded-full text-xs font-semibold tabular-nums ${
                i === current ? "bg-accent-solid text-white" : "bg-ink/8 text-ink/70"
              }`}
            >
              {i === current ? <Play className="size-3 fill-current" /> : i + 1}
            </span>
            <span className="min-w-0 flex-1 truncate font-medium">{v.title || v.url}</span>
          </button>
          <a
            href={v.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t.openOnYoutube}
            title={t.openOnYoutube}
            className="relative mr-1 grid size-9 flex-none place-items-center rounded-xl text-ink/55 hover:text-ink"
          >
            <span aria-hidden="true" className="absolute -inset-1" />
            <ExternalLink className="size-4" />
          </a>
        </li>
      ))}
    </ul>
  );
}
