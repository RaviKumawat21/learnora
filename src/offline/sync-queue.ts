import { getSupabaseClient } from "@/lib/supabase/client";
import { type OfflineEntityType, type SyncQueueRecord, getOfflineDb } from "@/offline/database";
import { buildDraftKey } from "@/offline/drafts";

const MAX_BACKOFF_MS = 60_000;
const BASE_BACKOFF_MS = 1_000;

/**
 * Bounded exponential backoff delay in milliseconds.
 */
export function computeBackoffMs(attempts: number): number {
  const safeAttempts = Math.max(0, Math.min(attempts, 6));
  return Math.min(MAX_BACKOFF_MS, BASE_BACKOFF_MS * 2 ** safeAttempts);
}

/**
 * Heuristic check for offline or transient network transport errors.
 */
export function isNetworkError(error: unknown): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return true;
  }
  if (!(error instanceof Error)) {
    return false;
  }
  const msg = error.message.toLowerCase();
  return (
    msg.includes("failed to fetch") ||
    msg.includes("networkerror") ||
    msg.includes("load failed") ||
    msg.includes("network request failed") ||
    msg.includes("timeout")
  );
}

export async function listQueueItems(userId: string): Promise<SyncQueueRecord[]> {
  const dbPromise = getOfflineDb();
  if (!dbPromise) return [];
  try {
    const db = await dbPromise;
    const items = await db.getAllFromIndex("syncQueue", "by-user", userId);
    return items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  } catch {
    return [];
  }
}

/**
 * Queues a create or update operation with a stable client-generated UUID so retries are idempotent.
 */
export async function enqueueOfflineWrite(params: {
  userId: string;
  entity: OfflineEntityType;
  recordId: string | null;
  payload: Record<string, unknown>;
  expectedUpdatedAt: string | null;
}): Promise<SyncQueueRecord> {
  const stableRecordId = params.recordId || crypto.randomUUID();
  const draftKey = buildDraftKey(params.userId, params.entity, params.recordId);

  const dbPromise = getOfflineDb();
  if (!dbPromise) {
    throw new Error("Offline storage is unavailable in this browser.");
  }

  const db = await dbPromise;
  const existingForRecord = (await db.getAllFromIndex("syncQueue", "by-user", params.userId)).find(
    (item) => item.entity === params.entity && item.recordId === stableRecordId,
  );

  const record: SyncQueueRecord = {
    id: existingForRecord?.id ?? crypto.randomUUID(),
    userId: params.userId,
    entity: params.entity,
    recordId: stableRecordId,
    draftKey,
    payload: params.payload,
    expectedUpdatedAt: existingForRecord?.expectedUpdatedAt ?? params.expectedUpdatedAt,
    status: "pending",
    attempts: 0,
    nextRetryAt: 0,
    lastError: null,
    serverSnapshot: null,
    createdAt: existingForRecord?.createdAt ?? new Date().toISOString(),
  };

  await db.put("syncQueue", record);
  return record;
}

