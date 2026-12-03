import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Plus,
} from "lucide-react";
import { HeroDecor } from "@/components/feedback/page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/features/auth/use-auth";
import { ActiveSessionCard } from "@/features/dashboard/active-session-card";
import { DashboardKpiCards } from "@/features/dashboard/dashboard-kpi-cards";
import { StudyTimeline } from "@/features/dashboard/study-timeline";
import { useDashboardSummaries } from "@/features/dashboard/use-dashboard";
import { WeeklyComparisonChart } from "@/features/dashboard/weekly-comparison-chart";
import { useScheduleSlots } from "@/features/schedule/use-schedule";
import { FullScreenCountdownModal } from "@/features/study-sessions/fullscreen-countdown-modal";
import {
  buildDailyPlan,
  sortDailyPlanForCurrentTime,
} from "@/features/study-sessions/sessions-api";
import {
  useStudySessionMutations,
  useStudySessionsByDate,
} from "@/features/study-sessions/use-sessions";
import {
  DEFAULT_TIMEZONE,
  formatDisplayDate,
  formatMinutesLabel,
  getLocalDateString,
  getLocalTimeMinutes,
  getTimeOfDayGreeting,
  shiftDateString,
} from "@/lib/date/local-date";
import type { SessionStatus } from "@/types/database";
import { format, parseISO } from "date-fns";

