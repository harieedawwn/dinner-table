import { useEffect } from "react";
import { ChefHat } from "lucide-react";
import { LangSwitchButton, useI18n } from "@shared/i18n.context";
import type { AppRoute } from "@shared/router";
import { assetUrl } from "@shared/asset-url";
import { SAMPLE_TABLE_ID } from "@contracts/sample-lessons";
import { InAppBanner } from "./inapp-banner.view";
import { SoundToggle } from "./sound-toggle.view";
import { ThemePicker } from "./theme-picker.view";
import { sfx } from "./sfx.engine";

interface AppHeaderProps {
  route: AppRoute;
  /** Lesson title; shown instead of the app name on the lesson screen. */
  title?: string;
  /** New PWA build is waiting. */
  needRefresh: boolean;
  onApplyAppUpdate: () => void;
  /** A newer version of this lesson arrived from Firestore. */
  hasContentUpdate?: boolean;
  onApplyContentUpdate?: () => void;
}

/** Thin header: logo, title, language, theme, sound, editor, and a one-tap update only when there is one. */
export function AppHeader({ route, title, needRefresh, onApplyAppUpdate, hasContentUpdate = false, onApplyContentUpdate }: AppHeaderProps) {
  const { t } = useI18n();
  const showUpdate = hasContentUpdate || needRefresh;

  useEffect(() => {
    if (showUpdate) sfx.play("ready");
  }, [showUpdate]);

  const chefHref =
    route.name === "table" && route.id !== SAMPLE_TABLE_ID ? `#/chef/${encodeURIComponent(route.id)}` : "#/chef";

  const applyUpdate = () => {
    if (hasContentUpdate && onApplyContentUpdate) onApplyContentUpdate();
    else onApplyAppUpdate();
  };

  return (
    <header className="z-30 flex-none border-b border-ink/8 bg-canvas pt-[env(safe-area-inset-top)]">
      <InAppBanner />
      <div className="flex h-[var(--hdr)] items-center gap-2 pl-[max(12px,env(safe-area-inset-left))] pr-[max(12px,env(safe-area-inset-right))]">
        <a href="#/" className="press relative flex min-w-0 items-center gap-2" aria-label={t.navHome}>
          <img src={assetUrl("icons/favicon-64.png")} alt="" aria-hidden="true" className="size-7 flex-none rounded-lg object-contain" />
          <span className={`text-[15px] font-semibold tracking-tight ${title ? "hidden sm:inline" : ""}`}>{t.appName}</span>
        </a>
        {title && (
          <>
            <span aria-hidden="true" className="hidden h-5 w-px flex-none bg-ink/15 sm:block" />
            <h1 className="min-w-0 flex-1 truncate text-[15px] font-semibold">{title}</h1>
          </>
        )}
        {!title && <span className="flex-1" />}

        <div className="flex flex-none items-center gap-1.5">
          <LangSwitchButton />
          <ThemePicker />
          <SoundToggle />
          <a
            href={chefHref}
            className="ico-btn"
            aria-label={t.navEditor}
            title={t.navEditor}
            data-active={route.name === "chef"}
          >
            <ChefHat size={20} strokeWidth={2} aria-hidden="true" />
          </a>
          {showUpdate && (
            <button
              type="button"
              data-sfx="off"
              onClick={applyUpdate}
              title={hasContentUpdate ? t.contentUpdateBanner : t.appUpdateBanner}
              className="pop-in press relative flex h-9 flex-none items-center gap-1.5 rounded-xl bg-accent-solid pl-1.5 pr-2.5 text-xs font-semibold text-white"
            >
              <span aria-hidden="true" className="absolute -inset-y-1 inset-x-0" />
              <span className="grid size-6 place-items-center rounded-lg bg-[#faf8f5]">
                <img src={assetUrl("assets/icon-update.png")} alt="" aria-hidden="true" className="size-[18px] object-contain" />
              </span>
              <span className="hidden min-[420px]:inline">{hasContentUpdate ? t.contentUpdateButton : t.appUpdateButton}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
