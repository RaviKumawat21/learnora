import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  CheckSquare,
  Pencil,
  Plus,
  RotateCcw,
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
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/features/auth/use-auth";
import { useNoteLinkOptions } from "@/features/doubts/use-doubts";
import { RevisionPriorityBadge, RevisionStatusBadge } from "@/features/revisions/revision-badges";
import { RevisionTaskDialog } from "@/features/revisions/revision-task-dialog";
import {
  REVISIONS_PAGE_SIZE,
  type RevisionTaskWithNote,
  type RevisionViewFilter,
  classifyRevisionBucket,
} from "@/features/revisions/revisions-api";
import { useRevisionMutations, useRevisionTasks } from "@/features/revisions/use-revisions";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  DEFAULT_TIMEZONE,
  formatDisplayDate,
  getLocalDateString,
  shiftDateString,
} from "@/lib/date/local-date";
import { cn } from "@/lib/utils";
import type { RevisionTaskFormValues } from "@/lib/validation/revision";
import type { RevisionPriority } from "@/types/database";

const VIEW_FILTERS: readonly { value: RevisionViewFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "overdue", label: "Overdue" },
  { value: "upcoming", label: "Due Today & Upcoming" },
  { value: "completed", label: "Completed" },
];

const BUCKET_SECTIONS: readonly {
  key: ReturnType<typeof classifyRevisionBucket>;
  title: string;
  accentClass: string;
}[] = [
  { key: "overdue", title: "Needs Attention (Overdue)", accentClass: "text-destructive" },
  { key: "due_today", title: "Due Today", accentClass: "text-primary" },
  { key: "upcoming", title: "Upcoming Schedule", accentClass: "text-sky-600 dark:text-sky-400" },
  {
    key: "completed",
    title: "Completed Revisions",
    accentClass: "text-emerald-600 dark:text-emerald-400",
  },
];

