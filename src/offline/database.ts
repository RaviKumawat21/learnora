import { type DBSchema, type IDBPDatabase, openDB } from "idb";

export type OfflineEntityType = "learning_note" | "doubt";
export type SyncItemStatus = "pending" | "syncing" | "failed" | "conflict";

export interface LocalDraftRecord {
  draftKey: string;
  userId: string;
  entity: OfflineEntityType;
  recordId: string | null;
  payload: Record<string, unknown>;
  updatedAt: string;
}

export interface SyncQueueRecord {
  id: string;
  userId: string;
  entity: OfflineEntityType;
  recordId: string;
  draftKey: string;
  payload: Record<string, unknown>;
  expectedUpdatedAt: string | null;
  status: SyncItemStatus;
  attempts: number;
  nextRetryAt: number;
  lastError: string | null;
  serverSnapshot: Record<string, unknown> | null;
  createdAt: string;
}

export interface LearnFlowOfflineDB extends DBSchema {
  drafts: {
    key: string;
    value: LocalDraftRecord;
    indexes: { "by-user": string };
  };
  syncQueue: {
    key: string;
    value: SyncQueueRecord;
    indexes: { "by-user": string };
  };
}

const DB_NAME = "learnflow-offline";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<LearnFlowOfflineDB>> | null = null;

export function isIndexedDbAvailable(): boolean {
  return typeof indexedDB !== "undefined";
}

/**
 * Opens the local IndexedDB database for offline drafts and pending sync operations.
 */
export function getOfflineDb(): Promise<IDBPDatabase<LearnFlowOfflineDB>> | null {
  if (!isIndexedDbAvailable()) {
    return null;
  }

  if (!dbPromise) {
    dbPromise = openDB<LearnFlowOfflineDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("drafts")) {
          const draftsStore = db.createObjectStore("drafts", { keyPath: "draftKey" });
          draftsStore.createIndex("by-user", "userId");
        }
        if (!db.objectStoreNames.contains("syncQueue")) {
          const queueStore = db.createObjectStore("syncQueue", { keyPath: "id" });
          queueStore.createIndex("by-user", "userId");
        }
      },
    });
  }

  return dbPromise;
}
