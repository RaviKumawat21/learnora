import { Activity, BarChart3, BookOpen } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AnalyticsSummary } from "@/features/analytics/analytics-calc";

interface AnalyticsChartsProps {
  summary: AnalyticsSummary;
}

/**
 * Responsive Recharts visualizations for study hours, subject breakdown, and focus trend.
 */
export function AnalyticsCharts({ summary }: AnalyticsChartsProps) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* Planned vs Actual Study Hours */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-xs lg:col-span-2">
        <div className="mb-4 flex items-start gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-semibold tracking-tight">
              Planned vs. Actual Study Hours
            </h2>
            <p className="text-xs text-muted-foreground">
              Recorded sessions on {summary.daysWithRecords} of {summary.totalDaysInRange} days.
              Days without sessions are shown as missing data rather than active zero-hour blocks.
            </p>
          </div>
        </div>

        {summary.daysWithRecords === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-background/40 px-4 py-10 text-center">
            <BarChart3 className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
            <p className="mt-2.5 text-sm font-medium text-foreground">
              No study blocks recorded in this period
            </p>
            <p className="mt-1 max-w-md text-xs text-muted-foreground">
              Log study sessions in Today&apos;s Study to compare your planned vs. actual hours over
              time.
            </p>
          </div>
        ) : (
          <div className="h-72 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={200} minHeight={220}>
              <BarChart
                data={summary.dailySeries}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                  unit="h"
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "var(--accent)", opacity: 0.3 }}
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    borderRadius: "0.75rem",
                    color: "var(--foreground)",
                  }}
                  formatter={(value, name, item) => {
                    const point = item?.payload as { hasRecordedSession?: boolean } | undefined;
                    if (point && !point.hasRecordedSession) {
                      return ["No session recorded", String(name)];
                    }
                    return [`${value}h`, String(name)];
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                <Bar
                  dataKey="plannedHours"
                  name="Planned (h)"
                  fill="#475569"
                  radius={[4, 4, 0, 0]}
                />
                <Bar dataKey="actualHours" name="Actual (h)" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Subject-wise Time Distribution */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-xs">
        <div className="mb-4 flex items-start gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-semibold tracking-tight">Subject-wise Study Time</h2>
            <p className="text-xs text-muted-foreground">
              Actual hours logged per subject across the selected range.
            </p>
          </div>
        </div>

        {summary.subjectBreakdown.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-background/40 px-4 py-10 text-center">
            <BookOpen className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
            <p className="mt-2.5 text-sm font-medium text-foreground">
              No study sessions logged in this date range yet.
            </p>
          </div>
        ) : (
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={200} minHeight={200}>
              <BarChart
                data={summary.subjectBreakdown.slice(0, 8)}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                  unit="h"
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="subject"
                  width={100}
                  tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "var(--accent)", opacity: 0.3 }}
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    borderRadius: "0.75rem",
                    color: "var(--foreground)",
                  }}
                  formatter={(value) => [`${value}h`, "Logged"]}
                />
                <Bar
                  dataKey="actualHours"
                  name="Logged Hours"
                  fill="#6366f1"
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Focus Rating Trend */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-xs">
        <div className="mb-4 flex items-start gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-soft text-violet-soft-foreground">
            <Activity className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-semibold tracking-tight">Focus Rating Trend</h2>
            <p className="text-xs text-muted-foreground">
              Average daily focus (1–5). Days without rated sessions are omitted rather than shown
              as zero.
            </p>
          </div>
        </div>

        {summary.ratedSessionsCount === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-background/40 px-4 py-10 text-center">
            <Activity className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
            <p className="mt-2.5 text-sm font-medium text-foreground">
              No focus ratings recorded in this date range yet.
            </p>
          </div>
        ) : (
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={200} minHeight={200}>
              <LineChart
                data={summary.dailySeries}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[1, 5]}
                  ticks={[1, 2, 3, 4, 5]}
                  tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    borderRadius: "0.75rem",
                    color: "var(--foreground)",
                  }}
                  formatter={(value) => [`${value} / 5`, "Focus"]}
                />
                <Line
                  type="monotone"
                  dataKey="avgFocus"
                  name="Avg Focus"
                  stroke="#8b5cf6"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "#8b5cf6" }}
                  connectNulls={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}
