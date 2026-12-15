import type { HudNote } from "@features/player/use-timed-note.hook";
import type { PanelRef } from "./refs-tab.view";

/** One card in the Focus Stage: a Timed Note or a timed Reference. */
export interface FocusItem {
  key: string;
  kind: "note" | "ref";
  at: number;
  /** Markdown body (note text, or reference summary). */
  md: string;
  title?: string;
  url?: string;
}

/** Notes and timed references merged on one timeline. References without a timestamp stay list-only. */
export function buildFocusItems(notes: HudNote[], refs: PanelRef[]): FocusItem[] {
  const items: FocusItem[] = [
    ...notes.map<FocusItem>((n, i) => ({ key: `n${i}:${n.at}`, kind: "note", at: n.at, md: n.md })),
    ...refs.flatMap<FocusItem>((r, i) =>
      r.at === null ? [] : [{ key: `r${i}:${r.at}`, kind: "ref", at: r.at, md: r.summary, title: r.title, url: r.url }]
    ),
  ];
  return items.sort((a, b) => a.at - b.at || (a.kind === b.kind ? 0 : a.kind === "note" ? -1 : 1));
}

/** Index of the latest item whose moment has been reached, or -1 before the first one. */
export function currentFocusIndex(items: FocusItem[], time: number): number {
  let idx = -1;
  for (let i = 0; i < items.length; i++) {
    if (items[i].at <= time + 0.25) idx = i;
    else break;
  }
  return idx;
}
