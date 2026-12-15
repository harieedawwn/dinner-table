import { ExternalLink } from "lucide-react";
import { useI18n } from "@shared/i18n.context";
import { RichMath } from "@shared/rich-math.view";
import { TimeChip } from "./time-chip.view";

export interface PanelRef {
  at: number | null;
  title: string;
  summary: string;
  url: string;
}

export function RefsTab({ refs, onSeek }: { refs: PanelRef[]; onSeek: (seconds: number) => void }) {
  const { t } = useI18n();
  if (refs.length === 0) return <p className="py-10 text-center text-sm text-ink/55">{t.emptyRefs}</p>;

  return (
    <ul className="space-y-3">
      {refs.map((r, i) => (
        <li key={`${r.title}-${i}`} className="rounded-2xl border border-ink/10 bg-surface p-3.5 text-sm">
          {r.at !== null && (
            <div className="mb-2">
              <TimeChip at={r.at} onSeek={onSeek} />
            </div>
          )}
          <h3 className="font-semibold leading-snug">
            <RichMath md={r.title} inline />
          </h3>
          <RichMath md={r.summary} className="mt-1.5 text-sm text-ink/85" />
          <a
            href={r.url}
            target="_blank"
            rel="noopener noreferrer"
            className="relative mt-2 inline-flex min-h-8 items-center gap-1 text-xs font-semibold text-accent-ink hover:underline"
          >
            <span aria-hidden="true" className="absolute -inset-y-1.5 inset-x-0" />
            <span>{t.refOpenSource}</span>
            <ExternalLink className="size-3" />
          </a>
        </li>
      ))}
    </ul>
  );
}
