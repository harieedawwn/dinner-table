import { useState } from "react";
import { useI18n } from "@shared/i18n.context";
import { BookOpen, Focus, ListVideo, CircleHelp, NotebookPen, type LucideIcon } from "lucide-react";
import type { LessonVideoItem } from "@shared/table.store";
import type { HudNote } from "@features/player/use-timed-note.hook";
import type { PlayerController } from "@features/player/player-controller";
import type { PanelMode } from "@features/settings/player-prefs.store";
import { FocusStage } from "./focus-stage.view";
import type { FocusItem } from "./focus-items";
import { PanelModeToggle } from "./panel-mode-toggle.view";
import { NotesTab } from "./notes-tab.view";
import { PlaylistTab } from "./playlist-tab.view";
import { QuizTab, type PanelQuiz } from "./quiz-tab.view";
import { RefsTab, type PanelRef } from "./refs-tab.view";

type PanelTabId = "notes" | "refs" | "quiz" | "playlist";

const TABS: { id: PanelTabId; icon: LucideIcon }[] = [
  { id: "notes", icon: NotebookPen },
  { id: "refs", icon: BookOpen },
  { id: "quiz", icon: CircleHelp },
  { id: "playlist", icon: ListVideo },
];

export interface SidePanelProps {
  videos: LessonVideoItem[];
  videoIndex: number;
  onSelectVideo: (index: number) => void;
  notes: HudNote[];
  refs: PanelRef[];
  quizzes: PanelQuiz[];
  activeNoteAt: number | null;
  ctrl: PlayerController | null;
  focusItems: FocusItem[];
  mode: PanelMode;
  onModeChange: (mode: PanelMode) => void;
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

  if (p.mode === "focus") {
    return (
      <>
        <div className="flex flex-none items-center gap-2 border-b border-ink/10 px-3 py-1.5">
          <Focus size={20} strokeWidth={2} aria-hidden="true" className="flex-none text-accent-ink" />
          <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{t.panelModeFocus}</span>
          <PanelModeToggle mode={p.mode} onChange={p.onModeChange} />
        </div>
        <FocusStage ctrl={p.ctrl} items={p.focusItems} onSeek={p.onSeek} />
      </>
    );
  }

  return (
    <>
      <div className="flex flex-none items-center border-b border-ink/10 pr-2">
      <div role="tablist" className="flex min-w-0 flex-1 px-1">
        {TABS.map(({ id, icon: Icon }) => (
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
            <Icon size={22} strokeWidth={2} aria-hidden="true" className={`flex-none ${tab === id ? "text-accent-ink" : ""}`} />
            {tab === id && <span className="truncate">{labels[id]}</span>}
          </button>
        ))}
      </div>
        <PanelModeToggle mode={p.mode} onChange={p.onModeChange} />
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
