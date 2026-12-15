import { useRef } from "react";
import { useI18n } from "@shared/i18n.context";
import { assetUrl } from "@shared/asset-url";
import { usePresence } from "@shared/use-presence.hook";
import type { SkipEvent } from "./player-controller";

interface UnskipToastProps {
  event: SkipEvent | null;
  /** CSS length above the bottom edge (clears the controls when they are overlaid). */
  bottom: string;
  onUnskip: (ev: SkipEvent) => void;
}

/** 5 s toast: spring-in, thin countdown bar (CSS-driven, restarts per skip), one-tap "watch anyway". */
export function UnskipToast({ event, bottom, onUnskip }: UnskipToastProps) {
  const { t } = useI18n();
  const last = useRef<SkipEvent | null>(null);
  if (event) last.current = event;
  const { mounted, state } = usePresence(event !== null, 180);
  const ev = event ?? last.current;
  if (!mounted || !ev) return null;

  return (
    <div
      key={ev.id}
      role="status"
      aria-live="polite"
      className={`glass pointer-events-auto absolute left-[max(12px,env(safe-area-inset-left))] right-[max(12px,env(safe-area-inset-right))] flex max-w-sm items-center gap-2.5 rounded-2xl py-2 pl-2 pr-2.5 text-xs shadow-lg transition-[bottom] ${
        state === "in" ? "pop-in" : "pop-out"
      }`}
      style={{ bottom }}
    >
      <span className="grid size-9 flex-none place-items-center rounded-xl bg-[#faf8f5]">
        <img src={assetUrl("assets/icon-unskip.png")} alt="" aria-hidden="true" className="size-6 object-contain" />
      </span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate font-semibold">{t.unskipToast}</span>
        {ev.reason && (
          <span className="block truncate text-white/70">
            {t.skipReasonPrefix} {ev.reason}
          </span>
        )}
      </span>
      <button
        type="button"
        data-sfx="off"
        onClick={() => onUnskip(ev)}
        className="press relative min-h-11 flex-none rounded-xl bg-accent-solid px-3.5 text-xs font-semibold text-white"
      >
        {t.unskipAction}
      </button>
      <span aria-hidden="true" className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-white/10">
        <span className="countdown absolute inset-0 rounded-full bg-accent" />
      </span>
    </div>
  );
}
