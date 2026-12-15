import { useCallback, useEffect, useState } from "react";

export type ThemeMode = "light" | "dark" | "custom";

export const DEFAULT_ACCENT = "#D96B43";
export const ACCENT_SWATCHES = ["#D96B43", "#2F8F7B", "#3F72D9", "#8B55D4", "#C4416F", "#B58A14"];

const STORAGE_KEY = "dinner-table:theme";

interface ThemeState {
  mode: ThemeMode;
  accent: string;
}

const HEX = /^#[0-9a-fA-F]{6}$/;

function readState(): ThemeState {
  try {
    const raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null") as Partial<ThemeState> | null;
    const mode: ThemeMode = raw?.mode === "dark" || raw?.mode === "custom" ? raw.mode : "light";
    const accent = raw?.accent && HEX.test(raw.accent) ? raw.accent : DEFAULT_ACCENT;
    return { mode, accent };
  } catch {
    return { mode: "light", accent: DEFAULT_ACCENT };
  }
}

/** Writes tokens to <html>. Also used by the inline pre-paint script's logic in index.html. */
export function applyTheme({ mode, accent }: ThemeState): void {
  const root = document.documentElement;
  root.dataset.theme = mode;
  root.style.setProperty("--accent-src", mode === "custom" ? accent : DEFAULT_ACCENT);
  const dark =
    mode === "dark" || (mode === "custom" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", dark ? "#161618" : "#FAF8F5");
}

export function useTheme() {
  const [state, setState] = useState<ThemeState>(readState);

  useEffect(() => {
    applyTheme(state);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage can be blocked in in-app browsers; the theme still applies for this session.
    }
  }, [state]);

  const setMode = useCallback((mode: ThemeMode) => setState((s) => ({ ...s, mode })), []);
  const setAccent = useCallback(
    (accent: string) => {
      if (HEX.test(accent)) setState({ mode: "custom", accent });
    },
    []
  );

  return { mode: state.mode, accent: state.accent, setMode, setAccent };
}
