import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import { parseLessonText, type LessonIssue } from "@contracts/lesson.schema";
import { ChefManual } from "@features/chef/chef-manual.view";
import { useI18n } from "@shared/i18n.context";
import { buildTableUrl } from "@shared/router";
import {
  saveTable,
  useTableSubscription,
  type TablePayload,
} from "@shared/table.store";
import { assetUrl } from "@shared/asset-url";

interface ChefViewProps {
  existingId?: string;
}

type ChefTab = "json" | "manual";

export function ChefView({ existingId }: ChefViewProps) {
  const { t } = useI18n();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const prefilledForIdRef = useRef<string | null>(null);
  const { activeTable } = useTableSubscription(existingId);

  const [tab, setTab] = useState<ChefTab>("json");
  const [isSaving, setIsSaving] = useState(false);
  const [savedUrl, setSavedUrl] = useState("");
  const [savedHashHref, setSavedHashHref] = useState("");
  const [issues, setIssues] = useState<LessonIssue[]>([]);
  const [fatalError, setFatalError] = useState("");
  const [truncated, setTruncated] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!existingId) {
      prefilledForIdRef.current = null;
      return;
    }
    if (
      tab === "json" &&
      activeTable &&
      textareaRef.current &&
      prefilledForIdRef.current !== activeTable.id
    ) {
      const { id: _id, updatedAt: _updatedAt, ...editable } = activeTable;
      textareaRef.current.value = JSON.stringify({ ...editable, _end: true }, null, 2);
      prefilledForIdRef.current = activeTable.id;
    }
  }, [existingId, activeTable, tab]);

  const resetStatus = () => {
    setFatalError("");
    setIssues([]);
    setSavedUrl("");
    setSavedHashHref("");
    setTruncated(false);
    setCopied(false);
  };

  const persist = async (payload: TablePayload) => {
    setIsSaving(true);
    try {
      const saved = await saveTable(payload, existingId);
      setSavedUrl(buildTableUrl(saved.id));
      setSavedHashHref(`#/t/${encodeURIComponent(saved.id)}`);
    } catch (err) {
      setFatalError(err instanceof Error ? err.message : t.validationErrorTitle);
    } finally {
      setIsSaving(false);
    }
  };

  /** Runs the 3-layer pipeline (jsonrepair → JSON.parse → zod) then saves valid content. */
  const submitRawText = async (rawText: string, checkEnd: boolean) => {
    resetStatus();
    const result = parseLessonText(rawText);
    setIssues(result.errors);
    if (checkEnd && result.truncated) setTruncated(true);
    if (!result.ok || !result.lesson) {
      setFatalError(t.validationErrorTitle);
      return;
    }
    await persist(result.lesson);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitRawText(textareaRef.current?.value ?? "", true);
  };

  const handleCopy = async () => {
    if (!savedUrl) return;
    try {
      await navigator.clipboard.writeText(savedUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be denied; the URL stays selectable in the input.
    }
  };

  const tabClass = (active: boolean) =>
    `rounded-xl px-4 py-2 text-sm font-medium cursor-pointer transition ${
      active ? "bg-white text-[#1E1E22] shadow-2xs" : "text-[#1E1E22]/65"
    }`;

  return (
    <main className="mx-auto max-w-3xl px-4 pt-8 pb-24">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold text-[#1E1E22]">{t.editorTitle}</h1>
        {existingId && (
          <span className="rounded-full bg-[#D96B43]/12 px-3 py-1 text-xs font-medium text-[#D96B43]">
            {t.editExistingHint}
          </span>
        )}
      </div>

      <div role="tablist" className="mb-4 inline-flex gap-1 rounded-2xl bg-[#FAF8F5] p-1.5 ring-1 ring-black/8">
        <button type="button" role="tab" aria-selected={tab === "json"} onClick={() => setTab("json")} className={tabClass(tab === "json")}>
          {t.editorTabJson}
        </button>
        <button type="button" role="tab" aria-selected={tab === "manual"} onClick={() => setTab("manual")} className={tabClass(tab === "manual")}>
          {t.editorTabManual}
        </button>
      </div>

      {tab === "json" ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-2xl border border-black/10 bg-white p-4 shadow-2xs">
            <label
              htmlFor="chef-json"
              className="mb-2 block text-xs font-semibold tracking-wide text-[#1E1E22]/75 uppercase"
            >
              {t.jsonLabel}
            </label>
            {/* Uncontrolled on purpose: AI agents fill() it in one shot. */}
            <textarea
              id="chef-json"
              ref={textareaRef}
              name="chef-json"
              spellCheck={false}
              placeholder={t.jsonPlaceholder}
              className="block h-80 w-full resize-y rounded-xl border border-black/12 bg-[#FAF8F5] p-3 font-mono text-xs text-[#1E1E22] outline-none focus:border-[#D96B43]"
            />
          </div>
          <div className="fixed inset-x-0 bottom-0 z-20 border-t border-black/10 bg-[#FAF8F5]/95 p-3 backdrop-blur">
            <div className="mx-auto max-w-3xl">
              <button
                id="chef-submit"
                type="submit"
                disabled={isSaving}
                className="min-h-11 w-full cursor-pointer rounded-xl bg-[#D96B43] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {isSaving ? t.savingStatus : t.saveAndGenerateLink}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <ChefManual
          key={activeTable?.id ?? "new"}
          initial={existingId ? activeTable : null}
          isSaving={isSaving}
          onSubmitRaw={(raw) => void submitRawText(raw, false)}
        />
      )}

      <div id="chef-status" role="status" aria-live="polite" className="mt-5 space-y-3">
        {truncated && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
            {t.truncatedJsonWarning}
          </div>
        )}

        {fatalError && (
          <div className="rounded-xl border border-red-500/30 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
            {fatalError}
          </div>
        )}

        {issues.length > 0 && (
          <div className="rounded-xl border border-red-500/30 bg-red-50 px-4 py-3 text-xs text-red-800">
            <p className="mb-1 font-semibold">
              {savedUrl ? t.savedWithIssues : t.parseIssuesTitle}
            </p>
            <ul className="list-disc space-y-0.5 pl-4 font-mono">
              {issues.map((issue, i) => (
                <li key={`${issue.path}-${i}`}>
                  {issue.path}: {issue.message}
                </li>
              ))}
            </ul>
          </div>
        )}

        {savedUrl && (
          <div className="flex flex-col gap-3 rounded-2xl border border-black/10 bg-white p-4 shadow-2xs sm:flex-row sm:items-center">
            <img src={assetUrl("assets/chef-serving.png")} alt="" aria-hidden="true" className="h-14 w-14 shrink-0 object-contain" />
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-sm font-semibold text-[#1E1E22]">{t.saveSuccessTitle}</p>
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
                  className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-black/12 bg-white px-3 py-1.5 text-xs font-semibold text-[#1E1E22]"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? t.copied : t.copyLink}</span>
                </button>
                <a
                  href={savedHashHref}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#D96B43] px-3.5 py-1.5 text-xs font-semibold text-white"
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
