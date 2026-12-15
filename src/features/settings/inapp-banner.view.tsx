import { useState } from "react";
import { X } from "lucide-react";
import { useI18n } from "@shared/i18n.context";

const DISMISS_KEY = "dinner-table:inapp-hint-dismissed";
const IN_APP_UA = /Zalo|FBAN|FBAV/i;

function shouldShow(): boolean {
  if (typeof navigator === "undefined" || !IN_APP_UA.test(navigator.userAgent)) return false;
  try {
    return window.sessionStorage.getItem(DISMISS_KEY) !== "1";
  } catch {
    return true;
  }
}

/** One slim line inside Zalo / Facebook WebViews. No tutorial, just the nudge. */
export function InAppBanner() {
  const { t } = useI18n();
  const [visible, setVisible] = useState(shouldShow);
  if (!visible) return null;

  return (
    <div role="note" className="flex items-center gap-2 bg-accent/14 px-3 py-1 text-xs leading-snug text-ink">
      <span className="min-w-0 flex-1">{t.inAppBrowserHint}</span>
      <button
        type="button"
        aria-label={t.closeLabel}
        className="press relative grid size-7 flex-none place-items-center rounded-lg"
        onClick={() => {
          setVisible(false);
          try {
            window.sessionStorage.setItem(DISMISS_KEY, "1");
          } catch {
            // Ignore storage errors in restricted WebViews.
          }
        }}
      >
        <span aria-hidden="true" className="absolute -inset-2" />
        <X className="size-4" />
      </button>
    </div>
  );
}
