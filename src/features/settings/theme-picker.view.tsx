import { useEffect, useRef, useState } from "react";
import { Moon, Palette, Sun } from "lucide-react";
import { useI18n } from "@shared/i18n.context";
import { assetUrl } from "@shared/asset-url";
import { ACCENT_SWATCHES, useTheme, type ThemeMode } from "./theme.store";

const MODES: { id: ThemeMode; icon: typeof Sun }[] = [
  { id: "light", icon: Sun },
  { id: "dark", icon: Moon },
  { id: "custom", icon: Palette },
];

export function ThemePicker() {
  const { t } = useI18n();
  const { mode, accent, setMode, setAccent } = useTheme();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const labels: Record<ThemeMode, string> = {
    light: t.themeLight,
    dark: t.themeDark,
    custom: t.themeCustom,
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        className="ico-btn"
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={t.themeLabel}
        title={t.themeLabel}
        onClick={() => setOpen((v) => !v)}
      >
        <img src={assetUrl("assets/icon-theme.png")} alt="" aria-hidden="true" />
      </button>

      {open && (
        <div role="dialog" aria-label={t.themeLabel} className="pop-in absolute right-0 top-full z-50 mt-2 w-60 rounded-2xl border border-ink/10 bg-surface p-3 shadow-lg">
          <div role="radiogroup" className="grid grid-cols-3 gap-1 rounded-xl bg-ink/6 p-1">
            {MODES.map(({ id, icon: Icon }) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={mode === id}
                onClick={() => setMode(id)}
                className={`press flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-medium ${
                  mode === id ? "bg-surface text-ink shadow-xs" : "text-ink/65"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{labels[id]}</span>
              </button>
            ))}
          </div>

          <div className="mt-3">
            <div className="mb-2 text-xs font-semibold text-ink/65">{t.accentColorLabel}</div>
            <div className="flex flex-wrap items-center gap-2">
              {ACCENT_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={hex}
                  aria-pressed={mode === "custom" && accent.toLowerCase() === hex.toLowerCase()}
                  onClick={() => setAccent(hex)}
                  className="swatch press"
                  style={{ background: hex }}
                />
              ))}
              <label className="swatch swatch-free press" title={t.accentColorLabel}>
                <input
                  type="color"
                  value={accent}
                  aria-label={t.accentColorLabel}
                  onChange={(e) => setAccent(e.target.value)}
                />
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
