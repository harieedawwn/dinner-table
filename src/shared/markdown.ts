import { Marked } from "marked";
import katex from "katex";
import "katex/dist/katex.min.css";

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Lesson text may come from any AI or link: raw HTML is escaped, links are http(s)/mailto only. */
const md = new Marked({
  gfm: true,
  breaks: true,
  renderer: {
    html: ({ text }) => escapeHtml(text),
    link({ href, title, tokens }) {
      const inner = this.parser.parseInline(tokens);
      if (!/^(https?:|mailto:)/i.test(href)) return inner;
      const t = title ? ` title="${escapeHtml(title)}"` : "";
      return `<a href="${escapeHtml(href)}"${t} target="_blank" rel="noopener noreferrer">${inner}</a>`;
    },
    image: ({ text }) => escapeHtml(text),
  },
});

const MATH_PATTERNS: { re: RegExp; display: boolean }[] = [
  { re: /\$\$([\s\S]+?)\$\$/g, display: true },
  { re: /\\\[([\s\S]+?)\\\]/g, display: true },
  { re: /\\\(([\s\S]+?)\\\)/g, display: false },
  { re: /(?<![\\$\w])\$(?!\s)([^$\n]+?)(?<!\s)\$(?![\w$])/g, display: false },
];

function renderMath(tex: string, display: boolean): string {
  try {
    return katex.renderToString(tex.trim(), { displayMode: display, throwOnError: false, trust: false, output: "html" });
  } catch {
    return escapeHtml(tex);
  }
}

/** Markdown + KaTeX to safe HTML. `inline` drops the wrapping paragraph (for pills and chips). */
export function renderMarkdown(source: string, inline = false): string {
  const math: string[] = [];
  let text = source;
  for (const { re, display } of MATH_PATTERNS) {
    text = text.replace(re, (_m, tex: string) => {
      math.push(renderMath(tex, display));
      return `@@M${math.length - 1}@@`;
    });
  }
  const html = inline ? (md.parseInline(text) as string) : (md.parse(text) as string);
  return html.replace(/@@M(\d+)@@/g, (_m, i: string) => math[Number(i)] ?? "");
}
