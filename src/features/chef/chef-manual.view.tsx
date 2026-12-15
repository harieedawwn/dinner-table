import { useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useI18n } from "@shared/i18n.context";
import type { TablePayload } from "@shared/table.store";
import type { UIStrings } from "@i18n/strings";

type Row = Record<string, string | boolean>;
type SectionKey = "videos" | "skips" | "notes" | "refs" | "quizzes";

interface FieldDef {
  key: string;
  label: keyof UIStrings;
  kind?: "text" | "area" | "check";
  required?: boolean;
}

interface SectionDef {
  key: SectionKey;
  title: keyof UIStrings;
  fields: FieldDef[];
  defaults?: Row;
}

const SECTIONS: SectionDef[] = [
  {
    key: "videos",
    title: "manualVideos",
    fields: [
      { key: "url", label: "fieldUrl", required: true },
      { key: "title", label: "fieldTitle" },
    ],
  },
  {
    key: "skips",
    title: "manualSkips",
    fields: [
      { key: "v", label: "fieldVideo", required: true },
      { key: "start", label: "fieldStart", required: true },
      { key: "end", label: "fieldEnd", required: true },
      { key: "reason", label: "fieldReason" },
    ],
  },
  {
    key: "notes",
    title: "manualNotes",
    defaults: { duration: "8", pause: false },
    fields: [
      { key: "v", label: "fieldVideo", required: true },
      { key: "at", label: "fieldAt", required: true },
      { key: "duration", label: "fieldDuration" },
      { key: "pause", label: "fieldPause", kind: "check" },
      { key: "md", label: "fieldMarkdown", kind: "area", required: true },
    ],
  },
  {
    key: "refs",
    title: "manualRefs",
    fields: [
      { key: "v", label: "fieldVideo" },
      { key: "at", label: "fieldAt" },
      { key: "title", label: "fieldTitle", required: true },
      { key: "summary", label: "fieldSummary" },
      { key: "url", label: "fieldWebUrl", required: true },
    ],
  },
  {
    key: "quizzes",
    title: "manualQuizzes",
    defaults: { answer: "0" },
    fields: [
      { key: "v", label: "fieldVideo" },
      { key: "at", label: "fieldAt" },
      { key: "q", label: "fieldQuestion", kind: "area", required: true },
      { key: "options", label: "fieldOptions", kind: "area", required: true },
      { key: "answer", label: "fieldAnswer" },
      { key: "explain", label: "fieldExplain" },
    ],
  },
];

type Draft = { title: string } & Record<SectionKey, Row[]>;

const str = (v: unknown): string => (v === undefined || v === null ? "" : String(v));

function toDraft(doc: TablePayload | null | undefined): Draft {
  const rows = (items: unknown[] | undefined): Row[] =>
    (items ?? []).map((item) => {
      const row: Row = {};
      for (const [k, v] of Object.entries(item as Record<string, unknown>)) {
        row[k] = typeof v === "boolean" ? v : Array.isArray(v) ? v.join("\n") : str(v);
      }
      return row;
    });
  return {
    title: doc?.title ?? "",
    videos: rows(doc?.videos),
    skips: rows(doc?.skips),
    notes: rows(doc?.notes),
    refs: rows(doc?.refs),
    quizzes: rows(doc?.quizzes),
  };
}

/** Builds the raw JSON handed to the same tolerant parser used by the Paste tab. */
function draftToRaw(draft: Draft): string {
  const clean = (row: Row): Record<string, unknown> => {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(row)) {
      if (typeof v === "boolean") out[k] = v;
      else if (v.trim() !== "") out[k] = v.trim();
    }
    if (typeof out.options === "string") out.options = out.options.split("\n").map((o) => o.trim()).filter(Boolean);
    if (out.answer !== undefined) out.answer = Number(out.answer);
    if (out.duration !== undefined) out.duration = Number(out.duration);
    return out;
  };
  return JSON.stringify({
    title: draft.title,
    videos: draft.videos.map((r) => clean(r).url ?? clean(r)).map((u, i) => {
      const title = str(draft.videos[i].title).trim();
      return title ? { url: u, title } : u;
    }),
    skips: draft.skips.map(clean),
    notes: draft.notes.map(clean),
    refs: draft.refs.map(clean),
    quizzes: draft.quizzes.map(clean),
    _end: true,
  });
}

