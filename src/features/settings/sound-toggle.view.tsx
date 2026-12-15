import { useSyncExternalStore } from "react";
import { useI18n } from "@shared/i18n.context";
import { assetUrl } from "@shared/asset-url";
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
      <img src={assetUrl("assets/icon-sound.png")} alt="" aria-hidden="true" className={muted ? "opacity-40" : ""} />
      {muted && <span aria-hidden="true" className="ico-slash" />}
    </button>
  );
}
