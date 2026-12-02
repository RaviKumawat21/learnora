import { useState } from "react";
import { AlertTriangle, CheckCircle2, RefreshCw, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { SyncQueueRecord } from "@/offline/database";
import { useOptionalOfflineSync } from "@/offline/use-offline-sync";

function summarizePayload(payload: Record<string, unknown> | null): string {
  if (!payload) return "No content";
  const title = typeof payload.title === "string" ? payload.title : "";
  const question = typeof payload.question === "string" ? payload.question : "";
  const content = typeof payload.content === "string" ? payload.content : "";
  const solution = typeof payload.solution === "string" ? payload.solution : "";
  return [title || question, content || solution].filter(Boolean).join(" — ") || "Empty";
}

/**
 * Displays honest offline, pending sync, failed sync, and conflict resolution indicators in the app shell.
 */
export function SyncStatusBanner() {
  const sync = useOptionalOfflineSync();
  const [resolvingItem, setResolvingItem] = useState<SyncQueueRecord | null>(null);
  const [resolveError, setResolveError] = useState<string | null>(null);
  const [isResolving, setIsResolving] = useState(false);
  const [conflictDialogOpen, setConflictDialogOpen] = useState(false);

  if (!sync) {
    return null;
  }

  const { isOnline, syncState, pendingCount, conflictItems, syncNow, resolveConflict } = sync;
  const activeConflict = resolvingItem ?? conflictItems[0] ?? null;

  async function handleResolve(resolution: "keep_local" | "keep_server") {
    if (!activeConflict) return;
    setResolveError(null);
    setIsResolving(true);
    try {
      await resolveConflict(activeConflict, resolution);
      setResolvingItem(null);
      setConflictDialogOpen(false);
    } catch (err) {
      setResolveError(err instanceof Error ? err.message : "Could not resolve conflict.");
    } finally {
      setIsResolving(false);
    }
  }

  if (syncState === "idle" && pendingCount === 0) {
    return null;
  }

  return (
    <>
      <div className="mb-4" aria-live="polite">
        {syncState === "conflict" && (
          <div
            role="alert"
            className="flex flex-col gap-2 rounded-2xl border border-destructive/30 bg-destructive/8 px-4 py-3 shadow-2xs backdrop-blur text-sm text-destructive sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {conflictItems.length} edit conflict requires review before syncing so no work is
                overwritten.
              </span>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setResolvingItem(conflictItems[0] ?? null);
                setConflictDialogOpen(true);
              }}
            >
              Review Conflict
            </Button>
          </div>
        )}

        {syncState === "offline" && (
          <div
            role="status"
            className="flex flex-col gap-2 rounded-2xl border border-warning/25 bg-warning-soft px-4 py-3 text-sm text-warning-soft-foreground shadow-2xs sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-2">
              <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Offline — drafts are saved locally in this browser
                {pendingCount > 0 ? ` (${pendingCount} queued for sync)` : ""}.
              </span>
            </div>
          </div>
        )}

        {syncState === "syncing" && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-2xl border border-primary/25 bg-accent px-4 py-3 shadow-2xs text-sm text-accent-foreground"
          >
            <RefreshCw className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
            <span>Syncing {pendingCount} queued change(s) to Supabase...</span>
          </div>
        )}

        {syncState === "error" && (
          <div
            role="alert"
            className="flex flex-col gap-2 rounded-2xl border border-destructive/30 bg-destructive/8 px-4 py-3 shadow-2xs backdrop-blur text-sm text-destructive sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Sync failed for {pendingCount} queued item(s). Automatic retry scheduled.</span>
            </div>
            {isOnline && (
              <Button size="sm" variant="outline" onClick={() => void syncNow()}>
                Retry Now
              </Button>
            )}
          </div>
        )}

        {syncState === "synced" && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-2xl border border-success/25 bg-success-soft px-4 py-3 text-sm text-success-soft-foreground shadow-2xs"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>All queued offline changes saved to server.</span>
          </div>
        )}
      </div>

      <Dialog
        open={conflictDialogOpen && Boolean(activeConflict)}
        onOpenChange={setConflictDialogOpen}
      >
        <DialogContent position="center" className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Resolve Edit Conflict</DialogTitle>
            <DialogDescription>
              A newer version exists on the server than when your offline draft started. Choose
              which version to keep.
            </DialogDescription>
          </DialogHeader>

          {resolveError && (
            <p role="alert" className="mt-3 text-xs text-destructive">
              {resolveError}
            </p>
          )}

          {activeConflict && (
            <div className="mt-4 space-y-3">
              <div className="rounded-xl border border-primary/25 bg-accent/50 p-3.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                  Your Local Draft
                </p>
                <p className="mt-1 text-sm text-foreground">
                  {summarizePayload(activeConflict.payload)}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-secondary/40 p-3.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Newer Server Version
                </p>
                <p className="mt-1 text-sm text-foreground">
                  {summarizePayload(activeConflict.serverSnapshot)}
                </p>
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <Button
                  variant="outline"
                  onClick={() => void handleResolve("keep_server")}
                  disabled={isResolving}
                >
                  Keep Server Version
                </Button>
                <Button onClick={() => void handleResolve("keep_local")} disabled={isResolving}>
                  Keep My Draft
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
