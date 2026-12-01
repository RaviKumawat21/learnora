import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/features/auth/use-auth";
import type { OfflineEntityType } from "@/offline/database";
import { clearLocalDraft, loadLocalDraft, saveLocalDraft } from "@/offline/drafts";

export type LocalDraftStatus = "idle" | "saving_local" | "saved_local" | "restored";

/**
 * Persists unsaved form inputs to IndexedDB and restores them if the user reloads offline.
 */
export function useLocalDraft<T extends Record<string, unknown>>(params: {
  entity: OfflineEntityType;
  recordId: string | null;
  open: boolean;
  hasContent: (values: T) => boolean;
  onRestore: (draftPayload: Partial<T>) => void;
}) {
  const { user } = useAuth();
  const userId = user?.id;
  const [draftStatus, setDraftStatus] = useState<LocalDraftStatus>("idle");
  const timerRef = useRef<number | null>(null);
  const onRestoreRef = useRef(params.onRestore);
  const hasContentRef = useRef(params.hasContent);

  useEffect(() => {
    onRestoreRef.current = params.onRestore;
    hasContentRef.current = params.hasContent;
  }, [params.hasContent, params.onRestore]);

  useEffect(() => {
    if (!params.open || !userId) {
      return;
    }

    let active = true;
    void loadLocalDraft({
      userId,
      entity: params.entity,
      recordId: params.recordId,
    }).then((draft) => {
      if (!active || !draft) return;
      onRestoreRef.current(draft.payload as Partial<T>);
      setDraftStatus("restored");
    });

    return () => {
      active = false;
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, [params.entity, params.open, params.recordId, userId]);

  const scheduleDraftSave = useCallback(
    (values: T) => {
      if (!userId || !params.open) return;
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
      if (!hasContentRef.current(values)) {
        return;
      }

      setDraftStatus("saving_local");
      timerRef.current = window.setTimeout(() => {
        void saveLocalDraft({
          userId,
          entity: params.entity,
          recordId: params.recordId,
          payload: values,
        }).then((saved) => {
          if (saved) {
            setDraftStatus("saved_local");
          }
        });
      }, 300);
    },
    [params.entity, params.open, params.recordId, userId],
  );

  const clearDraft = useCallback(async () => {
    if (!userId) return;
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }
    await clearLocalDraft({
      userId,
      entity: params.entity,
      recordId: params.recordId,
    });
    setDraftStatus("idle");
  }, [params.entity, params.recordId, userId]);

  return {
    draftStatus: params.open && userId ? draftStatus : "idle",
    scheduleDraftSave,
    clearDraft,
  };
}
