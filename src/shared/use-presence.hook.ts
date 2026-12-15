import { useEffect, useState } from "react";

/**
 * Keeps an element mounted for `exitMs` after `active` turns false so its exit animation can play.
 * `state` drives the enter/exit class.
 */
export function usePresence(active: boolean, exitMs = 200): { mounted: boolean; state: "in" | "out" } {
  const [mounted, setMounted] = useState(active);

  useEffect(() => {
    if (active) {
      setMounted(true);
      return;
    }
    const id = window.setTimeout(() => setMounted(false), exitMs);
    return () => window.clearTimeout(id);
  }, [active, exitMs]);

  return { mounted: active || mounted, state: active ? "in" : "out" };
}
