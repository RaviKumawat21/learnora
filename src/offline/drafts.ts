import { type LocalDraftRecord, type OfflineEntityType, getOfflineDb } from "@/offline/database";

export function buildDraftKey(
  userId: string,
  entity: OfflineEntityType,
  recordId: string | null,
): string {
  return `${userId}:${entity}:${recordId ?? "new"}`;
}

export async function saveLocalDraft(params: {
  userId: string;
  entity: OfflineEntityType;
  recordId: string | null;
  payload: Record<string, unknown>;
}): Promise<LocalDraftRecord | null> {
  const dbPromise = getOfflineDb();
  if (!dbPromise) return null;

  const record: LocalDraftRecord = {
    draftKey: buildDraftKey(params.userId, params.entity, params.recordId),
    userId: params.userId,
    entity: params.entity,
    recordId: params.recordId,
    payload: params.payload,
    updatedAt: new Date().toISOString(),
  };

  try {
    const db = await dbPromise;
    await db.put("drafts", record);
    return record;
  } catch {
    return null;
  }
}

export async function loadLocalDraft(params: {
  userId: string;
  entity: OfflineEntityType;
  recordId: string | null;
}): Promise<LocalDraftRecord | null> {
  const dbPromise = getOfflineDb();
  if (!dbPromise) return null;

  try {
    const db = await dbPromise;
    const key = buildDraftKey(params.userId, params.entity, params.recordId);
    return (await db.get("drafts", key)) ?? null;
  } catch {
    return null;
  }
}

export async function clearLocalDraft(params: {
  userId: string;
  entity: OfflineEntityType;
  recordId: string | null;
}): Promise<void> {
  const dbPromise = getOfflineDb();
  if (!dbPromise) return;

  try {
    const db = await dbPromise;
    const key = buildDraftKey(params.userId, params.entity, params.recordId);
    await db.delete("drafts", key);
  } catch {
    // Ignore storage cleanup failures.
  }
}
