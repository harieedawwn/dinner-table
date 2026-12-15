import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { STRINGS, type Lang, type UIStrings } from "@i18n/strings";

const LANG_STORAGE_KEY = "dinner-table:lang";

function detectInitialLang(): Lang {
  if (typeof window === "undefined") return "vi";
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === "vi" || saved === "en") {
      return saved;
    }
  } catch {
    // Ignore storage access errors in private/restricted WebViews
  }

  const primaryLang =
    (typeof navigator !== "undefined" &&
      (navigator.languages?.[0] || navigator.language)) ||
    "vi";

  const detected: Lang = primaryLang.toLowerCase().startsWith("vi") ? "vi" : "en";

  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, detected);
  } catch {
    // Ignore storage write errors
  }

  return detected;
}

export interface I18nContextValue {
  lang: Lang;
  t: UIStrings;
  setLang: (next: Lang) => void;
  toggleLang: () => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detectInitialLang);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === "vi" ? "en" : "vi");
  }, [lang, setLang]);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      t: STRINGS[lang],
      setLang,
      toggleLang,
    }),
    [lang, setLang, toggleLang]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used within an I18nProvider");
  }
  return ctx;
}

export function LangSwitchButton({ className = "" }: { className?: string }) {
  const { lang, toggleLang } = useI18n();
  return (
    <button
      type="button"
      onClick={toggleLang}
      aria-label={`${STRINGS.vi.langToggleLabel} / ${STRINGS.en.langToggleLabel}`}
      className={`press relative inline-flex h-9 flex-none items-center gap-1 rounded-xl border border-ink/12 bg-surface px-2.5 text-xs font-semibold tracking-wide ${className}`}
    >
      <span aria-hidden="true" className="absolute -inset-y-1 inset-x-0" />
      <span className={lang === "vi" ? "text-accent-ink" : "opacity-50"}>{STRINGS.vi.langToggleLabel}</span>
      <span className="opacity-30">/</span>
      <span className={lang === "en" ? "text-accent-ink" : "opacity-50"}>{STRINGS.en.langToggleLabel}</span>
    </button>
  );
}
