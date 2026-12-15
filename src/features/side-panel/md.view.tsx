import { memo, useMemo } from "react";
import { renderMarkdown } from "@shared/markdown";

/** Markdown + KaTeX, sanitised in renderMarkdown (raw HTML escaped). */
export const Markdown = memo(function Markdown({ md, inline = false, className = "" }: { md: string; inline?: boolean; className?: string }) {
  const html = useMemo(() => renderMarkdown(md, inline), [md, inline]);
  return <div className={`md ${inline ? "md-inline" : ""} ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
});
