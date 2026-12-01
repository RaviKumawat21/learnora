import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  HelpCircle,
  Play,
} from "lucide-react";
import { PageHeader } from "@/components/feedback/page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/features/auth/use-auth";
import { useDashboardSummaries } from "@/features/dashboard/use-dashboard";
import { useScheduleSlots } from "@/features/schedule/use-schedule";
import { SessionStatusBadge } from "@/features/study-sessions/session-status-badge";
import { buildDailyPlan } from "@/features/study-sessions/sessions-api";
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
import { format, parseISO } from "date-fns";

export default function DashboardPage() {
  const { profile } = useAuth();
  const timezone = profile?.timezone || DEFAULT_TIMEZONE;
  const todayStr = useMemo(() => getLocalDateString(timezone), [timezone]);
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);

  const slotsQuery = useScheduleSlots();
  const sessionsQuery = useStudySessionsByDate(selectedDate);
  const { transitionStatus } = useStudySessionMutations(selectedDate);
  const { streakQuery, weeklyQuery, recentNotesQuery, upcomingRevisionsQuery } =
    useDashboardSummaries(selectedDate, todayStr);

  const [quickActionError, setQuickActionError] = useState<string | null>(null);

  const { items, totals } = useMemo(
    () => buildDailyPlan(slotsQuery.data ?? [], sessionsQuery.data ?? []),
    [slotsQuery.data, sessionsQuery.data],
  );

  const studyItems = items.filter((item) => item.countsTowardStudy);
  const nextPendingBlock = studyItems.find((item) => item.status === "not_started") ?? null;

  const isDailyLoading = slotsQuery.isLoading || sessionsQuery.isLoading;
  const dailyError = slotsQuery.error ?? sessionsQuery.error;

  const weeklyDays = weeklyQuery.data ?? [];
  const maxWeeklyMinutes = Math.max(
    60,
    ...weeklyDays.map((day) => Math.max(day.plannedMinutes, day.actualMinutes)),
  );

  async function handleQuickStartNextSession() {
    if (!nextPendingBlock) return;
    setQuickActionError(null);
    try {
      await transitionStatus.mutateAsync({ item: nextPendingBlock, nextStatus: "in_progress" });
    } catch (err) {
      setQuickActionError(err instanceof Error ? err.message : "Could not start study session.");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description={`Study summary for ${formatDisplayDate(selectedDate)} (${timezone}).`}
        actions={
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setSelectedDate((prev) => shiftDateString(prev, -1))}
              aria-label="Previous day"
              className="h-9 w-9"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              variant={selectedDate === todayStr ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedDate(todayStr)}
              className="min-h-9"
            >
              Today
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setSelectedDate((prev) => shiftDateString(prev, 1))}
              aria-label="Next day"
              className="h-9 w-9"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        }
      />

      {quickActionError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{quickActionError}</span>
        </div>
      )}

      {/* Top KPI cards */}
      <section
        aria-label="Daily metrics overview"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        <div className="rounded-xl border border-border bg-card p-5 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Study Time (Actual / Planned)
            </span>
            <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          {isDailyLoading ? (
            <Skeleton className="mt-3 h-8 w-32" />
          ) : (
            <p className="mt-3 text-2xl font-semibold tracking-tight">
              {formatMinutesLabel(totals.completedStudyMinutes)}{" "}
              <span className="text-sm font-normal text-muted-foreground">
                / {formatMinutesLabel(totals.plannedStudyMinutes)}
              </span>
            </p>
          )}
          <p className="mt-1 text-xs text-muted-foreground">
            Wellness and break blocks are excluded from focused totals.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Completed Sessions
            </span>
            <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          {isDailyLoading ? (
            <Skeleton className="mt-3 h-8 w-20" />
          ) : (
            <p className="mt-3 text-2xl font-semibold tracking-tight">
              {totals.completedStudyBlocks}{" "}
              <span className="text-sm font-normal text-muted-foreground">
                / {totals.totalStudyBlocks}
              </span>
            </p>
          )}
          <p className="mt-1 text-xs text-muted-foreground">
            Study blocks marked Done on {formatDisplayDate(selectedDate)}.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-2xs sm:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Study Streak
            </span>
            <Flame className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          {streakQuery.isLoading ? (
            <Skeleton className="mt-3 h-8 w-24" />
          ) : streakQuery.isError ? (
            <p className="mt-3 text-sm text-destructive">Unavailable</p>
          ) : (
            <p className="mt-3 text-2xl font-semibold tracking-tight">
              {streakQuery.data ?? 0} {(streakQuery.data ?? 0) === 1 ? "day" : "days"}
            </p>
          )}
          <p className="mt-1 text-xs text-muted-foreground">
            Consecutive days with a Done or Partial (&gt;0m) session.
          </p>
        </div>
      </section>

      {/* Quick actions */}
      <section
        aria-label="Quick actions"
        className="rounded-xl border border-border bg-card p-4 shadow-2xs sm:p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold tracking-tight">Quick Actions</h2>
            <p className="text-xs text-muted-foreground">
              Start your next study block or jump straight to capturing notes and doubts.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {nextPendingBlock ? (
              <Button
                size="sm"
                onClick={() => void handleQuickStartNextSession()}
                disabled={transitionStatus.isPending}
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>Start {formatTime12h(nextPendingBlock.startTime)} Block</span>
              </Button>
            ) : (
              <Button asChild size="sm">
                <Link to="/today">
                  <span>Open Today&apos;s Study</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            )}
            <Button asChild variant="outline" size="sm">
              <Link to="/journal">
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>Add Learning Note</span>
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/doubts">
                <HelpCircle className="h-4 w-4" aria-hidden="true" />
                <span>Add Doubt</span>
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Main two-column section: Daily blocks + 7-day study bar chart */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-card p-5 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold tracking-tight">Planned Study Blocks</h2>
            <Link to="/today" className="text-xs font-medium text-primary hover:underline">
              Manage all
            </Link>
          </div>

          {isDailyLoading ? (
            <div className="mt-4 space-y-2.5">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : dailyError ? (
            <p role="alert" className="mt-4 text-sm text-destructive">
              {dailyError instanceof Error ? dailyError.message : "Failed to load daily blocks."}
            </p>
          ) : studyItems.length === 0 ? (
            <div className="mt-4 rounded-lg border border-dashed border-border p-4 text-center">
              <p className="text-sm text-muted-foreground">No study blocks found for this date.</p>
              <Link
                to="/schedule"
                className="mt-2 inline-block text-xs font-medium text-primary hover:underline"
              >
                Configure your schedule
              </Link>
            </div>
          ) : (
            <ul className="mt-4 space-y-2">
              {studyItems.map((item) => (
                <li
                  key={item.key}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/80 bg-background/60 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-muted-foreground">
                      {formatTime12h(item.startTime)} – {formatTime12h(item.endTime)}
                    </p>
                    <p className="truncate text-sm font-medium text-foreground">
                      {item.session?.subject || item.title}
                    </p>
                    {item.session?.learning_target && (
                      <p className="truncate text-xs text-muted-foreground">
                        Target: {item.session.learning_target}
                      </p>
                    )}
                  </div>
                  <SessionStatusBadge status={item.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-border bg-card p-5 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold tracking-tight">Weekly Study Hours</h2>
              <p className="text-xs text-muted-foreground">
                Logged minutes over the 7-day window ending {formatDisplayDate(selectedDate)}.
              </p>
            </div>
            <Link to="/analytics" className="text-xs font-medium text-primary hover:underline">
              Full analytics
            </Link>
          </div>

          {weeklyQuery.isLoading ? (
            <Skeleton className="mt-4 h-44 w-full" />
          ) : weeklyQuery.isError ? (
            <p role="alert" className="mt-4 text-sm text-destructive">
              Failed to load weekly summary.
            </p>
          ) : (
            <div className="mt-6 grid grid-cols-7 items-end gap-2 h-40">
              {weeklyDays.map((day) => {
                const heightPct = Math.round((day.actualMinutes / maxWeeklyMinutes) * 100);
                const dayLabel = format(parseISO(day.date), "EEE");
                return (
                  <div
                    key={day.date}
                    className="flex h-full flex-col items-center justify-end gap-1.5"
                  >
                    <span className="text-[11px] text-muted-foreground">
                      {day.actualMinutes > 0 ? formatMinutesLabel(day.actualMinutes) : "0m"}
                    </span>
                    <div className="flex w-full max-w-8 flex-1 items-end rounded-md bg-secondary/70 p-0.5">
                      <div
                        className="w-full rounded-sm bg-primary transition-all"
                        style={{ height: `${Math.max(day.actualMinutes > 0 ? 8 : 0, heightPct)}%` }}
                        title={`${day.date}: ${formatMinutesLabel(day.actualMinutes)} logged`}
                      />
                    </div>
                    <span className="text-xs font-medium text-muted-foreground">{dayLabel}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Upcoming revisions & recent notes */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-card p-5 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold tracking-tight">Upcoming Revisions</h2>
            <Link to="/revision" className="text-xs font-medium text-primary hover:underline">
              Open planner
            </Link>
          </div>

          {upcomingRevisionsQuery.isLoading ? (
            <div className="mt-4 space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : upcomingRevisionsQuery.isError ? (
            <p role="alert" className="mt-4 text-sm text-destructive">
              Could not load revision tasks.
            </p>
          ) : (upcomingRevisionsQuery.data?.length ?? 0) === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              No pending revision tasks yet. Revision scheduling arrives in Phase 5.
            </p>
          ) : (
            <ul className="mt-4 space-y-2">
              {upcomingRevisionsQuery.data?.map((task) => (
                <li
                  key={task.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border/70 px-3 py-2"
                >
                  <span className="truncate text-sm font-medium">{task.topic}</span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Badge variant="outline">{task.due_date}</Badge>
                    <Badge variant="secondary">{task.priority}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-border bg-card p-5 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold tracking-tight">Recent Learning Notes</h2>
            <Link to="/journal" className="text-xs font-medium text-primary hover:underline">
              Open journal
            </Link>
          </div>

          {recentNotesQuery.isLoading ? (
            <div className="mt-4 space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : recentNotesQuery.isError ? (
            <p role="alert" className="mt-4 text-sm text-destructive">
              Could not load recent learning notes.
            </p>
          ) : (recentNotesQuery.data?.length ?? 0) === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              No learning notes recorded yet. Learning Journal CRUD arrives in Phase 4.
            </p>
          ) : (
            <ul className="mt-4 space-y-2">
              {recentNotesQuery.data?.map((note) => (
                <li key={note.id} className="rounded-lg border border-border/70 px-3 py-2">
                  <p className="truncate text-sm font-medium">{note.title}</p>
                  {note.key_takeaway && (
                    <p className="truncate text-xs text-muted-foreground">{note.key_takeaway}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
