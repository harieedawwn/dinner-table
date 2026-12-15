import { useCallback, useEffect, useState } from "react";

export type AppRoute =
  | { name: "home" }
  | { name: "table"; id: string }
  | { name: "chef"; id?: string };

/**
 * Parses `window.location.hash` safely, completely immune to query strings
 * like `?zarsrc=`, `?fbclid=`, or `?utm_*` before or after the `#`.
 */
export function parseHashRoute(rawHash: string): AppRoute {
  const withoutHash = rawHash.startsWith("#") ? rawHash.slice(1) : rawHash;
  const pathOnly = withoutHash.split("?")[0].trim();
  const normalized = pathOnly.replace(/\/+$/, "") || "/";

  if (normalized === "/" || normalized === "") {
    return { name: "home" };
  }

  const tableMatch = normalized.match(/^\/t\/([^/]+)$/);
  if (tableMatch && tableMatch[1]) {
    return { name: "table", id: decodeURIComponent(tableMatch[1]) };
  }

  if (normalized === "/chef") {
    return { name: "chef" };
  }

  const chefEditMatch = normalized.match(/^\/chef\/([^/]+)$/);
  if (chefEditMatch && chefEditMatch[1]) {
    return { name: "chef", id: decodeURIComponent(chefEditMatch[1]) };
  }

  return { name: "home" };
}

export function navigateToHash(hashPath: string): void {
  if (typeof window === "undefined") return;
  const clean = hashPath.startsWith("#")
    ? hashPath
    : hashPath.startsWith("/")
      ? `#${hashPath}`
      : `#/${hashPath}`;
  if (window.location.hash === clean) return;
  window.location.hash = clean;
}

export function buildTableUrl(id: string): string {
  if (typeof window === "undefined") return `#/t/${encodeURIComponent(id)}`;
  const baseUrl = `${window.location.origin}${import.meta.env.BASE_URL}`;
  const normalizedBase = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  return `${normalizedBase}#/t/${encodeURIComponent(id)}`;
}

/**
 * Extracts a lesson ID from either a full share link (including Zalo/FB tracking params),
 * a hash path (`#/t/<id>`), or a raw ID string.
 */
export function extractTableIdFromInput(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  // Link anywhere in the text (Gemini / Zalo often wrap it in a sentence); tracking params after the ID are cut off.
  const hashMatch = trimmed.match(/#\/t\/([^/?&#\s]+)/);
  if (hashMatch && hashMatch[1]) {
    return decodeURIComponent(hashMatch[1]);
  }

  const pathMatch = trimmed.match(/^(?:\/)?t\/([^/?&#\s]+)$/);
  if (pathMatch && pathMatch[1]) {
    return decodeURIComponent(pathMatch[1]);
  }

  // A bare ID, possibly glued to tracking params: `abc123?zarsrc=30`.
  const bare = trimmed.split(/[?&#]/)[0] ?? "";
  if (/^[A-Za-z0-9_-]{4,64}$/.test(bare)) {
    return bare;
  }

  return null;
}

export function useHashRoute(): {
  route: AppRoute;
  navigate: (hashPath: string) => void;
} {
  const [route, setRoute] = useState<AppRoute>(() =>
    parseHashRoute(typeof window !== "undefined" ? window.location.hash : "")
  );

  useEffect(() => {
    const handleHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
    };
    window.addEventListener("hashchange", handleHashChange);
    return () => {
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, []);

  const navigate = useCallback((hashPath: string) => {
    navigateToHash(hashPath);
  }, []);

  return { route, navigate };
}
