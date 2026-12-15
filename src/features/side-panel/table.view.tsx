import { useCallback, useMemo, useRef, useState } from "react";
import { useI18n } from "@shared/i18n.context";
import { useTableSubscription } from "@shared/table.store";
import { assetUrl } from "@shared/asset-url";
import { parseTime } from "@contracts/lesson.schema";
import { matchesVideo } from "@contracts/match-video";
import { getSampleTable, SAMPLE_TABLE_ID } from "@contracts/sample-lessons";
import { getProgress } from "@shared/progress.store";
import { useMediaQuery } from "@shared/use-media-query.hook";
import { usePresence } from "@shared/use-presence.hook";
import { AppHeader } from "@features/settings/app-header.view";
import { playerPrefs, usePlayerPrefs, type PanelMode } from "@features/settings/player-prefs.store";
import { YouTubeStage } from "@features/player/youtube-stage.view";
import { PlayerHud } from "@features/player/player-hud.view";
import type { PlayerController, SkipEvent } from "@features/player/player-controller";
import type { HudNote } from "@features/player/use-timed-note.hook";
import { buildFocusItems } from "./focus-items";
import { SidePanel } from "./side-panel.view";
import { useResumeProgress } from "./use-resume-progress.hook";
import "./table-layout.css";

interface TableViewProps {
  tableId: string;
  needRefresh: boolean;
  onApplyAppUpdate: () => void;
}

