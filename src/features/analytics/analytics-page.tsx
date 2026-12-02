import { useMemo, useState } from "react";
import { BarChart3, CheckCircle2, CheckSquare, Clock, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/feedback/page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AnalyticsCharts } from "@/features/analytics/analytics-charts";
import { useStudyAnalytics } from "@/features/analytics/use-analytics";
import { useAuth } from "@/features/auth/use-auth";
import { DEFAULT_TIMEZONE, formatMinutesLabel, getLocalDateString } from "@/lib/date/local-date";

const RANGE_OPTIONS: readonly { days: 7 | 14 | 30; label: string }[] = [
  { days: 7, label: "7 days" },
  { days: 14, label: "14 days" },
  { days: 30, label: "30 days" },
];

export default function AnalyticsPage() {
  const { profile } = useAuth();
  const timezone = profile?.timezone || DEFAULT_TIMEZONE;
  const todayStr = useMemo(() => getLocalDateString(timezone), [timezone]);
  const [rangeDays, setRangeDays] = useState<7 | 14 | 30>(7);

  const analyticsQuery = useStudyAnalytics(todayStr, rangeDays);
  const summary = analyticsQuery.data;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={BarChart3}
        title="Analytics"
        description={`Study consistency, subject distribution, focus trend, and revision completion (${timezone}).`}
        badgeText={`Last ${rangeDays} days`}
        actions={
          <div className="flex items-center gap-1.5" role="group" aria-label="Analytics date range">
            {RANGE_OPTIONS.map(({ days, label }) => (
              <Button
                key={days}
                size="sm"
                variant={rangeDays === days ? "default" : "outline"}
                onClick={() => setRangeDays(days)}
              >
                {label}
              </Button>
            ))}
          </div>
        }
      />

      {analyticsQuery.isLoading ? (
        <div className="space-y-4" aria-busy="true" aria-label="Loading analytics">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
          </div>
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      ) : analyticsQuery.isError ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-card p-6 text-center shadow-2xs"
        >
          <p className="text-sm font-medium text-destructive">
            {analyticsQuery.error instanceof Error
              ? analyticsQuery.error.message
              : "Could not load study analytics."}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => void analyticsQuery.refetch()}
          >
            Retry
          </Button>
        </div>
      ) : !summary ? null : (
        <>
          {/* KPI Summary Cards */}
          <section
            aria-label="Study analytics summary"
            className="grid grid-cols-2 gap-3 lg:grid-cols-4"
          >
            <article className="rounded-xl border border-border bg-card p-4 shadow-2xs transition-colors hover:border-primary/40">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">Actual / Planned</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
                  <Clock className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2.5 text-xl font-semibold tracking-tight sm:text-2xl">
                {formatMinutesLabel(summary.totalActualMinutes)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                of {formatMinutesLabel(summary.totalPlannedMinutes)} planned
              </p>
            </article>

            <article className="rounded-xl border border-border bg-card p-4 shadow-2xs transition-colors hover:border-primary/40">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">Completion Rate</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2.5 text-xl font-semibold tracking-tight sm:text-2xl">
                {summary.completionRatePct !== null ? `${summary.completionRatePct}%` : "No data"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {summary.completedSessions} of {summary.totalSessions} recorded sessions done
              </p>
            </article>

            <article className="rounded-xl border border-border bg-card p-4 shadow-2xs transition-colors hover:border-primary/40">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">Average Focus</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-soft text-violet-soft-foreground">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2.5 text-xl font-semibold tracking-tight sm:text-2xl">
                {summary.averageFocus !== null ? `${summary.averageFocus} / 5` : "Not rated"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Across {summary.ratedSessionsCount} rated{" "}
                {summary.ratedSessionsCount === 1 ? "session" : "sessions"}
              </p>
            </article>

            <article className="rounded-xl border border-border bg-card p-4 shadow-2xs transition-colors hover:border-primary/40">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">Revisions Done</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <CheckSquare className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2.5 text-xl font-semibold tracking-tight sm:text-2xl">
                {summary.revisionStats.completionRatePct !== null
                  ? `${summary.revisionStats.completionRatePct}%`
                  : "No tasks"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {summary.revisionStats.completed} / {summary.revisionStats.total} completed (
                {summary.revisionStats.overdue} overdue)
              </p>
            </article>
          </section>

          {/* Weekly totals strip */}
          <section className="rounded-2xl border border-border bg-card p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <BarChart3 className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2 className="text-base font-semibold tracking-tight">Weekly Totals</h2>
              </div>
              <Badge variant="outline">
                Days with records: {summary.daysWithRecords} / {summary.totalDaysInRange}
              </Badge>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {summary.weeklySeries.map((week) => (
                <div
                  key={week.weekLabel}
                  className="rounded-xl border border-border/80 bg-background/50 px-4 py-3 transition-colors hover:border-primary/35"
                >
                  <p className="text-xs font-medium text-muted-foreground">{week.weekLabel}</p>
                  <p className="mt-1.5 text-sm font-semibold text-foreground">
                    {week.actualHours}h logged{" "}
                    <span className="font-normal text-muted-foreground">
                      / {week.plannedHours}h planned
                    </span>
                  </p>
                </div>
              ))}
            </div>
          </section>

          <AnalyticsCharts summary={summary} />
        </>
      )}
    </div>
  );
}
