import { useSyncExternalStore } from "react";
import { useI18n } from "@shared/i18n.context";
import { Volume2, VolumeX } from "lucide-react";
import { sfx } from "./sfx.engine";

export function SoundToggle() {
  const { t } = useI18n();
  const muted = useSyncExternalStore(sfx.subscribe, sfx.isMuted, () => false);
  const label = muted ? t.soundOff : t.soundOn;

  return (
    <button
      type="button"
      data-sfx="off"
      className="ico-btn"
      aria-pressed={!muted}
      aria-label={label}
      title={label}
      onClick={() => {
        sfx.setMuted(!muted);
        if (muted) sfx.play("tap");
      }}
    >
      {muted ? <VolumeX size={20} strokeWidth={2} aria-hidden="true" /> : <Volume2 size={20} strokeWidth={2} aria-hidden="true" />}
    </button>
  );
}
