import { useSyncExternalStore } from "react";

export type FxSpeed = "fast" | "standard" | "slow";
export type FxStyle = "cloche" | "snip" | "glide";
export type PanelMode = "list" | "focus";

export interface PlayerPrefs {
  /** Brand transition over the video while Smart Skip jumps. */
  skipFx: boolean;
  fxSpeed: FxSpeed;
  /** Which Smart Skip transition plays. */
  fxStyle: FxStyle;
  /** Keep watching this many seconds into a cut segment before jumping. */
  leadInSec: number;
  /** Re-enter this many seconds before the cut segment ends. */
  leadOutSec: number;
  /** Side panel: stacked cards, or one enlarged card for the current moment. */
  panelMode: PanelMode;
}

export const BUFFER_CHOICES = [0, 2, 3, 5] as const;

const STORAGE_KEY = "dinner-table:prefs";
const DEFAULTS: PlayerPrefs = { skipFx: true, fxSpeed: "standard", fxStyle: "cloche", leadInSec: 2, leadOutSec: 2, panelMode: "list" };

const clampBuffer = (v: unknown, fallback: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(10, Math.max(0, v)) : fallback;

function read(): PlayerPrefs {
  try {
    const raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null") as Partial<PlayerPrefs> | null;
    if (!raw || typeof raw !== "object") return DEFAULTS;
    return {
      skipFx: raw.skipFx !== false,
      fxSpeed: raw.fxSpeed === "fast" || raw.fxSpeed === "slow" ? raw.fxSpeed : "standard",
      fxStyle: raw.fxStyle === "snip" || raw.fxStyle === "glide" ? raw.fxStyle : "cloche",
      leadInSec: clampBuffer(raw.leadInSec, DEFAULTS.leadInSec),
      leadOutSec: clampBuffer(raw.leadOutSec, DEFAULTS.leadOutSec),
      panelMode: raw.panelMode === "focus" ? "focus" : "list",
    };
  } catch {
    return DEFAULTS;
  }
}

let current: PlayerPrefs = typeof window === "undefined" ? DEFAULTS : read();
const listeners = new Set<() => void>();

export const playerPrefs = {
  get: (): PlayerPrefs => current,
  set(patch: Partial<PlayerPrefs>): void {
    current = { ...current, ...patch };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
    } catch {
      // Storage can be blocked in in-app browsers; prefs still apply for this session.
    }
    listeners.forEach((l) => l());
  },
  subscribe(cb: () => void): () => void {
    listeners.add(cb);
    return () => listeners.delete(cb);
  },
};

export function usePlayerPrefs(): PlayerPrefs {
  return useSyncExternalStore(playerPrefs.subscribe, playerPrefs.get, () => DEFAULTS);
}
