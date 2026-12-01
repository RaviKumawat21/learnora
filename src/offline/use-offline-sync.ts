import { createContext, useContext } from "react";
import type { OfflineEntityType, SyncQueueRecord } from "@/offline/database";

export type GlobalSyncState = "idle" | "syncing" | "synced" | "offline" | "error" | "conflict";

export interface OfflineSyncContextValue {
  isOnline: boolean;
  syncState: GlobalSyncState;
  pendingCount: number;
  conflictItems: SyncQueueRecord[];
  syncNow: () => Promise<void>;
  queueWrite: (params: {
    entity: OfflineEntityType;
    recordId: string | null;
    payload: Record<string, unknown>;
    expectedUpdatedAt: string | null;
  }) => Promise<SyncQueueRecord>;
  resolveConflict: (
    item: SyncQueueRecord,
    resolution: "keep_local" | "keep_server",
  ) => Promise<void>;
}

export const OfflineSyncContext = createContext<OfflineSyncContextValue | undefined>(undefined);

/**
 * Accesses online/offline status, pending queue counts, and conflict resolution controls.
 */
export function useOfflineSync(): OfflineSyncContextValue {
  const ctx = useContext(OfflineSyncContext);
  if (!ctx) {
    throw new Error("useOfflineSync must be used within an OfflineSyncProvider");
  }
  return ctx;
}

/**
 * Optional version of `useOfflineSync` that returns null when rendered outside `OfflineSyncProvider`.
 */
export function useOptionalOfflineSync(): OfflineSyncContextValue | null {
  return useContext(OfflineSyncContext) ?? null;
}
