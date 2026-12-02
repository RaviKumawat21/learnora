import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  CheckSquare,
  HelpCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/feedback/page-shell";
import { PaginationControls } from "@/components/feedback/pagination-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { DoubtDialog } from "@/features/doubts/doubt-dialog";
import { DoubtStatusBadge } from "@/features/doubts/doubt-status-badge";
import {
  DOUBTS_PAGE_SIZE,
  type DoubtStatusFilter,
  type DoubtWithRelations,
} from "@/features/doubts/doubts-api";
import { useDoubtMutations, useDoubts, useNoteLinkOptions } from "@/features/doubts/use-doubts";
import { useSessionLinkOptions } from "@/features/learning-notes/use-notes";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import type { DoubtFormValues } from "@/lib/validation/doubt";
import { isNetworkError } from "@/offline/sync-queue";
import { useOptionalOfflineSync } from "@/offline/use-offline-sync";
import { format, parseISO } from "date-fns";

const STATUS_FILTERS: readonly { value: DoubtStatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "unresolved", label: "Unresolved" },
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In progress" },
  { value: "resolved", label: "Resolved" },
];

export default function DoubtsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialNoteParam = searchParams.get("noteId") ?? "";
  const initialSessionParam = searchParams.get("sessionId") ?? "";
  const shouldOpenNew = searchParams.get("new") === "1";

  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<DoubtStatusFilter>("all");
  const [searchInput, setSearchInput] = useState("");
  const [noteFilter, setNoteFilter] = useState(initialNoteParam);
  const [sessionFilter, setSessionFilter] = useState(initialSessionParam);

  const debouncedSearch = useDebouncedValue(searchInput, 250);

  const [dialogOpen, setDialogOpen] = useState(shouldOpenNew);
  const [editingDoubt, setEditingDoubt] = useState<DoubtWithRelations | null>(null);
  const [doubtToDelete, setDoubtToDelete] = useState<DoubtWithRelations | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const offlineSync = useOptionalOfflineSync();

  const doubtsQuery = useDoubts({
    page,
    pageSize: DOUBTS_PAGE_SIZE,
    search: debouncedSearch,
    statusFilter,
    noteId: noteFilter,
    sessionId: sessionFilter,
  });
  const sessionOptionsQuery = useSessionLinkOptions();
  const noteOptionsQuery = useNoteLinkOptions();
  const { addDoubt, editDoubt, removeDoubt } = useDoubtMutations();

  const doubts = doubtsQuery.data?.doubts ?? [];
  const totalCount = doubtsQuery.data?.totalCount ?? 0;
  const sessionOptions = sessionOptionsQuery.data ?? [];
  const noteOptions = noteOptionsQuery.data ?? [];

  const hasActiveFilters = Boolean(
    searchInput || statusFilter !== "all" || noteFilter || sessionFilter,
  );

  function clearFilters() {
    setSearchInput("");
    setStatusFilter("all");
    setNoteFilter("");
    setSessionFilter("");
    setPage(1);
    if (searchParams.has("noteId") || searchParams.has("sessionId")) {
      const next = new URLSearchParams(searchParams);
      next.delete("noteId");
      next.delete("sessionId");
      setSearchParams(next, { replace: true });
    }
  }

  function openCreateDialog() {
    setActionError(null);
    setEditingDoubt(null);
    setDialogOpen(true);
  }

  function openEditDialog(doubt: DoubtWithRelations) {
    setActionError(null);
    setEditingDoubt(doubt);
    setDialogOpen(true);
  }

  function handleDialogOpenChange(nextOpen: boolean) {
    setDialogOpen(nextOpen);
    if (!nextOpen && searchParams.has("new")) {
      const next = new URLSearchParams(searchParams);
      next.delete("new");
      setSearchParams(next, { replace: true });
    }
  }

  async function handleSaveDoubt(values: DoubtFormValues): Promise<boolean> {
    setActionError(null);
    const payload = {
      session_id: values.session_id ? values.session_id : null,
      learning_note_id: values.learning_note_id ? values.learning_note_id : null,
      question: values.question,
      explanation: values.explanation,
      solution: values.solution,
      status: values.status,
    };

    if (offlineSync && !offlineSync.isOnline) {
      try {
        await offlineSync.queueWrite({
          entity: "doubt",
          recordId: editingDoubt?.id ?? null,
          payload,
          expectedUpdatedAt: editingDoubt?.updated_at ?? null,
        });
        handleDialogOpenChange(false);
        return true;
      } catch (err) {
        setActionError(err instanceof Error ? err.message : "Failed to queue doubt offline.");
        return false;
      }
    }

    try {
      if (editingDoubt) {
        await editDoubt.mutateAsync({ id: editingDoubt.id, values });
      } else {
        await addDoubt.mutateAsync(values);
        setPage(1);
      }
      handleDialogOpenChange(false);
      return true;
    } catch (err) {
      if (offlineSync && isNetworkError(err)) {
        try {
          await offlineSync.queueWrite({
            entity: "doubt",
            recordId: editingDoubt?.id ?? null,
            payload,
            expectedUpdatedAt: editingDoubt?.updated_at ?? null,
          });
          handleDialogOpenChange(false);
          return true;
        } catch {
          // Fall through to error alert
        }
      }
      setActionError(err instanceof Error ? err.message : "Failed to save doubt.");
      return false;
    }
  }

  async function handleQuickResolve(doubt: DoubtWithRelations) {
    setActionError(null);
    try {
      await editDoubt.mutateAsync({
        id: doubt.id,
        values: { status: "resolved" },
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to resolve doubt.");
    }
  }

  async function handleConfirmDelete() {
    if (!doubtToDelete) return;
    setActionError(null);
    try {
      await removeDoubt.mutateAsync(doubtToDelete.id);
      setDoubtToDelete(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to delete doubt.");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        icon={HelpCircle}
        title="Doubts"
        description="Capture unclear questions, link them to sessions or notes, and record solutions."
        badgeText={
          totalCount > 0 ? `${totalCount} ${totalCount === 1 ? "doubt" : "doubts"}` : undefined
        }
        actions={
          <Button size="sm" onClick={openCreateDialog}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Doubt</span>
          </Button>
        }
      />

      {/* Search & Status Filters */}
      <section
        aria-label="Filter doubts"
        className="rounded-2xl border border-border bg-card p-4 shadow-2xs space-y-4 sm:p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex-1 space-y-1">
            <Label htmlFor="doubts-search">Search Questions &amp; Solutions</Label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="doubts-search"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setPage(1);
                }}
                placeholder="Search questions, explanations, or solutions..."
                className="pl-9"
              />
            </div>
          </div>

          {hasActiveFilters && (
            <Button variant="outline" size="sm" onClick={clearFilters}>
              <X className="h-4 w-4" aria-hidden="true" />
              <span>Clear Filters</span>
            </Button>
          )}
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by doubt status">
          {STATUS_FILTERS.map(({ value, label }) => (
            <Button
              key={value}
              type="button"
              size="sm"
              variant={statusFilter === value ? "default" : "outline"}
              onClick={() => {
                setStatusFilter(value);
                setPage(1);
              }}
            >
              {label}
            </Button>
          ))}
        </div>
      </section>

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      {doubtsQuery.isLoading ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading doubts">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
      ) : doubtsQuery.isError ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-card p-6 text-center shadow-2xs"
        >
          <p className="text-sm font-medium text-destructive">
            {doubtsQuery.error instanceof Error
              ? doubtsQuery.error.message
              : "Failed to load doubts."}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => void doubtsQuery.refetch()}
          >
            Retry
          </Button>
        </div>
      ) : doubts.length === 0 ? (
        <section className="rounded-xl border border-dashed border-border bg-card p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <HelpCircle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-semibold tracking-tight">
            {hasActiveFilters ? "No matching doubts" : "No doubts recorded yet"}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            {hasActiveFilters
              ? "Try changing the status filter or clearing search criteria."
              : "Capture unclear concepts during study so you can revisit and resolve them."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {hasActiveFilters ? (
              <Button variant="outline" onClick={clearFilters}>
                Clear Filters
              </Button>
            ) : (
              <Button onClick={openCreateDialog}>Record First Doubt</Button>
            )}
          </div>
        </section>
      ) : (
        <div className="space-y-4">
          <ul className="space-y-3" aria-label="Doubts list">
            {doubts.map((doubt) => (
              <li
                key={doubt.id}
                className="rounded-2xl border border-border bg-card p-5 shadow-xs transition-colors hover:border-primary/40 space-y-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <DoubtStatusBadge status={doubt.status} />
                      <span className="inline-flex items-center gap-1 rounded-md bg-secondary/70 px-2 py-0.5 text-xs text-muted-foreground">
                        <Calendar className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                        <span>{format(parseISO(doubt.created_at), "MMM d, yyyy")}</span>
                      </span>
                      {doubt.study_sessions && (
                        <Badge variant="outline">
                          {doubt.study_sessions.subject || "Study"} (
                          {doubt.study_sessions.session_date})
                        </Badge>
                      )}
                      {doubt.learning_notes && (
                        <Badge variant="violet">
                          <BookOpen className="h-3 w-3" aria-hidden="true" />
                          <span>{doubt.learning_notes.title}</span>
                        </Badge>
                      )}
                    </div>
                    <h2 className="whitespace-pre-wrap text-base font-semibold tracking-tight text-foreground sm:text-lg">
                      {doubt.question}
                    </h2>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {doubt.status !== "resolved" && (
                      <Button
                        size="sm"
                        onClick={() => void handleQuickResolve(doubt)}
                        disabled={editDoubt.isPending}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Resolve</span>
                      </Button>
                    )}
                    <Button asChild variant="outline" size="sm">
                      <Link
                        to={`/revision?new=1&topic=${encodeURIComponent(doubt.question.slice(0, 120))}${doubt.learning_note_id ? `&noteId=${doubt.learning_note_id}` : ""}`}
                      >
                        <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Revise</span>
                      </Link>
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => openEditDialog(doubt)}
                      aria-label={`Edit doubt: ${doubt.question}`}
                      className="h-9 w-9"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setDoubtToDelete(doubt)}
                      aria-label={`Delete doubt: ${doubt.question}`}
                      className="h-9 w-9 text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                {doubt.explanation && (
                  <div className="rounded-xl border border-border/80 bg-background/70 px-4 py-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Explanation / Context
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                      {doubt.explanation}
                    </p>
                  </div>
                )}

                {doubt.solution && (
                  <div className="rounded-xl border border-emerald-500/25 border-l-4 border-l-emerald-500 bg-emerald-500/10 px-4 py-3">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Solution</span>
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                      {doubt.solution}
                    </p>
                  </div>
                )}
              </li>
            ))}
          </ul>

          <PaginationControls
            page={page}
            pageSize={DOUBTS_PAGE_SIZE}
            totalCount={totalCount}
            onPageChange={setPage}
            isLoading={doubtsQuery.isFetching}
          />
        </div>
      )}

      <DoubtDialog
        open={dialogOpen}
        onOpenChange={handleDialogOpenChange}
        initialDoubt={editingDoubt}
        defaultSessionId={initialSessionParam}
        defaultNoteId={initialNoteParam}
        sessionOptions={sessionOptions}
        noteOptions={noteOptions}
        isSaving={addDoubt.isPending || editDoubt.isPending}
        errorMessage={actionError}
        onSave={handleSaveDoubt}
      />

      <Dialog
        open={Boolean(doubtToDelete)}
        onOpenChange={(open) => !open && setDoubtToDelete(null)}
      >
        <DialogContent position="center" className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Doubt</DialogTitle>
            <DialogDescription>Permanently remove this doubt from your tracker?</DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDoubtToDelete(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleConfirmDelete()}
              disabled={removeDoubt.isPending}
            >
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
