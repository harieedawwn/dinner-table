import aiManualContent from "../../AI_MANUAL.md?raw";

/** Triggers a download of the canonical AI_MANUAL.md bundled from the repo root. */
export function downloadAiManual(): void {
  const blob = new Blob([aiManualContent], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "AI_MANUAL.md";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Copies the full AI_MANUAL.md text to clipboard, with a textarea fallback for restricted WebViews. */
export async function copyAiManual(): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(aiManualContent);
      return true;
    }
  } catch {
    // Clipboard API may be blocked in in-app browsers; fall back to execCommand below.
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = aiManualContent;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    ta.style.pointerEvents = "none";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}