export function TableView({ tableId, needRefresh, onApplyAppUpdate }: TableViewProps) {
  const { t } = useI18n();
  const isSample = tableId === SAMPLE_TABLE_ID;
  const sub = useTableSubscription(isSample ? null : tableId);
  const sampleDoc = useMemo(() => (isSample ? getSampleTable() : null), [isSample]);
  const activeTable = isSample ? sampleDoc : sub.activeTable;

  // Read once, before any effect can overwrite it: where this learner stopped last time.
  const [saved] = useState(() => getProgress(tableId));
  const [rawVideoIndex, setVideoIndex] = useState(saved?.videoIndex ?? 0);
  const prefs = usePlayerPrefs();
  const [panelOpen, setPanelOpen] = useState(true);
  const [ctrl, setCtrl] = useState<PlayerController | null>(null);
  const [overlayHost, setOverlayHost] = useState<HTMLDivElement | null>(null);
  const [dockEl, setDockEl] = useState<HTMLDivElement | null>(null);
  const [skipEvent, setSkipEvent] = useState<SkipEvent | null>(null);
  const [isFs, setIsFs] = useState(false);
  const [activity, setActivity] = useState(0);
  const [activeNoteAt, setActiveNoteAt] = useState<number | null>(null);

  const dockMode = useMediaQuery("(orientation: portrait), (min-width: 820px) and (min-height: 540px)");
  const panel = usePresence(panelOpen, 200);

  // Stable callbacks for the memoized stage (it must never remount on data updates).
  const videoCountRef = useRef(0);
  videoCountRef.current = activeTable?.videos?.length ?? 0;
  const handleNext = useCallback(() => setVideoIndex((i) => (i + 1 < videoCountRef.current ? i + 1 : i)), []);
  const handleTap = useCallback(() => setActivity((n) => n + 1), []);
  const togglePanel = useCallback(() => setPanelOpen((v) => !v), []);
  const openPanelFocus = useCallback(() => {
    setPanelOpen(true);
    playerPrefs.set({ panelMode: "focus" });
  }, []);
  const setPanelMode = useCallback((panelMode: PanelMode) => playerPrefs.set({ panelMode }), []);

  const videos = activeTable?.videos ?? [];
  const videoIndex = Math.min(rawVideoIndex, Math.max(0, videos.length - 1));
  const currentVideo = videos[videoIndex] ?? videos[0];
  const currentId = currentVideo?.videoId ?? currentVideo?.id;

  const skips = useMemo(
    () =>
      (activeTable?.skips ?? [])
        .filter((sk) => matchesVideo(sk.v, currentVideo, videoIndex))
        .map((sk) => ({ start: Number(sk.start), end: Number(sk.end), reason: sk.reason })),
    [activeTable, currentVideo, videoIndex]
  );
  const notes = useMemo<HudNote[]>(
    () =>
      (activeTable?.notes ?? [])
        .filter((n) => matchesVideo(n.v, currentVideo, videoIndex))
        .map<HudNote>((n) => ({ at: parseTime(n.at) ?? 0, duration: n.duration, pause: n.pause, md: n.md, kind: "note" }))
        .sort((a, b) => a.at - b.at),
    [activeTable, currentVideo, videoIndex]
  );
  const refs = useMemo(
    () =>
      (activeTable?.refs ?? [])
        .filter((r) => !r.v || matchesVideo(r.v, currentVideo, videoIndex))
        .map((r) => ({ at: r.at == null ? null : parseTime(r.at), title: r.title, summary: r.summary, url: r.url })),
    [activeTable, currentVideo, videoIndex]
  );
  const focusItems = useMemo(() => buildFocusItems(notes, refs), [notes, refs]);
  const popups = useMemo<HudNote[]>(
    () =>
      [...notes, ...refs.flatMap<HudNote>((r) => (r.at === null ? [] : [{ at: r.at, md: r.summary, title: r.title, kind: "ref" }]))].sort(
        (a, b) => a.at - b.at
      ),
    [notes, refs]
  );
  const quizzes = useMemo(
    () =>
      (activeTable?.quizzes ?? [])
        .filter((q) => !q.v || matchesVideo(q.v, currentVideo, videoIndex))
        .map((q) => ({ at: q.at == null ? null : parseTime(q.at), q: q.q, options: q.options, answer: q.answer, explain: q.explain })),
    [activeTable, currentVideo, videoIndex]
  );
  const quizAts = useMemo(() => quizzes.flatMap((q) => (q.at === null ? [] : [q.at])), [quizzes]);

  useResumeProgress(tableId, videoIndex, ctrl, Boolean(activeTable));

  const seekAndPlay = useCallback(
    (seconds: number) => {
      ctrl?.seekTo(seconds);
      ctrl?.play();
    },
    [ctrl]
  );

  const header = (
    <AppHeader
      route={{ name: "table", id: tableId }}
      title={activeTable?.title}
      needRefresh={needRefresh}
      onApplyAppUpdate={onApplyAppUpdate}
      hasContentUpdate={!isSample && sub.hasPendingUpdate}
      onApplyContentUpdate={sub.applyPendingUpdate}
    />
  );

  if (!isSample && sub.loading) {
    return (
      <>
        {header}
        <main className="mx-auto w-full max-w-5xl px-4 py-10">
          <div className="aspect-video animate-pulse rounded-2xl bg-ink/8" />
        </main>
      </>
    );
  }

  if (!activeTable || !currentVideo) {
    return (
      <>
        {header}
        <main className="mx-auto flex max-w-lg flex-col items-center px-4 py-16 text-center">
          <img src={assetUrl("assets/empty-plate.png")} alt="" aria-hidden="true" className="mb-4 size-24 object-contain opacity-80" />
          <p className="text-sm text-ink/75">{t.videoLoadError}</p>
          <a href="#/" className="press mt-5 inline-flex min-h-11 items-center rounded-xl bg-accent-solid px-5 text-sm font-semibold text-white">
            {t.navHome}
          </a>
        </main>
      </>
    );
  }

  return (
    <>
      {header}
      <main className="tbl" data-panel={panel.mounted ? "on" : "off"}>
        <section className="tbl-video min-w-0">
          <div className="stage-card">
            <YouTubeStage
              videoId={currentId ?? currentVideo.id}
              skips={skips}
              startAt={saved && saved.videoIndex === videoIndex ? saved.time : 0}
              onRequestNext={handleNext}
              onController={setCtrl}
              onOverlayHost={setOverlayHost}
              onSkipped={setSkipEvent}
              onFullscreenChange={setIsFs}
              onSurfaceTap={handleTap}
            />
            {dockMode && <div ref={setDockEl} />}
          </div>
        </section>

        {panel.mounted && (
          <aside className={`tbl-panel ${panel.state === "in" ? "slide-in" : "slide-out"}`}>
            <SidePanel
              videos={videos}
              videoIndex={videoIndex}
              onSelectVideo={setVideoIndex}
              notes={notes}
              refs={refs}
              quizzes={quizzes}
              activeNoteAt={activeNoteAt}
              ctrl={ctrl}
              focusItems={focusItems}
              mode={prefs.panelMode}
              onModeChange={setPanelMode}
              onSeek={seekAndPlay}
            />
          </aside>
        )}
      </main>

      {ctrl && overlayHost && (
        <PlayerHud
          ctrl={ctrl}
          overlayHost={overlayHost}
          dockHost={dockMode ? dockEl : null}
          videoId={currentId ?? currentVideo.id}
          skips={skips}
          notes={notes}
          popups={popups}
          quizAts={quizAts}
          skipEvent={skipEvent}
          isFullscreen={isFs}
          panelOpen={panelOpen}
          showPill={isFs || !panelOpen}
          activity={activity}
          onTogglePanel={togglePanel}
          onOpenPanel={openPanelFocus}
          onActiveNote={setActiveNoteAt}
        />
      )}
    </>
  );
}

