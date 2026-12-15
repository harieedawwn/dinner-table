import { memo, useMemo } from "react";
import { Marked, type Tokens, type TokenizerAndRendererExtension } from "marked";
import katex from "katex";
// Chemistry (\ce{...}) and physical units (\pu{...}) register themselves on the shared katex instance.
import "katex/contrib/mhchem";
import "katex/dist/katex.min.css";

/**
 * One renderer for ALL lesson text (notes, refs, quizzes, pop-ups, Focus Stage):
 * Markdown (marked) + KaTeX + mhchem, tolerant of whatever an AI pastes in.
 * Math is lifted out before Markdown runs, so `_`, `*` and `\` inside formulas are never mangled,
 * and it never throws: a formula that cannot be parsed degrades to plain monospace text, never red errors.
 */

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const IMAGE_EXT = /\.(?:png|jpe?g|gif|webp|avif|svg)(?:[?#].*)?$/i;
const isHttp = (href: string) => /^https?:\/\//i.test(href);

const imgTag = (src: string, alt: string) =>
  `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer">`;

/** ==highlighted text== */
const highlightExt: TokenizerAndRendererExtension = {
  name: "highlight",
  level: "inline",
  start: (src) => src.indexOf("=="),
  tokenizer(src) {
    const m = /^==(?=\S)([^\n]*?\S)==(?!=)/.exec(src);
    if (!m) return undefined;
    return { type: "highlight", raw: m[0], text: m[1], tokens: this.lexer.inlineTokens(m[1]) };
  },
  renderer(token) {
    return `<mark>${this.parser.parseInline((token as Tokens.Generic).tokens ?? [])}</mark>`;
  },
};

/** Lesson text may come from any AI or link: raw HTML is escaped, links are http(s)/mailto only. */
const md = new Marked({
  gfm: true,
  breaks: true,
  extensions: [highlightExt],
  renderer: {
    html: ({ text }) => escapeHtml(text),
    link({ href, title, text, tokens }) {
      if (isHttp(href) && IMAGE_EXT.test(href) && text === href) return imgTag(href, "");
      const inner = this.parser.parseInline(tokens);
      if (!/^(https?:|mailto:)/i.test(href)) return inner;
      const t = title ? ` title="${escapeHtml(title)}"` : "";
      return `<a href="${escapeHtml(href)}"${t} target="_blank" rel="noopener noreferrer">${inner}</a>`;
    },
    image: ({ href, text }) => (isHttp(href) ? imgTag(href, text) : escapeHtml(text)),
    /** `> text` is a callout; `> [!TIP] text` picks a colour (note, tip, warning, important). */
    blockquote({ tokens }) {
      let body = this.parser.parse(tokens);
      const m = /^<p>\s*\[!(\w+)\]\s*(?:<br\s*\/?>\s*)?/i.exec(body);
      let kind = "";
      if (m) {
        kind = ` data-kind="${escapeHtml(m[1].toLowerCase())}"`;
        body = body.replace(m[0], "<p>");
      }
      return `<blockquote class="callout"${kind}>${body}</blockquote>`;
    },
  },
});

// ───────────────────────── math ─────────────────────────

const MACROS = { "\\R": "\\mathbb{R}", "\\N": "\\mathbb{N}", "\\Z": "\\mathbb{Z}", "\\Q": "\\mathbb{Q}", "\\C": "\\mathbb{C}" };

/** JSON double-escaping leaves `\\frac` where `\frac` was meant: a `\\` glued to 2+ letters is never a line break. */
const repairTex = (tex: string) => tex.trim().replace(/\\\\(?=[A-Za-z]{2,})/g, "\\");

function renderMath(tex: string, display: boolean): string {
  const attempts = [...new Set([repairTex(tex), tex.trim()])];
  for (const t of attempts) {
    try {
      const html = katex.renderToString(t, {
        displayMode: display,
        throwOnError: false,
        strict: false,
        trust: false,
        output: "html",
        errorColor: "currentColor",
        macros: { ...MACROS },
      });
      if (!html.includes('class="katex-error"')) return html;
    } catch {
      // try the next variant
    }
  }
  return `<span class="math-raw">${escapeHtml(tex.trim())}</span>`;
}

const MATH_PATTERNS: { re: RegExp; display: boolean }[] = [
  { re: /\$\$([\s\S]+?)\$\$/g, display: true },
  { re: /\\\[([\s\S]+?)\\\]/g, display: true },
  { re: /\\\(([\s\S]+?)\\\)/g, display: false },
  { re: /(?<![\\$\w])\$(?!\s)([^$\n]+?)(?<!\s)\$(?![\w$])/g, display: false },
];

const OPEN = "";
const CLOSE = "";
const ESCAPED_DOLLAR = "";

/** Bare `\ce{...}` / `\pu{...}` written without `$`: balanced-brace scan, then render inline. */
function liftBareChem(text: string, push: (tex: string) => string): string {
  const re = /\\{1,2}(ce|pu)\{/g;
  let out = "";
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const open = m.index + m[0].length;
    let depth = 1;
    let j = open;
    while (j < text.length && depth > 0) {
      if (text[j] === "{") depth++;
      else if (text[j] === "}") depth--;
      j++;
    }
    if (depth > 0) continue;
    out += text.slice(last, m.index) + push(`\\${m[1]}{${text.slice(open, j - 1)}}`);
    last = j;
    re.lastIndex = j;
  }
  return out + text.slice(last);
}

/** Markdown + KaTeX to safe HTML. `inline` drops the wrapping paragraph (for pills, chips, options). */
export function renderRich(source: string, inline = false): string {
  const slots: string[] = [];
  const push = (html: string) => {
    slots.push(html);
    return `${OPEN}${slots.length - 1}${CLOSE}`;
  };
  const lift = (re: RegExp, display: boolean) => (s: string) =>
    s.replace(re, (_m, tex: string) => push(renderMath(tex, display)));

  let text = source.replace(/\\\$/g, ESCAPED_DOLLAR);
  text = lift(MATH_PATTERNS[0].re, true)(text);
  // Double-escaped delimiters (`\\(` `\\[`) only outside already-lifted `$$` blocks, where `\\[2pt]` is legit.
  text = text.replace(/\\\\([()[\]])/g, "\\$1");
  text = lift(MATH_PATTERNS[1].re, true)(text);
  text = lift(MATH_PATTERNS[2].re, false)(text);
  text = lift(MATH_PATTERNS[3].re, false)(text);
  text = liftBareChem(text, (tex) => push(renderMath(tex, false)));
  text = text.replace(/\\n(?![A-Za-z])/g, "\n");

  let html: string;
  try {
    html = inline ? (md.parseInline(text) as string) : (md.parse(text) as string);
  } catch {
    html = escapeHtml(text);
  }
  return html
    .replace(new RegExp(`${OPEN}(\\d+)${CLOSE}`, "g"), (_m, i: string) => slots[Number(i)] ?? "")
    .replaceAll(ESCAPED_DOLLAR, "$");
}

interface RichMathProps {
  md: string;
  inline?: boolean;
  className?: string;
}

/** The single component for every piece of lesson text. */
export const RichMath = memo(function RichMath({ md: source, inline = false, className = "" }: RichMathProps) {
  const html = useMemo(() => renderRich(source, inline), [source, inline]);
  const cls = `md ${inline ? "md-inline" : ""} ${className}`;
  return inline ? (
    <span className={cls} dangerouslySetInnerHTML={{ __html: html }} />
  ) : (
    <div className={cls} dangerouslySetInnerHTML={{ __html: html }} />
  );
});
