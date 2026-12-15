import type { LessonVideoItem } from "@shared/table.store";

/** True when an item's `v` points at this video: by its own id, YouTube id, or legacy `v{n}` / index forms. */
export function matchesVideo(
  itemV: string | undefined,
  video: Pick<LessonVideoItem, "id" | "videoId"> | undefined,
  videoIndex: number
): boolean {
  if (!itemV || !video) return false;
  return (
    itemV === video.id ||
    itemV === video.videoId ||
    itemV === `v${videoIndex + 1}` ||
    itemV === String(videoIndex)
  );
}
