import { useSyncExternalStore } from "react";

/**
 * Bridge between the Settings "Preview" button and the video stage.
 * The stage's skip transition registers a listener while mounted; Settings only triggers it.
 * The preview is animation-only: nothing seeks, so the lecture time is never touched.
 */
const listeners = new Set<() => void>();
const availability = new Set<() => void>();

export const skipPreview = {
  trigger(): void {
    listeners.forEach((l) => l());
  },
  /** Called by the stage's transition; returns the unsubscribe. */
  listen(cb: () => void): () => void {
    listeners.add(cb);
    availability.forEach((l) => l());
    return () => {
      listeners.delete(cb);
      availability.forEach((l) => l());
    };
  },
  hasStage: (): boolean => listeners.size > 0,
  subscribeStage(cb: () => void): () => void {
    availability.add(cb);
    return () => availability.delete(cb);
  },
};

/** True while a lesson video is on screen and can host a preview. */
export function useHasPreviewStage(): boolean {
  return useSyncExternalStore(skipPreview.subscribeStage, skipPreview.hasStage, () => false);
}
