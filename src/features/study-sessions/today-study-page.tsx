import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  FastForward,
  Flame,
  HelpCircle,
  Maximize2,
  Pause,
  Pencil,
  Play,
  Plus,
  Sparkles,
  Timer,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/feedback/page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { useAuth } from "@/features/auth/use-auth";
import { ActiveSessionCard } from "@/features/dashboard/active-session-card";
import { useScheduleSlots } from "@/features/schedule/use-schedule";
import { FullScreenCountdownModal } from "@/features/study-sessions/fullscreen-countdown-modal";
import { SessionGoalInline } from "@/features/study-sessions/session-goal-inline";
import { SessionStatusBadge } from "@/features/study-sessions/session-status-badge";
import {
  type DailyPlanItem,
  buildDailyPlan,
  isCurrentTimeWindow,
  sortDailyPlanForCurrentTime,
} from "@/features/study-sessions/sessions-api";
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
  computeCountdownSnapshot,
  formatDisplayDate,
  formatMinutesLabel,
  formatTime12h,
  getLocalDateString,
  getLocalTimeMinutes,
  shiftDateString,
} from "@/lib/date/local-date";
import { cn } from "@/lib/utils";
import type { StudySessionFormValues } from "@/lib/validation/study-session";
import type { SessionStatus } from "@/types/database";

