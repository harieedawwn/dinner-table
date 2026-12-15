import { useState, type FormEvent } from "react";
import { ArrowRight, Clock, Plus } from "lucide-react";
import { useI18n } from "../i18n/I18nContext";
import { extractTableIdFromInput, navigateToHash } from "../router/hashRouter";
import { useRecentTables } from "../services/tableStore";
import { assetUrl } from "../utils/assetUrl";

export function Home() {
  const { t } = useI18n();
  const recentTables = useRecentTables();
  const [inputValue, setInputValue] = useState("");

  const handleOpenSubmit = (e: FormEvent) => {
    e.preventDefault();
    const extractedId = extractTableIdFromInput(inputValue);
    if (extractedId) {
      navigateToHash(`/t/${encodeURIComponent(extractedId)}`);
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col items-center px-4 py-10 sm:py-16">
      <img
        src={assetUrl("assets/empty-plate.png")}
        alt={t.appName}
        className="mb-6 h-32 w-32 object-contain sm:h-36 sm:w-36"
      />

      <form
        onSubmit={handleOpenSubmit}
        className="flex w-full flex-col gap-2.5 sm:flex-row"
      >
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder={t.openInputPlaceholder}
          aria-label={t.openInputPlaceholder}
          className="min-h-11 flex-1 rounded-xl border border-black/12 bg-white px-4 py-2.5 text-sm text-[#1E1E22] shadow-2xs outline-none transition focus:border-[#D96B43] focus:ring-2 focus:ring-[#D96B43]/20"
        />
        <button
          type="submit"
          disabled={!extractTableIdFromInput(inputValue)}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-[#D96B43] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
        >
          <span>{t.openButton}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      <div className="mt-4 flex w-full justify-center">
        <a
          href="#/chef"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-black/12 bg-white/80 px-4 py-2 text-sm font-medium text-[#1E1E22] transition hover:border-[#D96B43]/50 hover:bg-white"
        >
          <Plus className="h-4 w-4 text-[#D96B43]" />
          <span>{t.createNewButton}</span>
        </a>
      </div>

      {recentTables.length > 0 && (
        <section className="mt-10 w-full">
          <div className="mb-3 flex items-center gap-1.5 text-xs font-semibold tracking-wider text-[#1E1E22]/60 uppercase">
            <Clock className="h-3.5 w-3.5" />
            <h2>{t.recentSectionTitle}</h2>
          </div>
          <ul className="divide-y divide-black/6 overflow-hidden rounded-2xl border border-black/10 bg-white shadow-2xs">
            {recentTables.map((item) => (
              <li key={item.id}>
                <a
                  href={`#/t/${encodeURIComponent(item.id)}`}
                  className="flex items-center justify-between gap-3 px-4 py-3.5 text-sm transition hover:bg-[#FAF8F5]"
                >
                  <span className="truncate font-medium text-[#1E1E22]">
                    {item.title}
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#1E1E22]/40" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
