import { useCallback, useEffect, useRef, useState } from "react";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { nanoid } from "nanoid";
import { db, ensureAnonymousAuth } from "../config/firebase";

export interface LessonVideoItem {
  id: string;
  url: string;
  videoId?: string;
  title?: string;
}

export interface LessonSkipItem {
  v: string;
  start: number | string;
  end: number | string;
  reason?: string;
}

export interface LessonNoteItem {
  v: string;
  at: number | string;
  duration?: number;
  pause?: boolean;
  md: string;
}

export interface LessonRefItem {
  v?: string;
  at?: number | string | null;
  title: string;
  summary: string;
  url: string;
}

export interface LessonQuizItem {
  v?: string;
  at?: number | string | null;
  q: string;
  options: string[];
  answer: number;
  explain?: string;
}

export interface TablePayload {
  title: string;
  videos: LessonVideoItem[];
  skips?: LessonSkipItem[];
  notes?: LessonNoteItem[];
  refs?: LessonRefItem[];
  quizzes?: LessonQuizItem[];
  _end?: boolean;
}

export interface TableDocument extends TablePayload {
  id: string;
  updatedAt: number;
}

export interface RecentTableEntry {
  id: string;
  title: string;
  openedAt: number;
  updatedAt?: number;
  videoCount?: number;
}

const TABLES_COLLECTION = "tables";
const RECENT_TABLES_KEY = "recentTables";
const RECENT_TABLES_EVENT = "dinner-table:recent-updated";
const MAX_RECENT_TABLES = 20;

function sanitizeForFirestore<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeForFirestore(item)) as unknown as T;
  }
  if (value !== null && typeof value === "object") {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        clean[k] = sanitizeForFirestore(v);
      }
    }
    return clean as T;
  }
  return value;
}

export function getRecentTables(): RecentTableEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_TABLES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is RecentTableEntry =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as RecentTableEntry).id === "string" &&
        typeof (item as RecentTableEntry).title === "string" &&
        typeof (item as RecentTableEntry).openedAt === "number"
    );
  } catch {
    return [];
  }
}

export function recordRecentTable(
  entry: Omit<RecentTableEntry, "openedAt"> & { openedAt?: number }
): RecentTableEntry[] {
  if (typeof window === "undefined") return [];
  const nextEntry: RecentTableEntry = {
    id: entry.id,
    title: entry.title,
    openedAt: entry.openedAt ?? Date.now(),
    updatedAt: entry.updatedAt,
    videoCount: entry.videoCount,
  };
  const current = getRecentTables().filter((item) => item.id !== nextEntry.id);
  const updated = [nextEntry, ...current].slice(0, MAX_RECENT_TABLES);
  try {
    window.localStorage.setItem(RECENT_TABLES_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event(RECENT_TABLES_EVENT));
  } catch {
    // Ignore quota/storage errors
  }
  return updated;
}

export function removeRecentTable(id: string): RecentTableEntry[] {
  if (typeof window === "undefined") return [];
  const updated = getRecentTables().filter((item) => item.id !== id);
  try {
    window.localStorage.setItem(RECENT_TABLES_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event(RECENT_TABLES_EVENT));
  } catch {
    // Ignore storage errors
  }
  return updated;
}

