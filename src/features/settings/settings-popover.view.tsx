import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, Copy, Download, Play, Settings } from "lucide-react";
import { useI18n } from "@shared/i18n.context";
import { copyAiManual, downloadAiManual } from "@shared/ai-manual";
import { ThemeControls } from "./theme-controls.view";
import { useTheme } from "./theme.store";
import { BUFFER_CHOICES, playerPrefs, usePlayerPrefs, type FxSpeed, type FxStyle } from "./player-prefs.store";
import { skipPreview, useHasPreviewStage } from "./skip-preview.store";
import { sfx } from "./sfx.engine";

function SectionTitle({ children }: { children: string }) {
  return <div className="mb-1.5 text-xs font-semibold text-ink/65">{children}</div>;
}

function Switch({ on, label, onToggle, sfxOff = false }: { on: boolean; label: string; onToggle: () => void; sfxOff?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      data-sfx={sfxOff ? "off" : undefined}
      onClick={onToggle}
      className="press flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-1 text-left text-sm font-medium"
    >
      <span>{label}</span>
      <span
        aria-hidden="true"
        className={`relative h-6 w-10 flex-none rounded-full transition-colors ${on ? "bg-accent-solid" : "bg-ink/20"}`}
      >
        <span
          className={`absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow-xs transition-transform duration-200 ${on ? "translate-x-4" : ""}`}
        />
      </span>
    </button>
  );
}

function Segmented<T extends string | number>({
  value,
  options,
  label,
  onPick,
}: {
  value: T;
  options: { id: T; label: string }[];
  label: string;
  onPick: (v: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid gap-1 rounded-xl bg-ink/6 p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button
          key={String(o.id)}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onPick(o.id)}
          className={`press min-h-10 rounded-lg px-1 text-[13px] font-semibold leading-tight tabular-nums ${value === o.id ? "bg-surface text-ink shadow-xs" : "text-ink/65"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** One popover for every preference: theme, sound, skip transition (on/off, speed) and the cut buffer. All persisted. */
export function SettingsPopover() {
  const { t } = useI18n();
  const theme = useTheme();
  const prefs = usePlayerPrefs();
  const muted = useSyncExternalStore(sfx.subscribe, sfx.isMuted, () => false);
  const [open, setOpen] = useState(false);
  const [copiedManual, setCopiedManual] = useState(false);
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

  const speeds: { id: FxSpeed; label: string }[] = [
    { id: "fast", label: t.fxSpeedFast },
    { id: "standard", label: t.fxSpeedStandard },
    { id: "slow", label: t.fxSpeedSlow },
  ];
  const styles: { id: FxStyle; label: string }[] = [
    { id: "cloche", label: t.fxStyleCloche },
    { id: "snip", label: t.fxStyleSnip },
    { id: "glide", label: t.fxStyleGlide },
  ];
  const hasStage = useHasPreviewStage();
  const canPreview = prefs.skipFx && hasStage;
  const preview = () => {
    sfx.play("skip");
    skipPreview.trigger();
    // On phones the popover would cover the video; close it so the effect is visible.
    if (window.matchMedia("(max-width: 639px)").matches) setOpen(false);
  };
  const handleCopyManual = async () => {
    if (await copyAiManual()) {
      setCopiedManual(true);
      window.setTimeout(() => setCopiedManual(false), 2000);
    }
  };
  const buffer = prefs.leadInSec === prefs.leadOutSec ? prefs.leadInSec : -1;

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        className="ico-btn"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={t.settingsLabel}
        title={t.settingsLabel}
        onClick={() => setOpen((v) => !v)}
      >
        <Settings size={20} strokeWidth={2} aria-hidden="true" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={t.settingsLabel}
          className="pop-in absolute right-0 top-full z-50 mt-2 max-h-[min(78dvh,34rem)] w-[min(19rem,calc(100vw-1.5rem))] overflow-y-auto overscroll-contain rounded-2xl border border-ink/10 bg-surface p-3.5 shadow-lg"
        >
          <section>
            <SectionTitle>{t.themeLabel}</SectionTitle>
            <ThemeControls theme={theme} />
          </section>

          <hr className="my-3 border-ink/10" />

          <Switch
            on={!muted}
            label={t.settingsSound}
            sfxOff
            onToggle={() => {
              sfx.setMuted(!muted);
              if (muted) sfx.play("tap");
            }}
          />

          <hr className="my-3 border-ink/10" />

          <section>
            <SectionTitle>{t.settingsSkipSection}</SectionTitle>
            <Switch on={prefs.skipFx} label={t.settingsSkipFx} onToggle={() => playerPrefs.set({ skipFx: !prefs.skipFx })} />
            <div className={`mt-1 transition-opacity ${prefs.skipFx ? "" : "pointer-events-none opacity-45"}`}>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-ink/65">{t.settingsFxStyle}</div>
                <button
                  type="button"
                  disabled={!canPreview}
                  onClick={preview}
                  className="press inline-flex min-h-9 items-center gap-1.5 rounded-full bg-accent-solid px-3 text-xs font-semibold text-white disabled:pointer-events-none disabled:opacity-45"
                >
                  <Play size={13} strokeWidth={2.4} aria-hidden="true" />
                  {t.settingsFxPreview}
                </button>
              </div>
              <Segmented value={prefs.fxStyle} options={styles} label={t.settingsFxStyle} onPick={(fxStyle) => playerPrefs.set({ fxStyle })} />
              {!hasStage && <p className="mt-1.5 text-xs leading-snug text-ink/60">{t.settingsFxPreviewHint}</p>}
              <div className="mt-3" />
              <SectionTitle>{t.settingsFxSpeed}</SectionTitle>
              <Segmented value={prefs.fxSpeed} options={speeds} label={t.settingsFxSpeed} onPick={(fxSpeed) => playerPrefs.set({ fxSpeed })} />
            </div>
            <div className="mt-3">
              <SectionTitle>{t.settingsSkipBuffer}</SectionTitle>
              <Segmented
                value={buffer}
                options={BUFFER_CHOICES.map((n) => ({ id: n as number, label: t.bufferValueFormat.replace("{n}", String(n)) }))}
                label={t.settingsSkipBuffer}
                onPick={(n) => playerPrefs.set({ leadInSec: n, leadOutSec: n })}
              />
              <p className="mt-1.5 text-xs leading-snug text-ink/60">{t.settingsSkipBufferHint}</p>
            </div>
          </section>

          <hr className="my-3 border-ink/10" />

          <section>
            <SectionTitle>{t.settingsAiManualSection}</SectionTitle>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={downloadAiManual}
                className="press inline-flex min-h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border border-ink/12 bg-canvas px-2.5 text-xs font-semibold text-ink"
              >
                <Download size={14} strokeWidth={2.2} className="shrink-0" aria-hidden="true" />
                <span className="truncate">{t.downloadAiManual}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopyManual()}
                className="press inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-ink/12 bg-canvas px-2.5 text-xs font-semibold text-ink"
              >
                {copiedManual ? (
                  <Check size={14} strokeWidth={2.2} className="shrink-0 text-good" aria-hidden="true" />
                ) : (
                  <Copy size={14} strokeWidth={2.2} className="shrink-0" aria-hidden="true" />
                )}
                <span>{copiedManual ? t.copied : t.copyShort}</span>
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
