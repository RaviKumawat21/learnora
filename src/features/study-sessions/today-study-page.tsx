import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  BookOpen,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  FastForward,
  HelpCircle,
  Pause,
  Pencil,
  Play,
  Plus,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/feedback/page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/features/auth/use-auth";
import { useScheduleSlots } from "@/features/schedule/use-schedule";
import { SessionGoalInline } from "@/features/study-sessions/session-goal-inline";
import { SessionStatusBadge } from "@/features/study-sessions/session-status-badge";
import { type DailyPlanItem, buildDailyPlan } from "@/features/study-sessions/sessions-api";
import {
  type SessionDialogDraft,
  StudySessionDialog,
} from "@/features/study-sessions/study-session-dialog";
import {
  useStudySessionMutations,
  useStudySessionsByDate,
} from "@/features/study-sessions/use-sessions";
import {
  DEFAULT_TIMEZONE,
  formatDisplayDate,
  formatMinutesLabel,
  formatTime12h,
  getLocalDateString,
  shiftDateString,
} from "@/lib/date/local-date";
import type { StudySessionFormValues } from "@/lib/validation/study-session";
import type { SessionStatus } from "@/types/database";

export default function TodayStudyPage() {
  const { profile } = useAuth();
  const timezone = profile?.timezone || DEFAULT_TIMEZONE;
  const todayStr = useMemo(() => getLocalDateString(timezone), [timezone]);
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);

  const slotsQuery = useScheduleSlots();
  const sessionsQuery = useStudySessionsByDate(selectedDate);
  const { createSession, updateSession, removeSession, transitionStatus, saveGoalAndResources } =
    useStudySessionMutations(selectedDate);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingDraft, setEditingDraft] = useState<SessionDialogDraft | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const { items, totals } = useMemo(
    () => buildDailyPlan(slotsQuery.data ?? [], sessionsQuery.data ?? []),
    [slotsQuery.data, sessionsQuery.data],
  );

  const isLoading = slotsQuery.isLoading || sessionsQuery.isLoading;
  const loadError = slotsQuery.error ?? sessionsQuery.error;
  const isMutating =
    createSession.isPending ||
    updateSession.isPending ||
    removeSession.isPending ||
    transitionStatus.isPending;

  function openNewCustomSession() {
    setActionError(null);
    setEditingDraft({
      sessionId: null,
      start_time: "09:00",
      end_time: "10:00",
      subject: "",
      topic: "",
      learning_target: "",
      learning_resources: "",
      planned_minutes: 60,
      actual_minutes: 0,
      focus_score: null,
      status: "not_started",
    });
    setDialogOpen(true);
  }

  function openEditItem(item: DailyPlanItem) {
    setActionError(null);
    setEditingDraft({
      sessionId: item.session?.id ?? null,
      start_time: item.startTime,
      end_time: item.endTime,
      subject: item.session?.subject ?? (item.slot?.activity || ""),
      topic: item.session?.topic ?? "",
      learning_target: item.session?.learning_target ?? "",
      learning_resources: item.session?.learning_resources ?? "",
      planned_minutes: item.plannedMinutes,
      actual_minutes: item.actualMinutes,
      focus_score: item.session?.focus_score ?? null,
      status: item.status,
    });
    setDialogOpen(true);
  }

  async function handleSaveInlineGoal(
    item: DailyPlanItem,
    values: { learning_target: string; learning_resources: string },
  ) {
    setActionError(null);
    await saveGoalAndResources.mutateAsync({
      item,
      learning_target: values.learning_target,
      learning_resources: values.learning_resources,
    });
  }

  async function handleQuickStatus(item: DailyPlanItem, nextStatus: SessionStatus) {
    setActionError(null);
    try {
      await transitionStatus.mutateAsync({ item, nextStatus });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to update study session.");
    }
  }

  async function handleSaveDialog(values: StudySessionFormValues) {
    setActionError(null);
    try {
      if (editingDraft?.sessionId) {
        await updateSession.mutateAsync({
          id: editingDraft.sessionId,
          updates: values,
        });
      } else {
        await createSession.mutateAsync(values);
      }
      setDialogOpen(false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to save study session.");
    }
  }

  async function handleDeleteSession(sessionId: string) {
    setActionError(null);
    try {
      await removeSession.mutateAsync(sessionId);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to remove study session.");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Today's Study"
        description={`Track study blocks for ${formatDisplayDate(selectedDate)} (${timezone}).`}
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link to="/schedule">Edit Schedule</Link>
            </Button>
            <Button size="sm" onClick={openNewCustomSession}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Session</span>
            </Button>
          </>
        }
      />

      {/* Date navigation bar */}
      <section
        aria-label="Study date selector"
        className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setSelectedDate((prev) => shiftDateString(prev, -1))}
            aria-label="Previous day"
            className="h-10 w-10"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            variant={selectedDate === todayStr ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedDate(todayStr)}
            className="min-h-10"
          >
            Today
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setSelectedDate((prev) => shiftDateString(prev, 1))}
            aria-label="Next day"
            className="h-10 w-10"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <Input
            type="date"
            aria-label="Select study date"
            value={selectedDate}
            onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            className="min-h-10 w-full sm:w-auto"
          />
        </div>
      </section>

      {/* Daily study summary */}
      <section aria-label="Selected day summary" className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-4 shadow-2xs">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Focused Study Planned
          </p>
          <p className="mt-2 text-xl font-semibold">
            {formatMinutesLabel(totals.plannedStudyMinutes)}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-2xs">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Study Time Logged
          </p>
          <p className="mt-2 text-xl font-semibold">
            {formatMinutesLabel(totals.completedStudyMinutes)}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-2xs">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Completed Study Blocks
          </p>
          <p className="mt-2 text-xl font-semibold">
            {totals.completedStudyBlocks} / {totals.totalStudyBlocks}
          </p>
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

      {isLoading ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading daily study blocks">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
      ) : loadError ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-card p-6 text-center shadow-2xs"
        >
          <p className="text-sm font-medium text-destructive">
            {loadError instanceof Error ? loadError.message : "Failed to load daily study data."}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => {
              void slotsQuery.refetch();
              void sessionsQuery.refetch();
            }}
          >
            Retry
          </Button>
        </div>
      ) : items.length === 0 ? (
        <section className="rounded-xl border border-dashed border-border bg-card p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <Clock className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-semibold tracking-tight">
            No study blocks planned for this date
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            Configure your daily timetable in Schedule or add an ad-hoc study session right here.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button onClick={openNewCustomSession}>Add Session</Button>
            <Button asChild variant="outline">
              <Link to="/schedule">Configure Schedule</Link>
            </Button>
          </div>
        </section>
      ) : (
        <ul className="space-y-3" aria-label="Daily study blocks">
          {items.map((item) => {
            if (!item.countsTowardStudy) {
              return (
                <li
                  key={item.key}
                  className="flex flex-col gap-2 rounded-xl border border-border/70 bg-secondary/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-muted-foreground">
                      {formatTime12h(item.startTime)} – {formatTime12h(item.endTime)}
                    </span>
                    <span className="text-sm font-medium text-foreground">{item.title}</span>
                    <Badge variant="outline">
                      {item.activityType === "wellness" ? "Wellness" : "Break"}
                    </Badge>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    Excluded from focused study time
                  </span>
                </li>
              );
            }

            return (
              <li
                key={item.key}
                className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-2xs"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {formatTime12h(item.startTime)} – {formatTime12h(item.endTime)}
                      </span>
                      <SessionStatusBadge status={item.status} />
                      <Badge variant="outline">
                        {formatMinutesLabel(item.actualMinutes)} /{" "}
                        {formatMinutesLabel(item.plannedMinutes)}
                      </Badge>
                      {item.session?.focus_score && (
                        <Badge variant="secondary">Focus {item.session.focus_score}/5</Badge>
                      )}
                    </div>

                    <p className="text-sm font-medium text-foreground">
                      {item.session?.subject || item.title}
                    </p>
                    {item.session?.topic && (
                      <p className="text-xs text-muted-foreground">{item.session.topic}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {item.status === "not_started" && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => void handleQuickStatus(item, "in_progress")}
                          disabled={isMutating}
                        >
                          <Play className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Start</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void handleQuickStatus(item, "done")}
                          disabled={isMutating}
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Done</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void handleQuickStatus(item, "skipped")}
                          disabled={isMutating}
                        >
                          <FastForward className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Skip</span>
                        </Button>
                      </>
                    )}

                    {item.status === "in_progress" && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => void handleQuickStatus(item, "done")}
                          disabled={isMutating}
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Finish</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void handleQuickStatus(item, "partial")}
                          disabled={isMutating}
                        >
                          <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Partial</span>
                        </Button>
                      </>
                    )}

                    {item.session && (
                      <>
                        <Button asChild size="sm" variant="outline">
                          <Link to={`/journal?new=1&sessionId=${item.session.id}`}>
                            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Note</span>
                          </Link>
                        </Button>
                        <Button asChild size="sm" variant="outline">
                          <Link to={`/doubts?new=1&sessionId=${item.session.id}`}>
                            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Doubt</span>
                          </Link>
                        </Button>
                      </>
                    )}

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openEditItem(item)}
                      disabled={isMutating}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </Button>

                    {item.session && (
                      <Button
                        size="icon"
                        variant="outline"
                        onClick={() => void handleDeleteSession(item.session!.id)}
                        disabled={isMutating}
                        aria-label={`Delete ${item.title}`}
                        className="h-9 w-9 text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                </div>

                <SessionGoalInline
                  key={`${item.key}-${item.session?.learning_target ?? ""}-${item.session?.learning_resources ?? ""}`}
                  item={item}
                  isSaving={saveGoalAndResources.isPending}
                  onSave={handleSaveInlineGoal}
                />
              </li>
            );
          })}
        </ul>
      )}

      <StudySessionDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        draft={editingDraft}
        isSaving={createSession.isPending || updateSession.isPending}
        errorMessage={actionError}
        onSave={handleSaveDialog}
      />
    </div>
  );
}
