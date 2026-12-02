import { Link } from "react-router-dom";
import { BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { DailyBarSummary } from "@/features/dashboard/use-dashboard";
import { formatDisplayDate, formatMinutesLabel } from "@/lib/date/local-date";
import { format, parseISO } from "date-fns";

interface WeeklyComparisonChartProps {
  weeklyDays: readonly DailyBarSummary[];
  selectedDate: string;
  isLoading: boolean;
  isError: boolean;
}

/**
 * Compares planned vs. actual study minutes over the 7-day window ending on `selectedDate`.
 * Renders an informative empty state when no sessions exist in the window.
 */
export function WeeklyComparisonChart({
  weeklyDays,
  selectedDate,
  isLoading,
  isError,
}: WeeklyComparisonChartProps) {
  const hasAnyData = weeklyDays.some((day) => day.plannedMinutes > 0 || day.actualMinutes > 0);
  const maxMinutes = Math.max(
    60,
    ...weeklyDays.map((day) => Math.max(day.plannedMinutes, day.actualMinutes)),
  );
  const totalActual = weeklyDays.reduce((sum, day) => sum + day.actualMinutes, 0);
  const totalPlanned = weeklyDays.reduce((sum, day) => sum + day.plannedMinutes, 0);

  return (
    <section className="surface flex flex-col p-5 sm:p-6">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-bold tracking-tight">Weekly Planned vs. Actual</h2>
          <p className="text-xs text-muted-foreground">
            7-day window ending {formatDisplayDate(selectedDate)}
          </p>
        </div>
        <Link
          to="/analytics"
          className="shrink-0 whitespace-nowrap rounded-lg px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-accent"
        >
          Full analytics
        </Link>
      </div>

      {isLoading ? (
        <Skeleton className="mt-4 h-52 w-full rounded-lg" />
      ) : isError ? (
        <p role="alert" className="mt-4 text-sm text-destructive">
          Failed to load weekly summary.
        </p>
      ) : !hasAnyData ? (
        <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-secondary/30 p-6 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground ring-1 ring-inset ring-primary/15">
            <BarChart3 className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm font-medium text-foreground">
            No study data recorded this week
          </p>
          <p className="mt-1 max-w-xs text-xs text-muted-foreground">
            Start or log a study session in Today&apos;s Study to see planned vs. actual hours.
          </p>
          <Button asChild size="sm" variant="outline" className="mt-4">
            <Link to="/today">Start Today&apos;s Study</Link>
          </Button>
        </div>
      ) : (
        <div className="mt-4 flex flex-1 flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              Total: <strong className="text-foreground">{formatMinutesLabel(totalActual)}</strong>{" "}
              logged / {formatMinutesLabel(totalPlanned)} planned
            </span>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full bg-slate-400/60 dark:bg-slate-500/60"
                  aria-hidden="true"
                />
                <span>Planned</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-brand" aria-hidden="true" />
                <span>Actual</span>
              </span>
            </div>
          </div>

          <div
            className="grid h-44 grid-cols-7 items-end gap-2 pt-2"
            role="img"
            aria-label="Weekly planned versus actual study hours bar chart"
          >
            {weeklyDays.map((day) => {
              const plannedPct = Math.round((day.plannedMinutes / maxMinutes) * 100);
              const actualPct = Math.round((day.actualMinutes / maxMinutes) * 100);
              const dayLabel = format(parseISO(day.date), "EEE");

              return (
                <div
                  key={day.date}
                  className="flex h-full flex-col items-center justify-end gap-1.5"
                >
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {day.actualMinutes > 0 ? formatMinutesLabel(day.actualMinutes) : "—"}
                  </span>
                  <div className="flex w-full max-w-11 flex-1 items-end justify-center gap-1 rounded-xl bg-secondary/50 px-1 py-1">
                    <div
                      className="w-2.5 rounded-full bg-slate-400/50 transition-all duration-500 dark:bg-slate-500/50"
                      style={{
                        height: `${day.plannedMinutes > 0 ? Math.max(8, plannedPct) : 0}%`,
                      }}
                      title={`${day.date} Planned: ${formatMinutesLabel(day.plannedMinutes)}`}
                    />
                    <div
                      className="w-2.5 rounded-full bg-gradient-to-t from-indigo-500 to-violet-400 shadow-[0_0_10px_rgb(99_102_241/0.4)] transition-all duration-500"
                      style={{
                        height: `${day.actualMinutes > 0 ? Math.max(8, actualPct) : 0}%`,
                      }}
                      title={`${day.date} Actual: ${formatMinutesLabel(day.actualMinutes)}`}
                    />
                  </div>
                  <span className="text-xs font-medium text-muted-foreground">{dayLabel}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
