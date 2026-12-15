/** Where the learner stopped, per lesson: video index + seconds. localStorage only (no Firestore, no account). */
export interface LessonProgress {
  videoIndex: number;
  time: number;
  updatedAt: number;
}

const STORAGE_KEY = "dinner-table:progress";
const MAX_ENTRIES = 50;
/** Under this many seconds in, "resume" is pointless: start from the top. */
export const MIN_RESUME_S = 5;

type ProgressMap = Record<string, LessonProgress>;

function readAll(): ProgressMap {
  if (typeof window === "undefined") return {};
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
    return raw && typeof raw === "object" ? (raw as ProgressMap) : {};
  } catch {
    return {};
  }
}

export function getProgress(tableId: string): LessonProgress | null {
  const p = readAll()[tableId];
  if (!p || !Number.isFinite(p.videoIndex) || !Number.isFinite(p.time)) return null;
  return { videoIndex: Math.max(0, Math.floor(p.videoIndex)), time: Math.max(0, p.time), updatedAt: p.updatedAt ?? 0 };
}

export function saveProgress(tableId: string, videoIndex: number, time: number): void {
  if (typeof window === "undefined") return;
  const all = readAll();
  all[tableId] = { videoIndex, time: time < MIN_RESUME_S ? 0 : Math.floor(time), updatedAt: Date.now() };
  const trimmed = Object.entries(all)
    .sort((a, b) => (b[1].updatedAt ?? 0) - (a[1].updatedAt ?? 0))
    .slice(0, MAX_ENTRIES);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(trimmed)));
  } catch {
    // Ignore quota/storage errors.
  }
}
