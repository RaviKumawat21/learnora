import { CheckCircle2, Clock, Flame, Target } from "lucide-react";
import { StatCard } from "@/components/ui/stat-card";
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
      className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4"
    >
      <StatCard
        label="Completed Hours"
        icon={CheckCircle2}
        tone="primary"
        isLoading={isDailyLoading}
        value={formatMinutesLabel(totals.completedStudyMinutes)}
        hint={`${totals.completedStudyBlocks} of ${totals.totalStudyBlocks} study blocks done`}
      />
      <StatCard
        label="Planned Hours"
        icon={Clock}
        tone="sky"
        isLoading={isDailyLoading}
        value={formatMinutesLabel(totals.plannedStudyMinutes)}
        hint="Focused blocks (breaks excluded)"
      />
      <StatCard
        label="Completion"
        icon={Target}
        tone="emerald"
        isLoading={isDailyLoading}
        value={completionPct !== null ? `${completionPct}%` : "—"}
        progressPct={completionPct ?? 0}
        hint={
          completionPct !== null ? "Of today's planned study time" : "No study blocks scheduled"
        }
      />
      <StatCard
        label="Study Streak"
        icon={Flame}
        tone="amber"
        isLoading={isStreakLoading}
        value={
          isStreakError ? (
            <span className="text-sm font-medium text-destructive">Unavailable</span>
          ) : (
            `${streakDays ?? 0} ${(streakDays ?? 0) === 1 ? "day" : "days"}`
          )
        }
        hint="Done or partial (>0m) days in a row"
      />
    </section>
  );
}