export default function DashboardPage() {
  const { user, profile } = useAuth();
  const timezone = profile?.timezone || DEFAULT_TIMEZONE;
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const todayStr = useMemo(() => getLocalDateString(timezone, new Date(nowMs)), [timezone, nowMs]);
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);

  const slotsQuery = useScheduleSlots();
  const sessionsQuery = useStudySessionsByDate(selectedDate);
  const { transitionStatus } = useStudySessionMutations(selectedDate);
  const { streakQuery, weeklyQuery, recentNotesQuery, upcomingRevisionsQuery } =
    useDashboardSummaries(selectedDate, todayStr);

  const [quickActionError, setQuickActionError] = useState<string | null>(null);
  const [countdownTargetKey, setCountdownTargetKey] = useState<string | null>(null);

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

  useEffect(() => {
    if (!isToday) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [isToday]);

  const countdownItem = useMemo(
    () =>
      countdownTargetKey ? (items.find((item) => item.key === countdownTargetKey) ?? null) : null,
    [items, countdownTargetKey],
  );

  const studyItems = orderedItems.filter((item) => item.countsTowardStudy);
  const activeSession = studyItems.find((item) => item.status === "in_progress") ?? null;
  const nextPendingBlock = studyItems.find((item) => item.status === "not_started") ?? null;

  const isDailyLoading = slotsQuery.isLoading || sessionsQuery.isLoading;
  const dailyError = slotsQuery.error ?? sessionsQuery.error;

  const dailyProgressPct =
    totals.plannedStudyMinutes > 0
      ? Math.min(100, Math.round((totals.completedStudyMinutes / totals.plannedStudyMinutes) * 100))
      : 0;

  const firstName =
    profile?.full_name?.trim().split(/\s+/)[0] || user?.email?.split("@")[0] || "Learner";
  const greeting = getTimeOfDayGreeting(timezone);

  async function handleTransitionSession(
    item: (typeof studyItems)[number],
    nextStatus: SessionStatus,
  ) {
    setQuickActionError(null);
    try {
      await transitionStatus.mutateAsync({ item, nextStatus });
    } catch (err) {
      setQuickActionError(err instanceof Error ? err.message : "Could not update study session.");
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="sr-only">Dashboard</h1>

      {/* Personalized Greeting & Daily Progress Header */}
      <section
        aria-label="Daily greeting and progress"
        className="surface relative overflow-hidden p-5 sm:p-7"
      >
        <HeroDecor />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="default">{formatDisplayDate(selectedDate)}</Badge>
              <Badge variant="outline">{timezone}</Badge>
            </div>
            <p className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {greeting}, {firstName}
            </p>
            <p className="text-sm text-muted-foreground">
              {totals.plannedStudyMinutes > 0
                ? `${formatMinutesLabel(totals.completedStudyMinutes)} of ${formatMinutesLabel(totals.plannedStudyMinutes)} focused study completed (${dailyProgressPct}%).`
                : "Plan or start a study session to track today's progress."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-2xl border border-border bg-card/80 p-1 shadow-2xs backdrop-blur">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSelectedDate((prev) => shiftDateString(prev, -1))}
                aria-label="Previous day"
                className="h-9 w-9"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                variant={selectedDate === todayStr ? "default" : "ghost"}
                size="sm"
                onClick={() => setSelectedDate(todayStr)}
                className="min-h-9 px-3"
              >
                Today
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSelectedDate((prev) => shiftDateString(prev, 1))}
                aria-label="Next day"
                className="h-9 w-9"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>

        <div className="relative mt-5 space-y-3">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className="text-muted-foreground">Today&apos;s focus progress</span>
            <span className="font-display text-sm font-bold text-foreground tabular-nums">
              {dailyProgressPct}% complete
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={dailyProgressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Daily study progress"
            className="h-2.5 w-full overflow-hidden rounded-full bg-secondary"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-400 shadow-[0_0_12px_rgb(99_102_241/0.5)] transition-all duration-700 ease-out"
              style={{ width: `${dailyProgressPct}%` }}
            />
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <Button asChild size="sm" variant="outline">
              <Link to="/journal?new=1">
                <BookOpen className="h-4 w-4 text-sky-500" aria-hidden="true" />
                <span>Add Learning Note</span>
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/doubts?new=1">
                <HelpCircle className="h-4 w-4 text-amber-500" aria-hidden="true" />
                <span>Add Doubt</span>
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/revision?new=1">
                <CheckSquare className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                <span>Schedule Revision</span>
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {quickActionError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-destructive/30 bg-destructive/8 p-3.5 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{quickActionError}</span>
        </div>
      )}

      {/* 4 Compact KPI Cards */}
      <DashboardKpiCards
        totals={totals}
        isDailyLoading={isDailyLoading}
        streakDays={streakQuery.data}
        isStreakLoading={streakQuery.isLoading}
        isStreakError={streakQuery.isError}
      />

      {/* Active Session or Up-Next Highlight */}
      {!isDailyLoading && !dailyError && (
        <ActiveSessionCard
          activeSession={activeSession}
          nextPendingBlock={nextPendingBlock}
          completedCount={totals.completedStudyBlocks}
          totalStudyBlocks={totals.totalStudyBlocks}
          isMutating={transitionStatus.isPending}
          onTransition={handleTransitionSession}
          onOpenFullScreen={(item) => setCountdownTargetKey(item.key)}
        />
      )}

      {/* Timeline + Weekly Planned vs. Actual Comparison */}
      <div className="grid gap-4 lg:grid-cols-2">
        <StudyTimeline
          items={orderedItems}
          isLoading={isDailyLoading}
          error={dailyError}
          isToday={isToday}
          currentTimeMinutes={currentTimeMinutes}
        />

        <WeeklyComparisonChart
          weeklyDays={weeklyQuery.data ?? []}
          selectedDate={selectedDate}
          isLoading={weeklyQuery.isLoading}
          isError={weeklyQuery.isError}
        />
      </div>

      {/* Upcoming Revisions & Recent Learning Notes */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="surface p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold tracking-tight">Upcoming Revisions</h2>
              <p className="text-xs text-muted-foreground">Pending and due revision reminders</p>
            </div>
            <Link
              to="/revision"
              className="shrink-0 whitespace-nowrap rounded-lg px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-accent"
            >
              Open planner
            </Link>
          </div>

          {upcomingRevisionsQuery.isLoading ? (
            <div className="mt-4 space-y-2">
              <Skeleton className="h-12 w-full rounded-lg" />
              <Skeleton className="h-12 w-full rounded-lg" />
            </div>
          ) : upcomingRevisionsQuery.isError ? (
            <p role="alert" className="mt-4 text-sm text-destructive">
              Could not load revision tasks.
            </p>
          ) : (upcomingRevisionsQuery.data?.length ?? 0) === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-border bg-secondary/30 p-6 text-center">
              <p className="text-sm font-medium text-foreground">All caught up on revisions</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Schedule a revision task from your Learning Journal or planner.
              </p>
              <Button asChild size="sm" variant="outline" className="mt-3">
                <Link to="/revision?new=1">
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Schedule Revision</span>
                </Link>
              </Button>
            </div>
          ) : (
            <ul className="mt-4 space-y-2">
              {upcomingRevisionsQuery.data?.map((task) => {
                const isOverdue = task.due_date < todayStr;
                const isDueToday = task.due_date === todayStr;

                return (
                  <li
                    key={task.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-background/40 px-3.5 py-3 transition-all hover:border-primary/30 hover:bg-accent/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{task.topic}</p>
                      <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <Calendar className="h-3 w-3" aria-hidden="true" />
                        <span>
                          {isOverdue
                            ? `Overdue (${formatDisplayDate(task.due_date)})`
                            : isDueToday
                              ? "Due today"
                              : formatDisplayDate(task.due_date)}
                        </span>
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {isOverdue && <Badge variant="destructive">Overdue</Badge>}
                      <Badge variant={task.priority === "high" ? "warning" : "secondary"}>
                        {task.priority}
                      </Badge>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="surface p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold tracking-tight">Recent Learning Notes</h2>
              <p className="text-xs text-muted-foreground">Latest takeaways from your journal</p>
            </div>
            <Link
              to="/journal"
              className="shrink-0 whitespace-nowrap rounded-lg px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-accent"
            >
              Open journal
            </Link>
          </div>

          {recentNotesQuery.isLoading ? (
            <div className="mt-4 space-y-2">
              <Skeleton className="h-12 w-full rounded-lg" />
              <Skeleton className="h-12 w-full rounded-lg" />
            </div>
          ) : recentNotesQuery.isError ? (
            <p role="alert" className="mt-4 text-sm text-destructive">
              Could not load recent learning notes.
            </p>
          ) : (recentNotesQuery.data?.length ?? 0) === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-border bg-secondary/30 p-6 text-center">
              <p className="text-sm font-medium text-foreground">No learning notes yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Record concepts and key takeaways after each study session.
              </p>
              <Button asChild size="sm" variant="outline" className="mt-3">
                <Link to="/journal?new=1">
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Learning Note</span>
                </Link>
              </Button>
            </div>
          ) : (
            <ul className="mt-4 space-y-2">
              {recentNotesQuery.data?.map((note) => (
                <li key={note.id}>
                  <Link
                    to="/journal"
                    className="block rounded-xl border border-border/80 bg-background/40 px-3.5 py-3 transition-all hover:border-primary/30 hover:bg-accent/40"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-medium text-foreground">{note.title}</p>
                      <span className="shrink-0 text-[11px] text-muted-foreground">
                        {format(parseISO(note.created_at), "MMM d")}
                      </span>
                    </div>
                    {note.key_takeaway && (
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {note.key_takeaway}
                      </p>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <FullScreenCountdownModal
        item={countdownItem}
        isMutating={transitionStatus.isPending}
        onClose={() => setCountdownTargetKey(null)}
        onTransition={handleTransitionSession}
      />
    </div>
  );
}
