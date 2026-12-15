import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { useI18n } from "../i18n/I18nContext";
import { useTableSubscription } from "../services/tableStore";
import { assetUrl } from "../utils/assetUrl";

interface TableViewProps {
  tableId: string;
}

type PanelTab = "notes" | "refs" | "quiz" | "playlist";

export function TableView({ tableId }: TableViewProps) {
  const { t } = useI18n();
  const {
    activeTable,
    hasPendingUpdate,
    applyPendingUpdate,
    loading,
    notFound,
    error,
  } = useTableSubscription(tableId);

  const [activeTab, setActiveTab] = useState<PanelTab>("notes");

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-64 animate-pulse rounded-2xl bg-black/6" />
      </main>
    );
  }

  if (error || notFound || !activeTable) {
    return (
      <main className="mx-auto flex max-w-lg flex-col items-center px-4 py-16 text-center">
        <img
          src={assetUrl("assets/empty-plate.png")}
          alt=""
          aria-hidden="true"
          className="mb-4 h-24 w-24 object-contain opacity-80"
        />
        <p className="text-sm text-[#1E1E22]/75">{t.videoLoadError}</p>
        <a
          href="#/"
          className="mt-5 inline-flex min-h-10 items-center rounded-xl bg-[#D96B43] px-4 py-2 text-sm font-semibold text-white"
        >
          {t.navHome}
        </a>
      </main>
    );
  }

  const notes = activeTable.notes ?? [];
  const refs = activeTable.refs ?? [];
  const quizzes = activeTable.quizzes ?? [];
  const videos = activeTable.videos ?? [];
  const primaryVideo = videos[0];

  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      {hasPendingUpdate && (
        <div
          role="status"
          aria-live="polite"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D96B43]/30 bg-[#D96B43]/10 px-4 py-3 text-sm"
        >
          <div className="flex items-center gap-2 font-medium text-[#1E1E22]">
            <img
              src={assetUrl("assets/icon-update.png")}
              alt=""
              aria-hidden="true"
              className="h-5 w-5 object-contain"
            />
            <span>{t.contentUpdateBanner}</span>
          </div>
          <button
            type="button"
            onClick={applyPendingUpdate}
            className="rounded-xl bg-[#D96B43] px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:opacity-95 cursor-pointer"
          >
            {t.contentUpdateButton}
          </button>
        </div>
      )}

      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="truncate text-lg font-semibold text-[#1E1E22] sm:text-xl">
          {activeTable.title}
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.85fr)_minmax(320px,1fr)]">
        <section className="overflow-hidden rounded-2xl border border-black/10 bg-white shadow-2xs">
          <div className="flex aspect-video flex-col items-center justify-center gap-3 bg-[#161618] p-6 text-center text-white">
            {primaryVideo ? (
              <>
                <p className="text-sm font-medium text-white/90">
                  {primaryVideo.title || activeTable.title}
                </p>
                <a
                  href={primaryVideo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#D96B43] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-95"
                >
                  <span>{t.openOnYoutube}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </>
            ) : (
              <p className="text-sm text-white/70">{t.videoLoadError}</p>
            )}
          </div>
        </section>

        <aside className="flex flex-col overflow-hidden rounded-2xl border border-black/10 bg-white shadow-2xs">
          <div className="grid grid-cols-4 border-b border-black/8 bg-[#FAF8F5]/60 p-1.5 gap-1">
            <button
              type="button"
              onClick={() => setActiveTab("notes")}
              className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-medium transition cursor-pointer ${
                activeTab === "notes"
                  ? "bg-white text-[#1E1E22] shadow-2xs"
                  : "text-[#1E1E22]/65 hover:text-[#1E1E22]"
              }`}
            >
              <img
                src={assetUrl("assets/icon-timed-note.png")}
                alt=""
                aria-hidden="true"
                className="h-4 w-4 object-contain"
              />
              <span className="truncate">{t.tabNotes}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("refs")}
              className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-medium transition cursor-pointer ${
                activeTab === "refs"
                  ? "bg-white text-[#1E1E22] shadow-2xs"
                  : "text-[#1E1E22]/65 hover:text-[#1E1E22]"
              }`}
            >
              <img
                src={assetUrl("assets/icon-ref-card.png")}
                alt=""
                aria-hidden="true"
                className="h-4 w-4 object-contain"
              />
              <span className="truncate">{t.tabRefs}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("quiz")}
              className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-medium transition cursor-pointer ${
                activeTab === "quiz"
                  ? "bg-white text-[#1E1E22] shadow-2xs"
                  : "text-[#1E1E22]/65 hover:text-[#1E1E22]"
              }`}
            >
              <img
                src={assetUrl("assets/icon-quiz.png")}
                alt=""
                aria-hidden="true"
                className="h-4 w-4 object-contain"
              />
              <span className="truncate">{t.tabQuiz}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("playlist")}
              className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-medium transition cursor-pointer ${
                activeTab === "playlist"
                  ? "bg-white text-[#1E1E22] shadow-2xs"
                  : "text-[#1E1E22]/65 hover:text-[#1E1E22]"
              }`}
            >
              <img
                src={assetUrl("assets/icon-playlist.png")}
                alt=""
                aria-hidden="true"
                className="h-4 w-4 object-contain"
              />
              <span className="truncate">{t.tabPlaylist}</span>
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            {activeTab === "notes" &&
              (notes.length === 0 ? (
                <p className="py-8 text-center text-[#1E1E22]/55">
                  {t.emptyNotes}
                </p>
              ) : (
                notes.map((note, idx) => (
                  <div
                    key={`${note.v}-${String(note.at)}-${idx}`}
                    className="rounded-xl border border-black/8 bg-[#FAF8F5] p-3"
                  >
                    <div className="mb-1 text-xs font-semibold text-[#D96B43]">
                      {String(note.at)}
                    </div>
                    <p className="whitespace-pre-wrap text-[#1E1E22]">
                      {note.md}
                    </p>
                  </div>
                ))
              ))}

            {activeTab === "refs" &&
              (refs.length === 0 ? (
                <p className="py-8 text-center text-[#1E1E22]/55">
                  {t.emptyRefs}
                </p>
              ) : (
                refs.map((refItem, idx) => (
                  <div
                    key={`${refItem.title}-${idx}`}
                    className="rounded-xl border border-black/8 bg-[#FAF8F5] p-3"
                  >
                    <h3 className="font-semibold text-[#1E1E22]">
                      {refItem.title}
                    </h3>
                    <p className="mt-1 whitespace-pre-wrap text-xs text-[#1E1E22]/75">
                      {refItem.summary}
                    </p>
                    <a
                      href={refItem.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#D96B43] hover:underline"
                    >
                      <span>{t.refOpenSource}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                ))
              ))}

            {activeTab === "quiz" &&
              (quizzes.length === 0 ? (
                <p className="py-8 text-center text-[#1E1E22]/55">
                  {t.emptyQuiz}
                </p>
              ) : (
                quizzes.map((quiz, idx) => (
                  <div
                    key={`${quiz.q}-${idx}`}
                    className="rounded-xl border border-black/8 bg-[#FAF8F5] p-3"
                  >
                    <p className="font-medium text-[#1E1E22]">{quiz.q}</p>
                    <ul className="mt-2 space-y-1 text-xs text-[#1E1E22]/80">
                      {quiz.options.map((opt, optIdx) => (
                        <li
                          key={optIdx}
                          className="rounded-lg bg-white px-2.5 py-1.5"
                        >
                          {opt}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))
              ))}

            {activeTab === "playlist" && (
              <ul className="space-y-2">
                {videos.map((vid, idx) => (
                  <li
                    key={vid.id || idx}
                    className="flex items-center justify-between gap-2 rounded-xl border border-black/8 bg-[#FAF8F5] px-3 py-2.5"
                  >
                    <span className="truncate font-medium text-[#1E1E22]">
                      {vid.title || vid.url}
                    </span>
                    <a
                      href={vid.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 text-xs font-semibold text-[#D96B43] hover:underline"
                    >
                      {t.openOnYoutube}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
