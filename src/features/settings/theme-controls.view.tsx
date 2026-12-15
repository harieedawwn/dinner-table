import { Moon, Palette, Sun } from "lucide-react";
import { useI18n } from "@shared/i18n.context";
import { ACCENT_SWATCHES, type ThemeMode, type useTheme } from "./theme.store";

const MODES: { id: ThemeMode; icon: typeof Sun }[] = [
  { id: "light", icon: Sun },
  { id: "dark", icon: Moon },
  { id: "custom", icon: Palette },
];

/** Theme mode + accent controls (rendered inside the settings popover). */
export function ThemeControls({ theme }: { theme: ReturnType<typeof useTheme> }) {
  const { t } = useI18n();
  const { mode, accent, setMode, setAccent } = theme;
  const labels: Record<ThemeMode, string> = {
    light: t.themeLight,
    dark: t.themeDark,
    custom: t.themeCustom,
  };

  return (
    <>
      <div role="radiogroup" aria-label={t.themeLabel} className="grid grid-cols-3 gap-1 rounded-xl bg-ink/6 p-1">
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
            <input type="color" value={accent} aria-label={t.accentColorLabel} onChange={(e) => setAccent(e.target.value)} />
          </label>
        </div>
      </div>
    </>
  );
}
