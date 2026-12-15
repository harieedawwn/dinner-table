import { LangSwitchButton, useI18n } from "../i18n/I18nContext";
import type { AppRoute } from "../router/hashRouter";
import { assetUrl } from "../utils/assetUrl";

interface AppHeaderProps {
  route: AppRoute;
  needRefresh: boolean;
  onApplyAppUpdate: () => void;
}

export function AppHeader({
  route,
  needRefresh,
  onApplyAppUpdate,
}: AppHeaderProps) {
  const { t } = useI18n();

  return (
    <header className="sticky top-0 z-30 border-b border-black/8 bg-[#FAF8F5]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
        <a
          href="#/"
          className="inline-flex items-center gap-2.5 text-base font-semibold tracking-tight text-[#1E1E22] hover:opacity-85"
        >
          <img
            src={assetUrl("icons/favicon-64.png")}
            alt={t.appName}
            className="h-7 w-7 rounded-lg object-contain"
          />
          <span>{t.appName}</span>
        </a>

        <nav className="flex items-center gap-2">
          {needRefresh && (
            <button
              type="button"
              onClick={onApplyAppUpdate}
              title={t.appUpdateBanner}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#D96B43] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:opacity-95 cursor-pointer"
            >
              <img
                src={assetUrl("assets/icon-update.png")}
                alt=""
                aria-hidden="true"
                className="h-4 w-4 object-contain"
              />
              <span className="hidden sm:inline">{t.appUpdateBanner}</span>
              <span className="underline underline-offset-2">
                {t.appUpdateButton}
              </span>
            </button>
          )}

          <a
            href="#/"
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
              route.name === "home"
                ? "bg-black/8 text-[#1E1E22]"
                : "text-[#1E1E22]/70 hover:bg-black/5 hover:text-[#1E1E22]"
            }`}
          >
            {t.navHome}
          </a>

          <a
            href={
              route.name === "table"
                ? `#/chef/${encodeURIComponent(route.id)}`
                : "#/chef"
            }
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
              route.name === "chef"
                ? "bg-black/8 text-[#1E1E22]"
                : "text-[#1E1E22]/70 hover:bg-black/5 hover:text-[#1E1E22]"
            }`}
          >
            <img
              src={assetUrl("assets/icon-chef.png")}
              alt=""
              aria-hidden="true"
              className="h-4 w-4 object-contain"
            />
            <span>{t.navEditor}</span>
          </a>

          <LangSwitchButton />
        </nav>
      </div>
    </header>
  );
}