interface ChefManualProps {
  initial: TablePayload | null | undefined;
  isSaving: boolean;
  onSubmitRaw: (raw: string) => void;
}

export function ChefManual({ initial, isSaving, onSubmitRaw }: ChefManualProps) {
  const { t } = useI18n();
  const [draft, setDraft] = useState<Draft>(() => toDraft(initial));

  const updateRow = (section: SectionKey, index: number, key: string, value: string | boolean) =>
    setDraft((d) => ({
      ...d,
      [section]: d[section].map((r, i) => (i === index ? { ...r, [key]: value } : r)),
    }));

  const addRow = (section: SectionDef) =>
    setDraft((d) => ({ ...d, [section.key]: [...d[section.key], { ...(section.defaults ?? {}) }] }));

  const removeRow = (section: SectionKey, index: number) =>
    setDraft((d) => ({ ...d, [section]: d[section].filter((_, i) => i !== index) }));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmitRaw(draftToRaw(draft));
  };

  const inputClass =
    "w-full rounded-lg border border-black/12 bg-[#FAF8F5] px-2.5 py-1.5 text-xs outline-none focus:border-[#D96B43]";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-2xl border border-black/10 bg-white p-4">
        <label htmlFor="manual-title" className="mb-1 block text-xs font-semibold text-[#1E1E22]/75">
          {t.fieldTitle}
        </label>
        <input
          id="manual-title"
          value={draft.title}
          onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
          className={inputClass}
        />
      </div>

      {SECTIONS.map((section) => (
        <fieldset key={section.key} className="space-y-2 rounded-2xl border border-black/10 bg-white p-4">
          <legend className="px-1 text-xs font-semibold tracking-wide text-[#1E1E22]/75 uppercase">
            {t[section.title]}
          </legend>
          {draft[section.key].map((row, i) => (
            <div key={i} className="grid gap-2 rounded-xl bg-[#FAF8F5] p-3 sm:grid-cols-2">
              {section.fields.map((f) => {
                const id = `m-${section.key}-${i}-${f.key}`;
                return (
                  <div key={f.key} className={f.kind === "area" ? "sm:col-span-2" : ""}>
                    <label htmlFor={id} className="mb-0.5 block text-[11px] font-medium text-[#1E1E22]/65">
                      {t[f.label]}
                    </label>
                    {f.kind === "area" ? (
                      <textarea id={id} rows={3} value={str(row[f.key])} onChange={(e) => updateRow(section.key, i, f.key, e.target.value)} className={inputClass} />
                    ) : f.kind === "check" ? (
                      <input id={id} type="checkbox" checked={row[f.key] === true} onChange={(e) => updateRow(section.key, i, f.key, e.target.checked)} />
                    ) : (
                      <input id={id} value={str(row[f.key])} onChange={(e) => updateRow(section.key, i, f.key, e.target.value)} className={inputClass} />
                    )}
                  </div>
                );
              })}
              <button
                type="button"
                onClick={() => removeRow(section.key, i)}
                aria-label={t.removeItem}
                className="inline-flex w-fit cursor-pointer items-center gap-1 text-xs font-medium text-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t.removeItem}
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => addRow(section)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-black/12 px-3 py-1.5 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            {t.addItem}
          </button>
        </fieldset>
      ))}

      <div className="sticky bottom-3 z-20 flex justify-end">
        <button
          id="chef-manual-submit"
          type="submit"
          disabled={isSaving}
          className="min-h-11 cursor-pointer rounded-xl bg-[#D96B43] px-6 py-2.5 text-sm font-semibold text-white shadow-sm disabled:opacity-60"
        >
          {isSaving ? t.savingStatus : t.saveAndGenerateLink}
        </button>
      </div>
    </form>
  );
}