async function fetchServerRowForConflict(
  entity: OfflineEntityType,
  userId: string,
  recordId: string,
): Promise<Record<string, unknown> | null> {
  const supabase = getSupabaseClient();
  if (entity === "learning_note") {
    const { data, error } = await supabase
      .from("learning_notes")
      .select("id, title, content, key_takeaway, example, session_id, updated_at")
      .eq("id", recordId)
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data as Record<string, unknown> | null;
  }

  const { data, error } = await supabase
    .from("doubts")
    .select("id, question, explanation, solution, status, session_id, learning_note_id, updated_at")
    .eq("id", recordId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data as Record<string, unknown> | null;
}

async function upsertQueuePayload(item: SyncQueueRecord): Promise<void> {
  const supabase = getSupabaseClient();

  if (item.entity === "learning_note") {
    const { error } = await supabase.from("learning_notes").upsert(
      {
        id: item.recordId,
        user_id: item.userId,
        session_id: (item.payload.session_id as string | null | undefined) ?? null,
        title: String(item.payload.title ?? ""),
        content: String(item.payload.content ?? ""),
        key_takeaway: String(item.payload.key_takeaway ?? ""),
        example: String(item.payload.example ?? ""),
      },
      { onConflict: "id" },
    );
    if (error) throw new Error(error.message);
    return;
  }

  const { error } = await supabase.from("doubts").upsert(
    {
      id: item.recordId,
      user_id: item.userId,
      session_id: (item.payload.session_id as string | null | undefined) ?? null,
      learning_note_id: (item.payload.learning_note_id as string | null | undefined) ?? null,
      question: String(item.payload.question ?? ""),
      explanation: String(item.payload.explanation ?? ""),
      solution: String(item.payload.solution ?? ""),
      status: (item.payload.status as "open" | "in_progress" | "resolved") ?? "open",
    },
    { onConflict: "id" },
  );
  if (error) throw new Error(error.message);
}

export interface SyncProcessResult {
  syncedEntities: OfflineEntityType[];
  remainingCount: number;
  conflictCount: number;
  failedCount: number;
}

/**
 * Synchronizes queued offline operations with conflict detection and bounded exponential backoff.
 */
export async function processSyncQueue(
  userId: string,
  options: { ignoreBackoff?: boolean } = {},
): Promise<SyncProcessResult> {
  const dbPromise = getOfflineDb();
  if (!dbPromise) {
    return { syncedEntities: [], remainingCount: 0, conflictCount: 0, failedCount: 0 };
  }

  const db = await dbPromise;
  const items = await listQueueItems(userId);
  const nowMs = Date.now();
  const syncedEntities = new Set<OfflineEntityType>();

  for (const item of items) {
    if (item.status === "conflict") {
      continue;
    }
    if (!options.ignoreBackoff && item.nextRetryAt > nowMs) {
      continue;
    }

    await db.put("syncQueue", { ...item, status: "syncing" });

    try {
      if (item.expectedUpdatedAt) {
        const serverRow = await fetchServerRowForConflict(item.entity, userId, item.recordId);
        const serverUpdatedAt = serverRow?.updated_at as string | undefined;
        if (serverUpdatedAt && serverUpdatedAt > item.expectedUpdatedAt) {
          await db.put("syncQueue", {
            ...item,
            status: "conflict",
            serverSnapshot: serverRow,
            lastError: "Server version is newer than your local draft.",
          });
          continue;
        }
      }

      await upsertQueuePayload(item);
      await db.delete("syncQueue", item.id);
      await db.delete("drafts", item.draftKey);
      syncedEntities.add(item.entity);
    } catch (err) {
      const nextAttempts = item.attempts + 1;
      await db.put("syncQueue", {
        ...item,
        status: "failed",
        attempts: nextAttempts,
        nextRetryAt: Date.now() + computeBackoffMs(nextAttempts),
        lastError: err instanceof Error ? err.message : "Sync failed.",
      });
    }
  }

  const afterItems = await listQueueItems(userId);
  return {
    syncedEntities: Array.from(syncedEntities),
    remainingCount: afterItems.length,
    conflictCount: afterItems.filter((i) => i.status === "conflict").length,
    failedCount: afterItems.filter((i) => i.status === "failed").length,
  };
}

/**
 * Resolves a detected edit conflict by either forcing the local draft or discarding it in favor of the server.
 */
export async function resolveQueueConflict(
  item: SyncQueueRecord,
  resolution: "keep_local" | "keep_server",
): Promise<void> {
  const dbPromise = getOfflineDb();
  if (!dbPromise) return;
  const db = await dbPromise;

  if (resolution === "keep_local") {
    await upsertQueuePayload(item);
  }

  await db.delete("syncQueue", item.id);
  await db.delete("drafts", item.draftKey);
}
