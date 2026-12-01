import { CheckCircle2, Clock, Flame, Target } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import type { DailyStudyTotals } from "@/features/study-sessions/sessions-api";
import { formatMinutesLabel } from "@/lib/date/local-date";

interface DashboardKpiCardsProps {
  totals: DailyStudyTotals;
  isDailyLoading: boolean;
  streakDays: number | undefined;
  isStreakLoading: boolean;
  isStreakError: boolean;
}

/**
 * Four compact KPI summary cards for completed hours, planned hours, completion rate, and study streak.
 */
export function DashboardKpiCards({
  totals,
  isDailyLoading,
  streakDays,
  isStreakLoading,
  isStreakError,
}: DashboardKpiCardsProps) {
  const completionPct =
    totals.plannedStudyMinutes > 0
      ? Math.min(100, Math.round((totals.completedStudyMinutes / totals.plannedStudyMinutes) * 100))
      : null;

  return (
    <section
      aria-label="Daily metrics overview"
      className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4"
    >
      <div className="rounded-xl border border-border bg-card p-4 shadow-2xs transition-colors hover:border-primary/35">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">Completed Hours</span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        {isDailyLoading ? (
          <Skeleton className="mt-3 h-7 w-24" />
        ) : (
          <p className="mt-2.5 text-2xl font-semibold tracking-tight text-foreground">
            {formatMinutesLabel(totals.completedStudyMinutes)}
          </p>
        )}
        <p className="mt-1 text-xs text-muted-foreground">
          {totals.completedStudyBlocks} of {totals.totalStudyBlocks} study blocks done
        </p>
      </div>

      <div className="rounded-xl border border-border bg-card p-4 shadow-2xs transition-colors hover:border-sky-500/35">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">Planned Hours</span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
            <Clock className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        {isDailyLoading ? (
          <Skeleton className="mt-3 h-7 w-24" />
        ) : (
          <p className="mt-2.5 text-2xl font-semibold tracking-tight text-foreground">
            {formatMinutesLabel(totals.plannedStudyMinutes)}
          </p>
        )}
        <p className="mt-1 text-xs text-muted-foreground">Focused blocks (breaks excluded)</p>
      </div>

      <div className="rounded-xl border border-border bg-card p-4 shadow-2xs transition-colors hover:border-violet-500/35">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">Completion</span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-soft text-violet-soft-foreground">
            <Target className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        {isDailyLoading ? (
          <Skeleton className="mt-3 h-7 w-16" />
        ) : (
          <p className="mt-2.5 text-2xl font-semibold tracking-tight text-foreground">
            {completionPct !== null ? `${completionPct}%` : "—"}
          </p>
        )}
        <p className="mt-1 text-xs text-muted-foreground">
          {completionPct !== null ? "Of today's planned study time" : "No study blocks scheduled"}
        </p>
      </div>

      <div className="rounded-xl border border-border bg-card p-4 shadow-2xs transition-colors hover:border-indigo-500/35">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">Study Streak</span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
            <Flame className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        {isStreakLoading ? (
          <Skeleton className="mt-3 h-7 w-20" />
        ) : isStreakError ? (
          <p className="mt-2.5 text-sm font-medium text-destructive">Unavailable</p>
        ) : (
          <p className="mt-2.5 text-2xl font-semibold tracking-tight text-foreground">
            {streakDays ?? 0} {(streakDays ?? 0) === 1 ? "day" : "days"}
          </p>
        )}
        <p className="mt-1 text-xs text-muted-foreground">Done or partial (&gt;0m) days in a row</p>
      </div>
    </section>
  );
}
