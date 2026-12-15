import { useState, type FormEvent } from "react";
import { ArrowRight, Plus } from "lucide-react";
import { useI18n } from "@shared/i18n.context";
import { extractTableIdFromInput, navigateToHash } from "@shared/router";
import { useRecentTables } from "@shared/table.store";
import { assetUrl } from "@shared/asset-url";
import { formatClock } from "@shared/format-time";
import { getSampleStats, getSampleTable, SAMPLE_TABLE_ID } from "@contracts/sample-lessons";

export function Home() {
  const { t } = useI18n();
  const recentTables = useRecentTables();
  const [inputValue, setInputValue] = useState("");
  const extractedId = extractTableIdFromInput(inputValue);
  const sample = getSampleTable();
  const stats = getSampleStats();

  const handleOpenSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (extractedId) navigateToHash(`/t/${encodeURIComponent(extractedId)}`);
  };

  const badge = t.sampleBadgeFormat
    .replace("{orig}", formatClock(stats.original))
    .replace("{trimmed}", formatClock(stats.trimmed))
    .replace("{notes}", String(stats.notes));

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-6 sm:pt-12">
      <img
        src={assetUrl("assets/empty-plate.png")}
        alt=""
        aria-hidden="true"
        className="fade-in mb-5 size-32 object-contain sm:size-40"
      />

      <form onSubmit={handleOpenSubmit} className="flex w-full gap-2">
        <input
          type="text"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder={t.openInputPlaceholder}
          aria-label={t.openInputPlaceholder}
          className="min-h-12 min-w-0 flex-1 rounded-2xl border border-ink/14 bg-surface px-4 text-base text-ink shadow-xs outline-none transition-shadow placeholder:text-ink/45 focus:border-accent focus:ring-2 focus:ring-accent/25"
        />
        <button
          type="submit"
          disabled={!extractedId}
          className="press inline-flex min-h-12 flex-none items-center justify-center gap-1.5 rounded-2xl bg-accent-solid px-5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45"
        >
          <span>{t.openButton}</span>
          <ArrowRight className="size-4" />
        </button>
      </form>

      <a
        href="#/chef"
        className="press mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-2xl border border-ink/14 bg-surface px-4 text-sm font-medium text-ink"
      >
        <Plus className="size-4 text-accent-ink" />
        <span>{t.createNewButton}</span>
      </a>

      {sample && (
        <section className="mt-9 w-full" aria-labelledby="home-sample">
          <h2 id="home-sample" className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink/60">
            {t.sampleSectionTitle}
          </h2>
          <a
            href={`#/t/${SAMPLE_TABLE_ID}`}
            className="press group flex min-h-16 items-center gap-3 rounded-2xl border border-ink/12 bg-surface p-3 shadow-xs"
          >
            <span className="grid size-11 flex-none place-items-center rounded-xl bg-[#faf8f5] ring-1 ring-ink/10">
              <img src={assetUrl("assets/icon-smart-skip.png")} alt="" aria-hidden="true" className="size-7 object-contain" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{sample.title}</span>
              <span className="mt-0.5 block truncate text-xs tabular-nums text-ink/60">{badge}</span>
            </span>
            <ArrowRight className="size-4 flex-none text-ink/40" />
          </a>
        </section>
      )}

      {recentTables.length > 0 && (
        <section className="mt-8 w-full" aria-labelledby="home-recent">
          <h2 id="home-recent" className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink/60">
            {t.recentSectionTitle}
          </h2>
          <ul className="divide-y divide-ink/8 rounded-2xl border border-ink/12 bg-surface shadow-xs">
            {recentTables.map((item) => (
              <li key={item.id}>
                <a
                  href={`#/t/${encodeURIComponent(item.id)}`}
                  className="flex min-h-12 items-center justify-between gap-3 px-4 py-2.5 text-sm transition-opacity active:opacity-70"
                >
                  <span className="truncate font-medium">{item.title}</span>
                  <ArrowRight className="size-4 flex-none text-ink/40" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
