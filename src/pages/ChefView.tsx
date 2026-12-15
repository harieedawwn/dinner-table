import { useEffect, useRef, useState, type FormEvent } from "react";
import { jsonrepair } from "jsonrepair";
import { Check, Copy, ExternalLink } from "lucide-react";
import { useI18n } from "../i18n/I18nContext";
import { buildTableUrl } from "../router/hashRouter";
import {
  saveTable,
  useTableSubscription,
  type TablePayload,
} from "../services/tableStore";
import { assetUrl } from "../utils/assetUrl";

interface ChefViewProps {
  existingId?: string;
}

export function ChefView({ existingId }: ChefViewProps) {
  const { t } = useI18n();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const prefilledForIdRef = useRef<string | null>(null);

  const { activeTable } = useTableSubscription(existingId);

  const [isSaving, setIsSaving] = useState(false);
  const [savedUrl, setSavedUrl] = useState<string>("");
  const [savedHashHref, setSavedHashHref] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [showTruncatedWarning, setShowTruncatedWarning] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!existingId) {
      prefilledForIdRef.current = null;
      return;
    }
    if (
      activeTable &&
      textareaRef.current &&
      prefilledForIdRef.current !== activeTable.id
    ) {
      const { id: _id, updatedAt: _updatedAt, ...editablePayload } = activeTable;
      textareaRef.current.value = JSON.stringify(
        { ...editablePayload, _end: true },
        null,
        2
      );
      prefilledForIdRef.current = activeTable.id;
    }
  }, [existingId, activeTable]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setSavedUrl("");
    setSavedHashHref("");
    setShowTruncatedWarning(false);
    setCopied(false);

    const rawText = textareaRef.current?.value?.trim() ?? "";
    if (!rawText) {
      setErrorMessage(t.validationErrorTitle);
      return;
    }

    let parsed: unknown;
    try {
      const strippedFence = rawText
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/i, "");
      const repaired = jsonrepair(strippedFence);
      parsed = JSON.parse(repaired);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? `${t.validationErrorTitle}: ${err.message}`
          : t.validationErrorTitle
      );
      return;
    }

    if (
      typeof parsed !== "object" ||
      parsed === null ||
      typeof (parsed as TablePayload).title !== "string" ||
      !(parsed as TablePayload).title.trim() ||
      !Array.isArray((parsed as TablePayload).videos) ||
      (parsed as TablePayload).videos.length === 0
    ) {
      setErrorMessage(t.validationErrorTitle);
      return;
    }

    const payload = parsed as TablePayload;
    if (payload._end !== true) {
      setShowTruncatedWarning(true);
    }

    setIsSaving(true);
    try {
      const savedDoc = await saveTable(payload, existingId);
      setSavedUrl(buildTableUrl(savedDoc.id));
      setSavedHashHref(`#/t/${encodeURIComponent(savedDoc.id)}`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : t.validationErrorTitle
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopy = async () => {
    if (!savedUrl) return;
    try {
      await navigator.clipboard.writeText(savedUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API fallback ignored if denied
    }
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold text-[#1E1E22]">{t.editorTitle}</h1>
        {existingId && (
          <span className="rounded-full bg-[#D96B43]/12 px-3 py-1 text-xs font-medium text-[#D96B43]">
            {t.editExistingHint}
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-2xl border border-black/10 bg-white p-4 shadow-2xs">
          <label
            htmlFor="chef-json"
            className="mb-2 block text-xs font-semibold tracking-wide text-[#1E1E22]/75 uppercase"
          >
            {t.jsonLabel}
          </label>
          <textarea
            id="chef-json"
            ref={textareaRef}
            rows={14}
            placeholder={t.jsonPlaceholder}
            spellCheck={false}
            className="w-full rounded-xl border border-black/12 bg-[#FAF8F5] p-3.5 font-mono text-xs leading-relaxed text-[#1E1E22] outline-none transition focus:border-[#D96B43] focus:bg-white focus:ring-2 focus:ring-[#D96B43]/20"
          />
        </div>

        <div className="sticky bottom-3 z-20 flex justify-end">
          <button
            id="chef-submit"
            type="submit"
            disabled={isSaving}
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#D96B43] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {isSaving ? t.savingStatus : t.saveAndGenerateLink}
          </button>
        </div>
      </form>

      <div
        id="chef-status"
        role="status"
        aria-live="polite"
        className="mt-5 space-y-3"
      >
        {showTruncatedWarning && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
            {t.truncatedJsonWarning}
          </div>
        )}

        {errorMessage && (
          <div className="rounded-xl border border-red-500/30 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
            {errorMessage}
          </div>
        )}

        {savedUrl && (
          <div className="flex flex-col gap-3 rounded-2xl border border-black/10 bg-white p-4 shadow-2xs sm:flex-row sm:items-center">
            <img
              src={assetUrl("assets/chef-serving.png")}
              alt=""
              aria-hidden="true"
              className="h-14 w-14 shrink-0 object-contain"
            />
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-sm font-semibold text-[#1E1E22]">
                {t.saveSuccessTitle}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  id="chef-result-url"
                  type="text"
                  readOnly
                  value={savedUrl}
                  aria-label={t.saveSuccessTitle}
                  className="min-h-9 min-w-0 flex-1 rounded-lg border border-black/12 bg-[#FAF8F5] px-3 py-1.5 font-mono text-xs text-[#1E1E22]"
                />
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-black/12 bg-white px-3 py-1.5 text-xs font-semibold text-[#1E1E22] transition hover:border-[#D96B43]/50 cursor-pointer"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copied ? t.copied : t.copyLink}</span>
                </button>
                <a
                  href={savedHashHref}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#D96B43] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:opacity-95"
                >
                  <span>{t.openLesson}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
