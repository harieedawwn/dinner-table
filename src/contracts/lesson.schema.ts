import { jsonrepair } from "jsonrepair";
import { z } from "zod";
import type {
  LessonVideoItem,
  TablePayload,
} from "@shared/table.store";

const YT_ID = /^[A-Za-z0-9_-]{11}$/;

/** Extracts an 11-char YouTube ID from watch?v=, youtu.be/, shorts/, embed/ links or a bare ID. */
export function extractVideoId(input: string): string | null {
  const s = input.trim();
  if (YT_ID.test(s)) return s;
  const m =
    s.match(/[?&]v=([A-Za-z0-9_-]{11})/) ||
    s.match(/youtu\.be\/([A-Za-z0-9_-]{11})/) ||
    s.match(/\/(?:shorts|embed|live|v)\/([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

/** Parses seconds (`195`, `"195"`) or `"MM:SS"` / `"HH:MM:SS"` (fractions allowed) into seconds. */
export function parseTime(input: unknown): number | null {
  if (typeof input === "number") {
    return Number.isFinite(input) && input >= 0 ? input : null;
  }
  if (typeof input !== "string") return null;
  const parts = input.trim().split(":");
  if (parts.length < 1 || parts.length > 3) return null;
  let total = 0;
  for (const part of parts) {
    if (!/^\d+(\.\d+)?$/.test(part.trim())) return null;
    total = total * 60 + Number(part);
  }
  return total;
}

const timeSchema = z.union([z.number(), z.string()]).transform((val, ctx) => {
  const t = parseTime(val);
  if (t === null) {
    ctx.addIssue({ code: "custom", message: `invalid time: ${String(val)}` });
    return z.NEVER;
  }
  return t;
});

const videoRefSchema = z.string().transform((val) => extractVideoId(val) ?? val.trim());

const videoSchema = z
  .union([
    z.string(),
    z.object({
      url: z.string().optional(),
      id: z.string().optional(),
      videoId: z.string().optional(),
      title: z.string().optional(),
    }),
  ])
  .transform((val, ctx): LessonVideoItem => {
    const obj = typeof val === "string" ? { url: val } : val;
    const source = obj.videoId ?? obj.url ?? obj.id ?? "";
    const videoId = extractVideoId(source) ?? extractVideoId(obj.id ?? "");
    if (!videoId) {
      ctx.addIssue({ code: "custom", message: `no YouTube ID found in "${source}"` });
      return z.NEVER;
    }
    // Keep the author's own id ("v1", "v2"…); parseLessonText fills a `v{n}` fallback when absent.
    const item: LessonVideoItem = {
      id: obj.id?.trim() ?? "",
      videoId,
      url: `https://www.youtube.com/watch?v=${videoId}`,
    };
    if (obj.title) item.title = obj.title;
    return item;
  });

const skipSchema = z
  .object({ v: videoRefSchema, start: timeSchema, end: timeSchema, reason: z.string().optional() })
  .refine((s) => s.end > s.start, { message: "end must be greater than start", path: ["end"] });

const noteSchema = z.object({
  v: videoRefSchema,
  at: timeSchema,
  duration: z.number().positive().default(8),
  pause: z.boolean().default(false),
  md: z.string().min(1),
});

const optTime = timeSchema.nullish().transform((v) => v ?? undefined);
const optVideo = videoRefSchema.nullish().transform((v) => v ?? undefined);

const refSchema = z.object({
  v: optVideo,
  at: optTime,
  title: z.string().min(1),
  summary: z.string(),
  url: z.string().url(),
});

const quizSchema = z
  .object({
    v: optVideo,
    at: optTime,
    q: z.string().min(1),
    options: z.array(z.string()).min(2),
    answer: z.number().int().min(0),
    explain: z.string().optional(),
  })
  .refine((q) => q.answer < q.options.length, {
    message: "answer index out of range",
    path: ["answer"],
  });

export interface LessonIssue {
  /** Dotted path such as `notes[2].at`. */
  path: string;
  message: string;
}

export interface LessonParseResult {
  ok: boolean;
  lesson?: TablePayload;
  errors: LessonIssue[];
  /** True when `_end: true` is missing (likely truncated JSON). */
  truncated: boolean;
}

function fail(path: string, message: string, truncated = false): LessonParseResult {
  return { ok: false, errors: [{ path, message }], truncated };
}

function collect<S extends z.ZodTypeAny>(
  key: string,
  raw: unknown,
  schema: S,
  errors: LessonIssue[]
): z.output<S>[] {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) {
    errors.push({ path: key, message: "must be an array" });
    return [];
  }
  const out: z.output<S>[] = [];
  raw.forEach((item, i) => {
    const res = schema.safeParse(item);
    if (res.success) {
      out.push(res.data);
    } else {
      for (const issue of res.error.issues) {
        const sub = issue.path.length ? `.${issue.path.join(".")}` : "";
        errors.push({ path: `${key}[${i}]${sub}`, message: issue.message });
      }
    }
  });
  return out;
}

/** Pipeline: jsonrepair → JSON.parse → per-item zod.safeParse (+ `_end` check). */
export function parseLessonText(rawText: string): LessonParseResult {
  const stripped = rawText
    .trim()
    .replace(/^```[a-zA-Z]*\s*/, "")
    .replace(/\s*```\s*$/, "");
  if (!stripped) return fail("(root)", "empty input");

  let data: unknown;
  try {
    data = JSON.parse(jsonrepair(stripped));
  } catch (err) {
    return fail("(root)", err instanceof Error ? err.message : "invalid JSON");
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return fail("(root)", "must be a JSON object");
  }

  const obj = data as Record<string, unknown>;
  const truncated = obj._end !== true;
  const errors: LessonIssue[] = [];

  const title = typeof obj.title === "string" ? obj.title.trim() : "";
  if (!title) errors.push({ path: "title", message: "required non-empty string" });

  const videos = collect("videos", obj.videos, videoSchema, errors);
  if (videos.length === 0) {
    errors.push({ path: "videos", message: "at least one valid video is required" });
  }

  const lesson: TablePayload = {
    title,
    videos: videos.map((v, i) => (v.id ? v : { ...v, id: `v${i + 1}` })),
    skips: collect("skips", obj.skips, skipSchema, errors),
    notes: collect("notes", obj.notes, noteSchema, errors),
    refs: collect("refs", obj.refs, refSchema, errors),
    quizzes: collect("quizzes", obj.quizzes, quizSchema, errors),
    _end: true,
  };

  const fatal = !title || videos.length === 0;
  return { ok: !fatal, lesson: fatal ? undefined : lesson, errors, truncated };
}