export default function RevisionPlannerPage() {
  const { profile } = useAuth();
  const timezone = profile?.timezone || DEFAULT_TIMEZONE;
  const todayStr = useMemo(() => getLocalDateString(timezone), [timezone]);

  const [searchParams, setSearchParams] = useSearchParams();
  const initialNoteParam = searchParams.get("noteId") ?? "";
  const initialTopicParam = searchParams.get("topic") ?? "";
  const shouldOpenNew = searchParams.get("new") === "1";

  const [page, setPage] = useState(1);
  const [viewFilter, setViewFilter] = useState<RevisionViewFilter>("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | RevisionPriority>("all");
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebouncedValue(searchInput, 250);

  const [dialogOpen, setDialogOpen] = useState(shouldOpenNew);
  const [editingTask, setEditingTask] = useState<RevisionTaskWithNote | null>(null);
  const [taskToDelete, setTaskToDelete] = useState<RevisionTaskWithNote | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const tasksQuery = useRevisionTasks({
    page,
    pageSize: REVISIONS_PAGE_SIZE,
    todayDate: todayStr,
    viewFilter,
    priorityFilter,
    search: debouncedSearch,
  });
  const noteOptionsQuery = useNoteLinkOptions();
  const { addRevision, editRevision, removeRevision } = useRevisionMutations();

  const tasks = tasksQuery.data?.tasks ?? [];
  const totalCount = tasksQuery.data?.totalCount ?? 0;
  const noteOptions = noteOptionsQuery.data ?? [];

  const hasActiveFilters = Boolean(searchInput || viewFilter !== "all" || priorityFilter !== "all");

  function clearFilters() {
    setSearchInput("");
    setViewFilter("all");
    setPriorityFilter("all");
    setPage(1);
  }

  function handleDialogOpenChange(nextOpen: boolean) {
    setDialogOpen(nextOpen);
    if (!nextOpen && (searchParams.has("new") || searchParams.has("topic"))) {
      const next = new URLSearchParams(searchParams);
      next.delete("new");
      next.delete("topic");
      next.delete("noteId");
      setSearchParams(next, { replace: true });
    }
  }

  function openCreateDialog() {
    setActionError(null);
    setEditingTask(null);
    setDialogOpen(true);
  }

  function openEditDialog(task: RevisionTaskWithNote) {
    setActionError(null);
    setEditingTask(task);
    setDialogOpen(true);
  }

  async function handleSaveTask(values: RevisionTaskFormValues) {
    setActionError(null);
    try {
      if (editingTask) {
        await editRevision.mutateAsync({ id: editingTask.id, values });
      } else {
        await addRevision.mutateAsync(values);
        setPage(1);
      }
      handleDialogOpenChange(false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to save revision task.");
    }
  }

  async function handleToggleComplete(task: RevisionTaskWithNote) {
    setActionError(null);
    try {
      await editRevision.mutateAsync({
        id: task.id,
        values: {
          status: task.status === "completed" ? "pending" : "completed",
        },
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to update revision status.");
    }
  }

  async function handleRescheduleDays(task: RevisionTaskWithNote, addDays: number) {
    setActionError(null);
    const baseDate = task.due_date < todayStr ? todayStr : task.due_date;
    const nextDate = shiftDateString(baseDate, addDays);
    try {
      await editRevision.mutateAsync({
        id: task.id,
        values: {
          due_date: nextDate,
          status: task.status === "completed" ? "pending" : task.status,
        },
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to reschedule revision task.");
    }
  }

  async function handleConfirmDelete() {
    if (!taskToDelete) return;
    setActionError(null);
    try {
      await removeRevision.mutateAsync(taskToDelete.id);
      setTaskToDelete(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to delete revision task.");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        icon={CheckSquare}
        title="Revision Planner"
        description={`Manage due dates and priorities for spaced revision tasks (today: ${formatDisplayDate(todayStr)}).`}
        badgeText={
          totalCount > 0 ? `${totalCount} ${totalCount === 1 ? "task" : "tasks"}` : undefined
        }
        actions={
          <Button size="sm" onClick={openCreateDialog}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Schedule Revision</span>
          </Button>
        }
      />

      {/* Filters */}
      <section aria-label="Filter revision tasks" className="surface p-4 space-y-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1 sm:col-span-2 lg:col-span-1">
            <Label htmlFor="revision-search">Search Topic</Label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="revision-search"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setPage(1);
                }}
                placeholder="Search revision topics..."
                className="pl-9"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="revision-priority-filter">Priority</Label>
            <Select
              id="revision-priority-filter"
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value as "all" | RevisionPriority);
                setPage(1);
              }}
            >
              <option value="all">All priorities</option>
              <option value="high">High priority</option>
              <option value="medium">Medium priority</option>
              <option value="low">Low priority</option>
            </Select>
          </div>

          <div className="flex items-end">
            {hasActiveFilters && (
              <Button variant="outline" size="sm" onClick={clearFilters}>
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Clear Filters</span>
              </Button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by due status">
          {VIEW_FILTERS.map(({ value, label }) => (
            <Button
              key={value}
              type="button"
              size="sm"
              variant={viewFilter === value ? "default" : "outline"}
              onClick={() => {
                setViewFilter(value);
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
          className="flex items-start gap-2.5 rounded-2xl border border-destructive/30 bg-destructive/8 p-3.5 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      {tasksQuery.isLoading ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading revision tasks">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
      ) : tasksQuery.isError ? (
        <div role="alert" className="surface border-destructive/30 p-6 text-center">
          <p className="text-sm font-medium text-destructive">
            {tasksQuery.error instanceof Error
              ? tasksQuery.error.message
              : "Failed to load revision tasks."}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => void tasksQuery.refetch()}
          >
            Retry
          </Button>
        </div>
      ) : tasks.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-border bg-card/60 p-10 text-center backdrop-blur">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand text-primary-foreground shadow-glow ring-1 ring-inset ring-white/20">
            <CheckSquare className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-bold tracking-tight">
            {hasActiveFilters ? "No matching revision tasks" : "No revision tasks scheduled"}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            {hasActiveFilters
              ? "Try switching filters or clearing search."
              : "Create revision reminders directly here or from any Learning Journal note."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {hasActiveFilters ? (
              <Button variant="outline" onClick={clearFilters}>
                Clear Filters
              </Button>
            ) : (
              <Button onClick={openCreateDialog}>Schedule First Revision</Button>
            )}
          </div>
        </section>
      ) : (
        <div className="space-y-5">
          {BUCKET_SECTIONS.map((section) => {
            const groupTasks = tasks.filter(
              (task) => classifyRevisionBucket(task, todayStr) === section.key,
            );
            if (groupTasks.length === 0) return null;

            return (
              <section key={section.key} className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 px-1">
                  <h2
                    className={cn(
                      "text-xs font-semibold uppercase tracking-wider",
                      section.accentClass,
                    )}
                  >
                    {section.title}
                  </h2>
                  <Badge variant="outline">{groupTasks.length}</Badge>
                </div>

                <ul className="space-y-3" aria-label={`${section.title} revision tasks`}>
                  {groupTasks.map((task) => {
                    const bucket = section.key;

                    return (
                      <li
                        key={task.id}
                        className={cn(
                          "relative flex flex-col gap-3 overflow-hidden rounded-2xl border border-l-4 bg-card p-4 pl-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm lg:flex-row lg:items-center lg:justify-between",
                          bucket === "overdue" &&
                            "border-destructive/30 border-l-destructive bg-gradient-to-r from-destructive/8 to-card",
                          bucket === "due_today" &&
                            "border-primary/30 border-l-primary bg-gradient-to-r from-primary/10 to-card",
                          bucket === "upcoming" && "border-border border-l-sky-500",
                          bucket === "completed" &&
                            "border-border/70 border-l-emerald-500 bg-card/70 opacity-80",
                        )}
                      >
                        <div className="min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <RevisionStatusBadge status={task.status} bucket={bucket} />
                            <RevisionPriorityBadge priority={task.priority} />
                            <Badge variant="outline">
                              <Calendar className="h-3 w-3" aria-hidden="true" />
                              <span>
                                {bucket === "due_today"
                                  ? "Due today"
                                  : formatDisplayDate(task.due_date)}
                              </span>
                            </Badge>
                            {task.learning_notes && (
                              <Badge variant="violet">
                                <BookOpen className="h-3 w-3" aria-hidden="true" />
                                <span>{task.learning_notes.title}</span>
                              </Badge>
                            )}
                          </div>
                          <p
                            className={
                              task.status === "completed"
                                ? "text-base font-medium text-muted-foreground line-through"
                                : "text-base font-bold tracking-tight text-foreground"
                            }
                          >
                            {task.topic}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <Button
                            size="sm"
                            variant={task.status === "completed" ? "outline" : "default"}
                            onClick={() => void handleToggleComplete(task)}
                            disabled={editRevision.isPending}
                          >
                            {task.status === "completed" ? (
                              <>
                                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Reopen</span>
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Complete</span>
                              </>
                            )}
                          </Button>

                          {task.status !== "completed" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => void handleRescheduleDays(task, 1)}
                              disabled={editRevision.isPending}
                              title="Reschedule by +1 day"
                            >
                              <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>+1d</span>
                            </Button>
                          )}

                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => openEditDialog(task)}
                            aria-label={`Edit ${task.topic}`}
                            className="h-9 w-9"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>

                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => setTaskToDelete(task)}
                            aria-label={`Delete ${task.topic}`}
                            className="h-9 w-9 text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}

          <PaginationControls
            page={page}
            pageSize={REVISIONS_PAGE_SIZE}
            totalCount={totalCount}
            onPageChange={setPage}
            isLoading={tasksQuery.isFetching}
          />
        </div>
      )}

      <RevisionTaskDialog
        open={dialogOpen}
        onOpenChange={handleDialogOpenChange}
        initialTask={editingTask}
        defaultNoteId={initialNoteParam}
        defaultTopic={initialTopicParam}
        defaultDueDate={shiftDateString(todayStr, 1)}
        noteOptions={noteOptions}
        isSaving={addRevision.isPending || editRevision.isPending}
        errorMessage={actionError}
        onSave={handleSaveTask}
      />

      <Dialog open={Boolean(taskToDelete)} onOpenChange={(open) => !open && setTaskToDelete(null)}>
        <DialogContent position="center" className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Revision Task</DialogTitle>
            <DialogDescription>
              Remove &ldquo;{taskToDelete?.topic}&rdquo; from your revision planner?
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setTaskToDelete(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleConfirmDelete()}
              disabled={removeRevision.isPending}
            >
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
