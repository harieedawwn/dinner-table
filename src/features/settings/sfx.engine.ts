/**
 * Micro-SFX, 100% synthesised (no audio files, no music).
 *
 * Sound brief: the world is a dinner table: ceramic, wood, glass, cloth. Warm, dense, short.
 * Every sound is built from the physical events it stands for (contact + body + a little texture),
 * rendered ONCE into AudioBuffers on the first gesture, so playback is a plain buffer start (0 ms synth lag).
 *
 *   tap      wooden "tách" on a low solid "cộc"           (every button, very quiet)
 *   skip     soft cloth whoosh, left to right              (Smart Skip jumped)
 *   note     small water-drop "bụp"                        (Timed Note appears)
 *   correct  two glass touches, rising fifth               (Quiz right)
 *   wrong    two dull wood knocks, falling                 (Quiz wrong)
 *   ready    one ceramic "ting" on a plate                 (saved / update available)
 */
import { RECIPES, VARIANTS, type SfxName } from "./sfx.recipes";

export type { SfxName };

const STORAGE_KEY = "dinner-table:sound";
/** Master level: ~18% of full scale, so the set stays gentle. */
const MASTER_GAIN = 0.18;
const MIN_GAP_S = 0.045;

// ───────────────────────── runtime ─────────────────────────

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const buffers: Partial<Record<SfxName, AudioBuffer[]>> = {};
let muted = readMuted();
const lastPlay: Partial<Record<SfxName, number>> = {};
const rotation: Partial<Record<SfxName, number>> = {};
const listeners = new Set<() => void>();

function readMuted(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "off";
  } catch {
    return false;
  }
}

function ensureContext(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor: typeof AudioContext | undefined =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx = new Ctor({ latencyHint: "interactive" });
  master = ctx.createGain();
  master.gain.value = MASTER_GAIN;
  master.connect(ctx.destination);
  (Object.keys(RECIPES) as SfxName[]).forEach((name, ni) => {
    buffers[name] = VARIANTS.map((d, vi) => RECIPES[name](ctx!, 1000 + ni * 31 + vi * 7, d));
  });
  return ctx;
}

function startSound(name: SfxName): void {
  if (!ctx || !master) return;
  const list = buffers[name];
  if (!list?.length) return;
  const now = ctx.currentTime;
  if (now - (lastPlay[name] ?? -1) < MIN_GAP_S) return;
  lastPlay[name] = now;
  const i = ((rotation[name] ?? -1) + 1) % list.length;
  rotation[name] = i;
  const src = ctx.createBufferSource();
  src.buffer = list[i];
  src.connect(master);
  src.start();
}

export const sfx = {
  play(name: SfxName): void {
    if (muted) return;
    const c = ensureContext();
    if (!c) return;
    if (c.state === "running") startSound(name);
    else void c.resume().then(() => startSound(name)).catch(() => undefined);
  },
  isMuted: (): boolean => muted,
  setMuted(next: boolean): void {
    muted = next;
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "off" : "on");
    } catch {
      // Ignore storage write errors.
    }
    listeners.forEach((l) => l());
  },
  subscribe(cb: () => void): () => void {
    listeners.add(cb);
    return () => listeners.delete(cb);
  },
};

const TAP_TARGET = 'button, a[href], [role="button"], [role="radio"], [role="tab"], label.swatch';

/**
 * Call once. Unlocks audio on the first touch/click (resume after lock/tab switch too),
 * pauses when the page is hidden, and gives every button a quiet `tap` unless it opts out
 * with data-sfx="off".
 */
export function installSfx(): () => void {
  const unlock = () => {
    const c = ensureContext();
    if (c && c.state !== "running") void c.resume().catch(() => undefined);
  };
  const onClick = (e: MouseEvent) => {
    const el = (e.target as Element | null)?.closest?.(TAP_TARGET) as HTMLElement | null;
    if (!el || el.closest('[data-sfx="off"]') || (el as HTMLButtonElement).disabled) return;
    sfx.play("tap");
  };
  const onVisibility = () => {
    if (!ctx) return;
    if (document.visibilityState === "hidden") void ctx.suspend().catch(() => undefined);
    else void ctx.resume().catch(() => undefined);
  };
  document.addEventListener("pointerdown", unlock, { capture: true, passive: true });
  document.addEventListener("keydown", unlock, { capture: true, passive: true });
  document.addEventListener("click", onClick, { capture: true });
  document.addEventListener("visibilitychange", onVisibility);
  return () => {
    document.removeEventListener("pointerdown", unlock, { capture: true });
    document.removeEventListener("keydown", unlock, { capture: true });
    document.removeEventListener("click", onClick, { capture: true });
    document.removeEventListener("visibilitychange", onVisibility);
  };
}
