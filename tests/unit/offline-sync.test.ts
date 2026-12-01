import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as supabaseModule from "@/lib/supabase/client";
import { getOfflineDb } from "@/offline/database";
import { clearLocalDraft, loadLocalDraft, saveLocalDraft } from "@/offline/drafts";
import {
  computeBackoffMs,
  enqueueOfflineWrite,
  listQueueItems,
  processSyncQueue,
  resolveQueueConflict,
} from "@/offline/sync-queue";

describe("offline IndexedDB drafts and sync queue", () => {
  beforeEach(async () => {
    vi.restoreAllMocks();
    const db = await getOfflineDb();
    if (db) {
      await db.clear("drafts");
      await db.clear("syncQueue");
    }
  });

  it("persists, reloads, and clears local drafts in IndexedDB", async () => {
    await saveLocalDraft({
      userId: "user-1",
      entity: "learning_note",
      recordId: null,
      payload: { title: "Offline Note", content: "Survives reload" },
    });

    const loaded = await loadLocalDraft({
      userId: "user-1",
      entity: "learning_note",
      recordId: null,
    });
    expect(loaded?.payload.title).toBe("Offline Note");

    await clearLocalDraft({
      userId: "user-1",
      entity: "learning_note",
      recordId: null,
    });
    expect(
      await loadLocalDraft({ userId: "user-1", entity: "learning_note", recordId: null }),
    ).toBeNull();
  });

  it("coalesces offline writes by stable UUID and calculates bounded backoff", async () => {
    const first = await enqueueOfflineWrite({
      userId: "user-1",
      entity: "learning_note",
      recordId: null,
      payload: { title: "Draft v1" },
      expectedUpdatedAt: null,
    });

    const second = await enqueueOfflineWrite({
      userId: "user-1",
      entity: "learning_note",
      recordId: first.recordId,
      payload: { title: "Draft v2" },
      expectedUpdatedAt: null,
    });

    expect(second.recordId).toBe(first.recordId);
    const items = await listQueueItems("user-1");
    expect(items).toHaveLength(1);
    expect(items[0]?.payload.title).toBe("Draft v2");

    expect(computeBackoffMs(0)).toBe(1000);
    expect(computeBackoffMs(3)).toBe(8000);
    expect(computeBackoffMs(12)).toBe(60000);
  });

  it("detects version conflicts instead of silently overwriting newer server edits", async () => {
    await enqueueOfflineWrite({
      userId: "user-1",
      entity: "learning_note",
      recordId: "note-1",
      payload: { title: "Older offline edit" },
      expectedUpdatedAt: "2026-12-02T01:00:00.000Z",
    });

    const upsertMock = vi.fn(async () => ({ error: null }));
    const maybeSingleMock = vi.fn(async () => ({
      data: {
        id: "note-1",
        title: "Newer server edit",
        updated_at: "2026-12-02T02:00:00.000Z",
      },
      error: null,
    }));

    vi.spyOn(supabaseModule, "getSupabaseClient").mockReturnValue({
      from: () => ({
        select: () => ({
          eq: () => ({
            eq: () => ({
              maybeSingle: maybeSingleMock,
            }),
          }),
        }),
        upsert: upsertMock,
      }),
    } as unknown as ReturnType<typeof supabaseModule.getSupabaseClient>);

    const result = await processSyncQueue("user-1");
    expect(result.conflictCount).toBe(1);
    expect(upsertMock).not.toHaveBeenCalled();

    const [conflictItem] = await listQueueItems("user-1");
    expect(conflictItem?.status).toBe("conflict");

    await resolveQueueConflict(conflictItem!, "keep_local");
    expect(upsertMock).toHaveBeenCalledTimes(1);
    expect(await listQueueItems("user-1")).toHaveLength(0);
  });

  it("marks transient sync failures for bounded retry and succeeds on later sync", async () => {
    await enqueueOfflineWrite({
      userId: "user-1",
      entity: "doubt",
      recordId: null,
      payload: { question: "Offline question", status: "open" },
      expectedUpdatedAt: null,
    });

    let shouldFail = true;
    vi.spyOn(supabaseModule, "getSupabaseClient").mockReturnValue({
      from: () => ({
        upsert: async () =>
          shouldFail ? { error: { message: "Failed to fetch" } } : { error: null },
      }),
    } as unknown as ReturnType<typeof supabaseModule.getSupabaseClient>);

    const failedResult = await processSyncQueue("user-1");
    expect(failedResult.failedCount).toBe(1);

    const [queued] = await listQueueItems("user-1");
    expect(queued?.attempts).toBe(1);
    expect(queued?.status).toBe("failed");

    shouldFail = false;
    const retryResult = await processSyncQueue("user-1", { ignoreBackoff: true });
    expect(retryResult.syncedEntities).toContain("doubt");
    expect(retryResult.remainingCount).toBe(0);
  });
});