export function useRecentTables(): RecentTableEntry[] {
  const [items, setItems] = useState<RecentTableEntry[]>(getRecentTables);

  useEffect(() => {
    const sync = () => setItems(getRecentTables());
    window.addEventListener(RECENT_TABLES_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(RECENT_TABLES_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return items;
}

/**
 * Silent anonymous sign-in + save lesson document to Firestore `tables/{id}`.
 */
export async function saveTable(
  payload: TablePayload,
  existingId?: string
): Promise<TableDocument> {
  await ensureAnonymousAuth();

  const trimmedId = existingId?.trim();
  const id = trimmedId && trimmedId.length > 0 ? trimmedId : nanoid(21);
  const updatedAt = Date.now();

  const record: TableDocument = sanitizeForFirestore({
    ...payload,
    id,
    updatedAt,
  });

  await setDoc(doc(db, TABLES_COLLECTION, id), record);

  recordRecentTable({
    id,
    title: record.title,
    updatedAt,
    videoCount: record.videos?.length ?? 0,
  });

  return record;
}

export interface TableSubscriptionState {
  activeTable: TableDocument | null;
  pendingTable: TableDocument | null;
  hasPendingUpdate: boolean;
  applyPendingUpdate: () => void;
  loading: boolean;
  notFound: boolean;
  error: Error | null;
}

/**
 * Subscribes to `tables/{tableId}` via `onSnapshot` while buffering subsequent updates
 * into `pendingTable` so active video playback is never interrupted mid-stream.
 */
export function useTableSubscription(
  tableId: string | null | undefined
): TableSubscriptionState {
  const [activeTable, setActiveTable] = useState<TableDocument | null>(null);
  const [pendingTable, setPendingTable] = useState<TableDocument | null>(null);
  const [hasPendingUpdate, setHasPendingUpdate] = useState(false);
  const [loading, setLoading] = useState<boolean>(Boolean(tableId));
  const [notFound, setNotFound] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);

  const isFirstSnapshotRef = useRef<boolean>(true);
  const activeSnapshotFingerprintRef = useRef<string>("");

  useEffect(() => {
    const cleanId = tableId?.trim();
    isFirstSnapshotRef.current = true;
    activeSnapshotFingerprintRef.current = "";
    setActiveTable(null);
    setPendingTable(null);
    setHasPendingUpdate(false);
    setNotFound(false);
    setError(null);

    if (!cleanId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const docRef = doc(db, TABLES_COLLECTION, cleanId);

    const unsubscribe = onSnapshot(
      docRef,
      (snapshot) => {
        if (!snapshot.exists()) {
          if (isFirstSnapshotRef.current) {
            isFirstSnapshotRef.current = false;
            setLoading(false);
            setNotFound(true);
            setActiveTable(null);
          }
          return;
        }

        const rawData = snapshot.data() as TablePayload & { updatedAt?: number };
        const docData: TableDocument = {
          ...rawData,
          id: snapshot.id,
          updatedAt:
            typeof rawData.updatedAt === "number" ? rawData.updatedAt : Date.now(),
        };
        const fingerprint = JSON.stringify(docData);

        if (isFirstSnapshotRef.current) {
          isFirstSnapshotRef.current = false;
          activeSnapshotFingerprintRef.current = fingerprint;
          setLoading(false);
          setNotFound(false);
          setActiveTable(docData);
          recordRecentTable({
            id: docData.id,
            title: docData.title,
            updatedAt: docData.updatedAt,
            videoCount: docData.videos?.length ?? 0,
          });
        } else if (fingerprint !== activeSnapshotFingerprintRef.current) {
          setPendingTable(docData);
          setHasPendingUpdate(true);
        }
      },
      (err) => {
        setLoading(false);
        setError(err instanceof Error ? err : new Error(String(err)));
      }
    );

    return () => {
      unsubscribe();
    };
  }, [tableId]);

  const applyPendingUpdate = useCallback(() => {
    setPendingTable((currentPending) => {
      if (currentPending) {
        activeSnapshotFingerprintRef.current = JSON.stringify(currentPending);
        setActiveTable(currentPending);
        setHasPendingUpdate(false);
        recordRecentTable({
          id: currentPending.id,
          title: currentPending.title,
          updatedAt: currentPending.updatedAt,
          videoCount: currentPending.videos?.length ?? 0,
        });
      }
      return null;
    });
  }, []);

  return {
    activeTable,
    pendingTable,
    hasPendingUpdate,
    applyPendingUpdate,
    loading,
    notFound,
    error,
  };
}
