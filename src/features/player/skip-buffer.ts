import type { SkipSegment } from "./youtube-player.engine";

/** A cut shorter than this after buffering is not worth a jump: the buffers shrink to keep it. */
const MIN_CUT_S = 1;

export interface EffectiveCut {
  /** Playback jumps when it reaches this time (segment start + lead-in). */
  from: number;
  /** ...and lands here (segment end - lead-out). */
  to: number;
}

/**
 * Applies the safety buffers: keep watching `leadIn` s into the segment, re-enter `leadOut` s before it ends.
 * When the segment is shorter than leadIn + leadOut + 1 s both buffers shrink proportionally (0 for tiny segments).
 */
export function effectiveCut(seg: SkipSegment, leadInSec: number, leadOutSec: number): EffectiveCut {
  const len = Math.max(0, seg.end - seg.start);
  const inS = Math.max(0, leadInSec);
  const outS = Math.max(0, leadOutSec);
  const total = inS + outS;
  const room = Math.max(0, len - MIN_CUT_S);
  const k = total > room && total > 0 ? room / total : 1;
  return { from: seg.start + inS * k, to: seg.end - outS * k };
}
