import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/use-auth";
import type { OfflineEntityType, SyncQueueRecord } from "@/offline/database";
import {
  enqueueOfflineWrite,
  listQueueItems,
  processSyncQueue,
  resolveQueueConflict,
} from "@/offline/sync-queue";
import { type GlobalSyncState, OfflineSyncContext } from "@/offline/use-offline-sync";

function getInitialOnlineState(): boolean {
  if (typeof navigator === "undefined") {
    return true;
  }
  return navigator.onLine;
}

/**
 * Coordinates connectivity detection, background queue synchronization, bounded retries, and conflict surfacing.
 */
export function OfflineSyncProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isOnline, setIsOnline] = useState<boolean>(getInitialOnlineState);
  const [queueItems, setQueueItems] = useState<SyncQueueRecord[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [justSynced, setJustSynced] = useState(false);
  const syncLockRef = useRef(false);

  const userId = user?.id;

  const refreshQueueState = useCallback(async () => {
    if (!userId) {
      setQueueItems([]);
      return [];
    }
    const items = await listQueueItems(userId);
    setQueueItems(items);
    return items;
  }, [userId]);

  const invalidateSyncedEntities = useCallback(
    (entities: readonly OfflineEntityType[]) => {
      if (!userId || entities.length === 0) return;
      if (entities.includes("learning_note")) {
        void queryClient.invalidateQueries({ queryKey: ["learning_notes", userId] });
      }
      if (entities.includes("doubt")) {
        void queryClient.invalidateQueries({ queryKey: ["doubts", userId] });
      }
      void queryClient.invalidateQueries({ queryKey: ["dashboard", userId] });
    },
    [queryClient, userId],
  );

  const syncNow = useCallback(async () => {
    if (!userId || syncLockRef.current) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      await refreshQueueState();
      return;
    }

    syncLockRef.current = true;
    setIsSyncing(true);
    try {
      const result = await processSyncQueue(userId, { ignoreBackoff: true });
      invalidateSyncedEntities(result.syncedEntities);
      await refreshQueueState();
      if (result.syncedEntities.length > 0 && result.remainingCount === 0) {
        setJustSynced(true);
        window.setTimeout(() => setJustSynced(false), 3000);
      }
    } finally {
      syncLockRef.current = false;
      setIsSyncing(false);
    }
  }, [invalidateSyncedEntities, refreshQueueState, userId]);

  useEffect(() => {
    if (!userId) {
      return;
    }
    let mounted = true;
    void listQueueItems(userId).then((items) => {
      if (mounted) {
        setQueueItems(items);
      }
    });
    return () => {
      mounted = false;
    };
  }, [userId]);

  useEffect(() => {
    function handleOnline() {
      setIsOnline(true);
      void syncNow();
    }
    function handleOffline() {
      setIsOnline(false);
    }

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [syncNow]);

  // Schedule automatic retry for failed items according to their bounded backoff timestamp.
  useEffect(() => {
    if (!userId || !isOnline) return;
    const retryable = queueItems.filter((item) => item.status === "failed" && item.nextRetryAt > 0);
    if (retryable.length === 0) return;

    const earliestRetry = Math.min(...retryable.map((item) => item.nextRetryAt));
    const delay = Math.max(500, earliestRetry - Date.now());
    const timer = window.setTimeout(() => {
      void syncNow();
    }, delay);

    return () => window.clearTimeout(timer);
  }, [isOnline, queueItems, syncNow, userId]);

  const queueWrite = useCallback(
    async (params: {
      entity: OfflineEntityType;
      recordId: string | null;
      payload: Record<string, unknown>;
      expectedUpdatedAt: string | null;
    }) => {
      if (!userId) {
        throw new Error("You must be signed in to save changes.");
      }
      const record = await enqueueOfflineWrite({ userId, ...params });
      await refreshQueueState();
      return record;
    },
    [refreshQueueState, userId],
  );

  const resolveConflict = useCallback(
    async (item: SyncQueueRecord, resolution: "keep_local" | "keep_server") => {
      await resolveQueueConflict(item, resolution);
      invalidateSyncedEntities([item.entity]);
      await refreshQueueState();
    },
    [invalidateSyncedEntities, refreshQueueState],
  );

  const activeQueueItems = useMemo(() => (userId ? queueItems : []), [queueItems, userId]);

  const conflictItems = useMemo(
    () => activeQueueItems.filter((item) => item.status === "conflict"),
    [activeQueueItems],
  );
  const failedItems = useMemo(
    () => activeQueueItems.filter((item) => item.status === "failed"),
    [activeQueueItems],
  );

  const syncState: GlobalSyncState = useMemo(() => {
    if (conflictItems.length > 0) return "conflict";
    if (!isOnline) return "offline";
    if (isSyncing) return "syncing";
    if (failedItems.length > 0) return "error";
    if (justSynced) return "synced";
    return "idle";
  }, [conflictItems.length, failedItems.length, isOnline, isSyncing, justSynced]);

  const value = useMemo(
    () => ({
      isOnline,
      syncState,
      pendingCount: activeQueueItems.length,
      conflictItems,
      syncNow,
      queueWrite,
      resolveConflict,
    }),
    [
      isOnline,
      syncState,
      activeQueueItems.length,
      conflictItems,
      syncNow,
      queueWrite,
      resolveConflict,
    ],
  );

  return <OfflineSyncContext.Provider value={value}>{children}</OfflineSyncContext.Provider>;
}
