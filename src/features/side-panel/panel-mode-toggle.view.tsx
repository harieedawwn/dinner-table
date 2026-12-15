import { Focus, List } from "lucide-react";
import { useI18n } from "@shared/i18n.context";
import type { PanelMode } from "@features/settings/player-prefs.store";

/** List <-> Focus switch for the side panel. */
export function PanelModeToggle({ mode, onChange }: { mode: PanelMode; onChange: (mode: PanelMode) => void }) {
  const { t } = useI18n();
  const options: { id: PanelMode; label: string; icon: typeof List }[] = [
    { id: "list", label: t.panelModeList, icon: List },
    { id: "focus", label: t.panelModeFocus, icon: Focus },
  ];
  return (
    <div role="radiogroup" aria-label={t.panelModeLabel} className="flex flex-none gap-0.5 rounded-xl bg-ink/7 p-0.5">
      {options.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={mode === id}
          aria-label={label}
          title={label}
          onClick={() => onChange(id)}
          className={`press relative grid size-9 place-items-center rounded-[10px] ${mode === id ? "bg-surface text-accent-ink shadow-xs" : "text-ink/60"}`}
        >
          <span aria-hidden="true" className="absolute -inset-0.5" />
          <Icon size={18} strokeWidth={2} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}
