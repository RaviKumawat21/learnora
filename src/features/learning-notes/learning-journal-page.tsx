import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckSquare,
  Code2,
  HelpCircle,
  Lightbulb,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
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
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { LearningNoteDialog } from "@/features/learning-notes/learning-note-dialog";
import {
  JOURNAL_PAGE_SIZE,
  type LearningNoteWithSession,
} from "@/features/learning-notes/notes-api";
import {
  useLearningNoteMutations,
  useLearningNotes,
  useSessionLinkOptions,
} from "@/features/learning-notes/use-notes";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { formatTime12h } from "@/lib/date/local-date";
import type { LearningNoteFormValues } from "@/lib/validation/learning-note";
import { isNetworkError } from "@/offline/sync-queue";
import { useOptionalOfflineSync } from "@/offline/use-offline-sync";
import { format, parseISO } from "date-fns";

export default function LearningJournalPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSessionParam = searchParams.get("sessionId") ?? "";
  const shouldOpenNew = searchParams.get("new") === "1";

  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [topicFilter, setTopicFilter] = useState("");
  const [sessionFilter, setSessionFilter] = useState(initialSessionParam);

  const debouncedSearch = useDebouncedValue(searchInput, 250);
  const debouncedSubject = useDebouncedValue(subjectFilter, 250);
  const debouncedTopic = useDebouncedValue(topicFilter, 250);

  const [dialogOpen, setDialogOpen] = useState(shouldOpenNew);
  const [editingNote, setEditingNote] = useState<LearningNoteWithSession | null>(null);
  const [noteToDelete, setNoteToDelete] = useState<LearningNoteWithSession | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const offlineSync = useOptionalOfflineSync();

  const notesQuery = useLearningNotes({
    page,
    pageSize: JOURNAL_PAGE_SIZE,
    search: debouncedSearch,
    date: dateFilter,
    subject: debouncedSubject,
    topic: debouncedTopic,
    sessionId: sessionFilter,
  });
  const sessionOptionsQuery = useSessionLinkOptions();
  const { createNote, updateNote, removeNote } = useLearningNoteMutations();

  const notes = notesQuery.data?.notes ?? [];
  const totalCount = notesQuery.data?.totalCount ?? 0;
  const linkedDoubtsByNote = notesQuery.data?.linkedDoubtsByNote ?? {};
  const sessionOptions = sessionOptionsQuery.data ?? [];

  const hasActiveFilters = Boolean(
    searchInput || dateFilter || subjectFilter || topicFilter || sessionFilter,
  );

  function clearFilters() {
    setSearchInput("");
    setDateFilter("");
    setSubjectFilter("");
    setTopicFilter("");
    setSessionFilter("");
    setPage(1);
    if (searchParams.has("sessionId")) {
      const next = new URLSearchParams(searchParams);
      next.delete("sessionId");
      setSearchParams(next, { replace: true });
    }
  }

  function openCreateDialog() {
    setActionError(null);
    setEditingNote(null);
    setDialogOpen(true);
  }

  function openEditDialog(note: LearningNoteWithSession) {
    setActionError(null);
    setEditingNote(note);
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

  async function handleSaveNote(values: LearningNoteFormValues): Promise<boolean> {
    setActionError(null);
    const payload = {
      session_id: values.session_id ? values.session_id : null,
      title: values.title,
      content: values.content,
      key_takeaway: values.key_takeaway,
      example: values.example,
    };

    if (offlineSync && !offlineSync.isOnline) {
      try {
        await offlineSync.queueWrite({
          entity: "learning_note",
          recordId: editingNote?.id ?? null,
          payload,
          expectedUpdatedAt: editingNote?.updated_at ?? null,
        });
        handleDialogOpenChange(false);
        return true;
      } catch (err) {
        setActionError(err instanceof Error ? err.message : "Failed to save local draft.");
        return false;
      }
    }

    try {
      if (editingNote) {
        await updateNote.mutateAsync({ id: editingNote.id, values });
      } else {
        await createNote.mutateAsync(values);
        setPage(1);
      }
      handleDialogOpenChange(false);
      return true;
    } catch (err) {
      if (offlineSync && isNetworkError(err)) {
        try {
          await offlineSync.queueWrite({
            entity: "learning_note",
            recordId: editingNote?.id ?? null,
            payload,
            expectedUpdatedAt: editingNote?.updated_at ?? null,
          });
          handleDialogOpenChange(false);
          return true;
        } catch {
          // Fall through to error alert
        }
      }
      setActionError(err instanceof Error ? err.message : "Failed to save learning note.");
      return false;
    }
  }

  async function handleConfirmDelete() {
    if (!noteToDelete) return;
    setActionError(null);
    try {
      await removeNote.mutateAsync(noteToDelete.id);
      setNoteToDelete(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to delete learning note.");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        icon={BookOpen}
        title="Learning Journal"
        description="Chronological learning records capturing concept explanations, key takeaways, and examples."
        badgeText={
          totalCount > 0 ? `${totalCount} ${totalCount === 1 ? "note" : "notes"}` : undefined
        }
        actions={
          <Button size="sm" onClick={openCreateDialog}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Note</span>
          </Button>
        }
      />

      {/* Search & filters */}
      <section
        aria-label="Filter learning notes"
        className="rounded-2xl border border-border bg-card p-4 shadow-2xs space-y-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/15 text-primary">
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <h2 className="text-sm font-semibold tracking-tight">Search &amp; Filters</h2>
          </div>
          {hasActiveFilters && (
            <Button variant="outline" size="sm" onClick={clearFilters}>
              <X className="h-4 w-4" aria-hidden="true" />
              <span>Clear Filters</span>
            </Button>
          )}
        </div>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1">
            <Label htmlFor="journal-search">Search</Label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="journal-search"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setPage(1);
                }}
                placeholder="Keyword in title or notes..."
                className="pl-9"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="journal-date-filter">Date</Label>
            <Input
              id="journal-date-filter"
              type="date"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="journal-subject-filter">Subject</Label>
            <Input
              id="journal-subject-filter"
              value={subjectFilter}
              onChange={(e) => {
                setSubjectFilter(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by session subject"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="journal-topic-filter">Topic</Label>
            <Input
              id="journal-topic-filter"
              value={topicFilter}
              onChange={(e) => {
                setTopicFilter(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by session topic"
            />
          </div>
        </div>

        <div className="w-full space-y-1 sm:max-w-sm">
          <Label htmlFor="journal-session-filter">Study Session</Label>
          <Select
            id="journal-session-filter"
            value={sessionFilter}
            onChange={(e) => {
              setSessionFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All sessions</option>
            {sessionOptions.map((session) => (
              <option key={session.id} value={session.id}>
                {session.session_date} · {session.subject || "Study"}
                {session.topic ? ` — ${session.topic}` : ""}
              </option>
            ))}
          </Select>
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

      {notesQuery.isLoading ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading learning notes">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      ) : notesQuery.isError ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-card p-6 text-center shadow-2xs"
        >
          <p className="text-sm font-medium text-destructive">
            {notesQuery.error instanceof Error
              ? notesQuery.error.message
              : "Failed to load learning notes."}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => void notesQuery.refetch()}
          >
            Retry
          </Button>
        </div>
      ) : notes.length === 0 ? (
        <section className="rounded-xl border border-dashed border-border bg-card p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <BookOpen className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-semibold tracking-tight">
            {hasActiveFilters ? "No matching learning notes" : "No learning notes yet"}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            {hasActiveFilters
              ? "Try adjusting your search keywords or clearing filters."
              : "Capture what you actually learned from a study session—concepts, takeaways, and examples."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {hasActiveFilters ? (
              <Button variant="outline" onClick={clearFilters}>
                Clear Filters
              </Button>
            ) : (
              <Button onClick={openCreateDialog}>Add First Learning Note</Button>
            )}
          </div>
        </section>
      ) : (
        <div className="space-y-4">
          <ul className="space-y-3" aria-label="Learning journal entries">
            {notes.map((note) => {
              const linkedDoubts = linkedDoubtsByNote[note.id] ?? [];
              const session = note.study_sessions;

              return (
                <li
                  key={note.id}
                  className="rounded-2xl border border-border bg-card p-5 shadow-xs transition-colors hover:border-primary/40 space-y-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1 rounded-md bg-secondary/70 px-2 py-0.5 font-medium text-muted-foreground">
                          <Calendar className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                          <span>{format(parseISO(note.created_at), "MMM d, yyyy · h:mm a")}</span>
                        </span>
                        {session && (
                          <Badge variant="violet">
                            {session.subject || "Study"}
                            {session.topic ? ` · ${session.topic}` : ""} (
                            {formatTime12h(session.start_time)})
                          </Badge>
                        )}
                      </div>
                      <h2 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
                        {note.title}
                      </h2>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      <Button asChild variant="outline" size="sm">
                        <Link
                          to={`/revision?new=1&noteId=${note.id}&topic=${encodeURIComponent(note.title)}`}
                        >
                          <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Revise</span>
                        </Link>
                      </Button>
                      <Button asChild variant="outline" size="sm">
                        <Link to={`/doubts?new=1&noteId=${note.id}`}>
                          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Add Doubt</span>
                        </Link>
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => openEditDialog(note)}
                        aria-label={`Edit ${note.title}`}
                        className="h-9 w-9"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => setNoteToDelete(note)}
                        aria-label={`Delete ${note.title}`}
                        className="h-9 w-9 text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>

                  {note.content && (
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                      {note.content}
                    </p>
                  )}

                  {note.key_takeaway && (
                    <div className="rounded-xl border border-primary/25 border-l-4 border-l-primary bg-primary/10 px-4 py-3">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-primary">
                        <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Key Takeaway</span>
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                        {note.key_takeaway}
                      </p>
                    </div>
                  )}

                  {note.example && (
                    <div className="rounded-xl border border-border/80 bg-background/70 px-4 py-3">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-sky-400">
                        <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Example</span>
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                        {note.example}
                      </p>
                    </div>
                  )}

                  {linkedDoubts.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
                      <span className="text-xs font-medium text-muted-foreground">
                        Related doubts:
                      </span>
                      {linkedDoubts.map((doubt) => (
                        <Link key={doubt.id} to={`/doubts?noteId=${note.id}`}>
                          <Badge variant={doubt.status === "resolved" ? "secondary" : "violet"}>
                            {doubt.question.slice(0, 48)}
                            {doubt.question.length > 48 ? "…" : ""} (
                            {doubt.status.replace("_", " ")})
                          </Badge>
                        </Link>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          <PaginationControls
            page={page}
            pageSize={JOURNAL_PAGE_SIZE}
            totalCount={totalCount}
            onPageChange={setPage}
            isLoading={notesQuery.isFetching}
          />
        </div>
      )}

      <LearningNoteDialog
        open={dialogOpen}
        onOpenChange={handleDialogOpenChange}
        initialNote={editingNote}
        defaultSessionId={initialSessionParam}
        sessionOptions={sessionOptions}
        isSaving={createNote.isPending || updateNote.isPending}
        errorMessage={actionError}
        onSave={handleSaveNote}
      />

      <Dialog open={Boolean(noteToDelete)} onOpenChange={(open) => !open && setNoteToDelete(null)}>
        <DialogContent position="center" className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Learning Note</DialogTitle>
            <DialogDescription>
              Permanently delete &ldquo;{noteToDelete?.title}&rdquo;? Linked doubts and revision
              tasks will remain intact.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setNoteToDelete(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleConfirmDelete()}
              disabled={removeNote.isPending}
            >
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