export default function TodayStudyPage() {
  const { profile } = useAuth();
  const timezone = profile?.timezone || DEFAULT_TIMEZONE;
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const todayStr = useMemo(() => getLocalDateString(timezone, new Date(nowMs)), [timezone, nowMs]);
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);

  const slotsQuery = useScheduleSlots();
  const sessionsQuery = useStudySessionsByDate(selectedDate);
  const { createSession, updateSession, removeSession, transitionStatus, saveGoalAndResources } =
    useStudySessionMutations(selectedDate);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingDraft, setEditingDraft] = useState<SessionDialogDraft | null>(null);
  const [countdownTargetKey, setCountdownTargetKey] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const { items, totals } = useMemo(
    () => buildDailyPlan(slotsQuery.data ?? [], sessionsQuery.data ?? []),
    [slotsQuery.data, sessionsQuery.data],
  );

  const isToday = selectedDate === todayStr;
  const currentTimeMinutes = useMemo(
    () => getLocalTimeMinutes(timezone, new Date(nowMs)),
    [timezone, nowMs],
  );
  const orderedItems = useMemo(
    () => (isToday ? sortDailyPlanForCurrentTime(items, currentTimeMinutes) : items),
    [items, isToday, currentTimeMinutes],
  );

  const hasRunningSession = items.some(
    (item) => item.countsTowardStudy && item.status === "in_progress",
  );
  const countdownItem = useMemo(
    () =>
      countdownTargetKey ? (items.find((item) => item.key === countdownTargetKey) ?? null) : null,
    [items, countdownTargetKey],
  );

  useEffect(() => {
    if (!hasRunningSession && !isToday) return;
    const intervalMs = hasRunningSession ? 1000 : 60_000;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [hasRunningSession, isToday]);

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

  const activeSession = useMemo(
    () => items.find((item) => item.countsTowardStudy && item.status === "in_progress") ?? null,
    [items],
  );
  const completionPct =
    totals.plannedStudyMinutes > 0
      ? Math.min(100, Math.round((totals.completedStudyMinutes / totals.plannedStudyMinutes) * 100))
      : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Clock}
        title="Today's Study"
        description={`Track study blocks, targets, and real-time focus for ${formatDisplayDate(selectedDate)} (${timezone}).`}
        badgeText={selectedDate === todayStr ? "Today" : formatDisplayDate(selectedDate)}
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
        className="flex flex-col gap-3 surface p-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
      >
        <div className="flex flex-wrap items-center gap-2">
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
          <span className="ml-1 text-sm font-medium text-foreground">
            {formatDisplayDate(selectedDate)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <Input
            type="date"
            aria-label="Select study date"
            value={selectedDate}
            onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            className="min-h-10 w-full sm:w-auto"
          />
        </div>
      </section>

      {/* Daily study KPI summary */}
      <section
        aria-label="Selected day summary"
        className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
      >
        <StatCard
          label="Focused Study Planned"
          icon={Clock}
          tone="sky"
          value={formatMinutesLabel(totals.plannedStudyMinutes)}
          hint="Scheduled target"
        />
        <StatCard
          label="Study Time Logged"
          icon={Flame}
          tone="primary"
          value={formatMinutesLabel(totals.completedStudyMinutes)}
          hint="Focused time recorded"
        />
        <StatCard
          label="Daily Progress"
          icon={CheckCircle2}
          tone="emerald"
          value={`${completionPct}%`}
          progressPct={completionPct}
          progressLabel="Daily study progress"
        />
        <StatCard
          label="Completed Study Blocks"
          icon={Sparkles}
          tone="violet"
          value={`${totals.completedStudyBlocks} / ${totals.totalStudyBlocks}`}
          hint="Blocks finished"
        />
      </section>

      {/* Live timer / completion banner when relevant */}
      {!isLoading && !loadError && (
        <ActiveSessionCard
          activeSession={activeSession}
          nextPendingBlock={null}
          completedCount={totals.completedStudyBlocks}
          totalStudyBlocks={totals.totalStudyBlocks}
          isMutating={isMutating}
          onTransition={handleQuickStatus}
          onOpenFullScreen={(planItem) => setCountdownTargetKey(planItem.key)}
          showDetailsLink={false}
          showNextPending={false}
        />
      )}

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-destructive/30 bg-destructive/8 p-3.5 text-sm text-destructive"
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
        <div role="alert" className="surface border-destructive/30 p-6 text-center">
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
        <section className="rounded-2xl border border-dashed border-border bg-card/60 p-10 text-center backdrop-blur">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand text-primary-foreground shadow-glow ring-1 ring-inset ring-white/20">
            <Clock className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-bold tracking-tight">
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
        <section className="surface p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold tracking-tight">Study Session Timeline</h2>
              <p className="text-xs text-muted-foreground">
                {isToday
                  ? "Automatically ordered with your current running or upcoming block on top."
                  : "Start blocks to run the live focus timer, set your target & resources, or log quick notes and doubts."}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {isToday && <Badge variant="info">Sorted by current time</Badge>}
              <Badge variant="outline">
                {totals.completedStudyBlocks} of {totals.totalStudyBlocks} study blocks done
              </Badge>
            </div>
          </div>

          <ul className="space-y-3" aria-label="Daily study blocks">
            {orderedItems.map((item) => {
              const isInCurrentWindow = isToday && isCurrentTimeWindow(item, currentTimeMinutes);

              if (!item.countsTowardStudy) {
                return (
                  <li
                    key={item.key}
                    className={cn(
                      "flex flex-col gap-2 rounded-xl border px-4 py-3 sm:flex-row sm:items-center sm:justify-between",
                      isInCurrentWindow
                        ? "border-primary/40 bg-primary/8"
                        : "border-border/60 bg-secondary/35",
                    )}
                  >
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
                        <Coffee className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span className="text-sm font-medium text-muted-foreground">
                        {formatTime12h(item.startTime)} – {formatTime12h(item.endTime)}
                      </span>
                      <span className="text-sm font-medium text-foreground">{item.title}</span>
                      <Badge variant="outline">
                        {item.activityType === "wellness" ? "Wellness" : "Break"}
                      </Badge>
                      {isInCurrentWindow && <Badge variant="default">Now</Badge>}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      Excluded from focused study time
                    </span>
                  </li>
                );
              }

              const isRunning = item.status === "in_progress";
              const isPaused = item.status === "partial";
              const isDone = item.status === "done";
              const countdown = computeCountdownSnapshot({
                plannedMinutes: item.plannedMinutes,
                actualMinutes: item.actualMinutes,
                startedAt: item.session?.started_at,
                endedAt: item.session?.ended_at,
                status: item.status,
                nowMs,
              });

              return (
                <li
                  key={item.key}
                  className={cn(
                    "flex flex-col gap-3 rounded-2xl border p-4 transition-all duration-200",
                    isRunning || isInCurrentWindow
                      ? "border-primary/40 bg-gradient-to-br from-primary/12 via-card to-violet-500/8 shadow-md"
                      : "border-border/80 bg-background/40 hover:border-primary/30 hover:bg-accent/30",
                  )}
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-medium",
                          isDone &&
                            "border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
                          isRunning &&
                            "border-primary bg-primary/15 text-primary animate-pulse-ring",
                          !isDone &&
                            !isRunning &&
                            "border-border bg-secondary text-muted-foreground",
                        )}
                      >
                        {isDone ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : isRunning ? (
                          <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                        ) : (
                          <Clock className="h-3.5 w-3.5" />
                        )}
                      </span>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-foreground">
                            {formatTime12h(item.startTime)} – {formatTime12h(item.endTime)}
                          </span>
                          {isInCurrentWindow && !isRunning && <Badge variant="default">Now</Badge>}
                          <SessionStatusBadge status={item.status} />
                          <Badge
                            variant={isRunning ? "default" : "outline"}
                            className="font-mono tabular-nums"
                          >
                            <Timer className="h-3 w-3" aria-hidden="true" />
                            <span>
                              {isRunning
                                ? countdown.isOvertime
                                  ? `+${countdown.formattedOvertime} overtime`
                                  : `${countdown.formattedRemaining} left`
                                : isPaused
                                  ? `${countdown.formattedRemaining} paused`
                                  : countdown.formattedRemaining}
                            </span>
                          </Badge>
                          <Badge variant="outline">
                            {formatMinutesLabel(item.actualMinutes)} /{" "}
                            {formatMinutesLabel(item.plannedMinutes)}
                          </Badge>
                          {item.session?.focus_score && (
                            <Badge variant="secondary">Focus {item.session.focus_score}/5</Badge>
                          )}
                        </div>

                        <p className="text-sm font-medium text-foreground sm:text-base">
                          {item.session?.subject || item.title}
                        </p>
                        {item.session?.topic && (
                          <p className="text-xs text-muted-foreground">{item.session.topic}</p>
                        )}
                        {(isRunning || isPaused) && (
                          <div className="max-w-sm pt-0.5">
                            <div
                              role="progressbar"
                              aria-valuenow={countdown.progressPct}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-label={`${item.title} countdown progress`}
                              className="h-1.5 w-full overflow-hidden rounded-full bg-secondary"
                            >
                              <div
                                className={cn(
                                  "h-full rounded-full transition-all duration-300",
                                  isPaused ? "bg-violet-400" : "bg-primary",
                                )}
                                style={{ width: `${countdown.progressPct}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setCountdownTargetKey(item.key)}
                        aria-label={`Full screen countdown for ${item.title}`}
                        title="Open full screen countdown"
                      >
                        <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Full Screen</span>
                      </Button>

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

                      {item.status === "partial" && (
                        <>
                          <Button
                            size="sm"
                            onClick={() => void handleQuickStatus(item, "in_progress")}
                            disabled={isMutating}
                          >
                            <Play className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Resume</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void handleQuickStatus(item, "done")}
                            disabled={isMutating}
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Finish</span>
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
        </section>
      )}

      <StudySessionDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        draft={editingDraft}
        isSaving={createSession.isPending || updateSession.isPending}
        errorMessage={actionError}
        onSave={handleSaveDialog}
      />

      <FullScreenCountdownModal
        item={countdownItem}
        isMutating={isMutating}
        onClose={() => setCountdownTargetKey(null)}
        onTransition={handleQuickStatus}
      />
    </div>
  );
}
