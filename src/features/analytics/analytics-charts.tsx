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

const TOOLTIP_STYLE = {
  backgroundColor: "var(--popover)",
  borderColor: "var(--border)",
  borderRadius: "0.875rem",
  color: "var(--foreground)",
  boxShadow: "var(--elevation-4)",
  fontSize: "12px",
  padding: "8px 12px",
} as const;

/** Shared SVG gradient definitions referenced by bar fills. */
const CHART_GRADIENTS = (
  <defs>
    <linearGradient id="lf-bar-primary" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#8b5cf6" />
      <stop offset="100%" stopColor="#6366f1" />
    </linearGradient>
    <linearGradient id="lf-bar-horizontal" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#6366f1" />
      <stop offset="100%" stopColor="#38bdf8" />
    </linearGradient>
  </defs>
);

/**
 * Responsive Recharts visualizations for study hours, subject breakdown, and focus trend.
 */
export function AnalyticsCharts({ summary }: AnalyticsChartsProps) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* Planned vs Actual Study Hours */}
      <section className="surface p-5 lg:col-span-2">
        <div className="mb-4 flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary ring-1 ring-inset ring-primary/20">
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-bold tracking-tight">Planned vs. Actual Study Hours</h2>
            <p className="text-xs text-muted-foreground">
              Recorded sessions on {summary.daysWithRecords} of {summary.totalDaysInRange} days.
              Days without sessions are shown as missing data rather than active zero-hour blocks.
            </p>
          </div>
        </div>

        {summary.daysWithRecords === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-secondary/30 px-4 py-10 text-center">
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
                {CHART_GRADIENTS}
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
                  cursor={{ fill: "var(--accent)", opacity: 0.5, radius: 8 }}
                  contentStyle={TOOLTIP_STYLE}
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
                  fill="#94a3b8"
                  fillOpacity={0.45}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
                <Bar
                  dataKey="actualHours"
                  name="Actual (h)"
                  fill="url(#lf-bar-primary)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Subject-wise Time Distribution */}
      <section className="surface p-5">
        <div className="mb-4 flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/12 text-sky-600 ring-1 ring-inset ring-sky-500/20 dark:text-sky-400">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-bold tracking-tight">Subject-wise Study Time</h2>
            <p className="text-xs text-muted-foreground">
              Actual hours logged per subject across the selected range.
            </p>
          </div>
        </div>

        {summary.subjectBreakdown.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-secondary/30 px-4 py-10 text-center">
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
                {CHART_GRADIENTS}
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
                  cursor={{ fill: "var(--accent)", opacity: 0.5, radius: 8 }}
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value) => [`${value}h`, "Logged"]}
                />
                <Bar
                  dataKey="actualHours"
                  name="Logged Hours"
                  fill="url(#lf-bar-horizontal)"
                  radius={[0, 8, 8, 0]}
                  maxBarSize={22}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Focus Rating Trend */}
      <section className="surface p-5">
        <div className="mb-4 flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/12 text-violet-600 ring-1 ring-inset ring-violet-500/20 dark:text-violet-300">
            <Activity className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-bold tracking-tight">Focus Rating Trend</h2>
            <p className="text-xs text-muted-foreground">
              Average daily focus (1–5). Days without rated sessions are omitted rather than shown
              as zero.
            </p>
          </div>
        </div>

        {summary.ratedSessionsCount === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-secondary/30 px-4 py-10 text-center">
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
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value) => [`${value} / 5`, "Focus"]}
                />
                <Line
                  type="monotone"
                  dataKey="avgFocus"
                  name="Avg Focus"
                  stroke="#8b5cf6"
                  strokeWidth={3}
                  dot={{ r: 4, fill: "var(--card)", stroke: "#8b5cf6", strokeWidth: 2.5 }}
                  activeDot={{ r: 6, fill: "#8b5cf6", stroke: "var(--card)", strokeWidth: 2 }}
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
