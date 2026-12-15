import { useState } from "react";
import { useI18n } from "@shared/i18n.context";
import { assetUrl } from "@shared/asset-url";
import type { LessonVideoItem } from "@shared/table.store";
import type { HudNote } from "@features/player/use-timed-note.hook";
import { NotesTab } from "./notes-tab.view";
import { PlaylistTab } from "./playlist-tab.view";
import { QuizTab, type PanelQuiz } from "./quiz-tab.view";
import { RefsTab, type PanelRef } from "./refs-tab.view";

type PanelTabId = "notes" | "refs" | "quiz" | "playlist";

const TABS: { id: PanelTabId; icon: string }[] = [
  { id: "notes", icon: "assets/icon-timed-note.png" },
  { id: "refs", icon: "assets/icon-ref-card.png" },
  { id: "quiz", icon: "assets/icon-quiz.png" },
  { id: "playlist", icon: "assets/icon-playlist.png" },
];

export interface SidePanelProps {
  videos: LessonVideoItem[];
  videoIndex: number;
  onSelectVideo: (index: number) => void;
  notes: HudNote[];
  refs: PanelRef[];
  quizzes: PanelQuiz[];
  activeNoteAt: number | null;
  onSeek: (seconds: number) => void;
}

export function SidePanel(p: SidePanelProps) {
  const { t } = useI18n();
  const [tab, setTab] = useState<PanelTabId>("notes");
  const labels: Record<PanelTabId, string> = {
    notes: t.tabNotes,
    refs: t.tabRefs,
    quiz: t.tabQuiz,
    playlist: t.tabPlaylist,
  };

  return (
    <>
      <div role="tablist" className="flex flex-none border-b border-ink/10 px-1">
        {TABS.map(({ id, icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            aria-label={labels[id]}
            title={labels[id]}
            onClick={() => setTab(id)}
            className={`press relative flex min-h-11 min-w-0 items-center justify-center gap-1.5 px-1 text-[13px] font-semibold after:absolute after:inset-x-1 after:bottom-0 after:h-0.5 after:origin-left after:rounded-full after:bg-accent after:transition-transform after:duration-200 ${
              tab === id ? "flex-[2.4] text-ink after:scale-x-100" : "flex-1 text-ink/55 after:scale-x-0"
            }`}
          >
            <img src={assetUrl(icon)} alt="" aria-hidden="true" className={`size-[22px] flex-none rounded-md bg-[#faf8f5] object-contain p-px ${tab === id ? "" : "opacity-70"}`} />
            {tab === id && <span className="truncate">{labels[id]}</span>}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3.5 pb-[max(14px,env(safe-area-inset-bottom))]">
        {tab === "notes" && (
          <div key="notes" className="fade-in">
            {p.videos.length > 1 && (
              <div className="-mx-0.5 mb-3 flex gap-2 overflow-x-auto px-0.5 pb-1">
                {p.videos.map((v, i) => (
                  <button
                    key={v.id || i}
                    type="button"
                    onClick={() => p.onSelectVideo(i)}
                    aria-pressed={i === p.videoIndex}
                    className={`press min-h-9 flex-none rounded-full border px-3.5 text-[13px] font-medium ${
                      i === p.videoIndex ? "border-accent bg-accent/14 text-accent-ink" : "border-transparent bg-ink/7 text-ink/70"
                    }`}
                  >
                    {t.videoChipFormat.replace("{n}", String(i + 1))}
                  </button>
                ))}
              </div>
            )}
            <NotesTab notes={p.notes} activeAt={p.activeNoteAt} onSeek={p.onSeek} />
          </div>
        )}
        {tab === "refs" && (
          <div key="refs" className="fade-in">
            <RefsTab refs={p.refs} onSeek={p.onSeek} />
          </div>
        )}
        {tab === "quiz" && (
          <div key="quiz" className="fade-in">
            <QuizTab quizzes={p.quizzes} onSeek={p.onSeek} />
          </div>
        )}
        {tab === "playlist" && (
          <div key="playlist" className="fade-in">
            <PlaylistTab videos={p.videos} current={p.videoIndex} onSelect={p.onSelectVideo} />
          </div>
        )}
      </div>
    </>
  );
}
