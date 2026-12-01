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
      <section className="rounded-xl border border-border bg-card p-5 shadow-2xs lg:col-span-2">
        <div className="mb-4">
          <h2 className="text-base font-semibold tracking-tight">Planned vs. Actual Study Hours</h2>
          <p className="text-xs text-muted-foreground">
            Recorded sessions on {summary.daysWithRecords} of {summary.totalDaysInRange} days. Days
            without sessions are shown as missing data rather than active zero-hour blocks.
          </p>
        </div>

        <div className="h-72 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={200} minHeight={220}>
            <BarChart
              data={summary.dailySeries}
              margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} />
              <YAxis tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} unit="h" />
              <Tooltip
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
              <Legend />
              <Bar dataKey="plannedHours" name="Planned (h)" fill="#94a3b8" radius={[4, 4, 0, 0]} />
              <Bar dataKey="actualHours" name="Actual (h)" fill="#4f46e5" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Subject-wise Time Distribution */}
      <section className="rounded-xl border border-border bg-card p-5 shadow-2xs">
        <div className="mb-4">
          <h2 className="text-base font-semibold tracking-tight">Subject-wise Study Time</h2>
          <p className="text-xs text-muted-foreground">
            Actual hours logged per subject across the selected range.
          </p>
        </div>

        {summary.subjectBreakdown.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            No study sessions logged in this date range yet.
          </p>
        ) : (
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={200} minHeight={200}>
              <BarChart
                data={summary.subjectBreakdown.slice(0, 8)}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  type="number"
                  tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                  unit="h"
                />
                <YAxis
                  type="category"
                  dataKey="subject"
                  width={100}
                  tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                />
                <Tooltip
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
      <section className="rounded-xl border border-border bg-card p-5 shadow-2xs">
        <div className="mb-4">
          <h2 className="text-base font-semibold tracking-tight">Focus Rating Trend</h2>
          <p className="text-xs text-muted-foreground">
            Average daily focus (1–5). Days without rated sessions are omitted rather than shown as
            zero.
          </p>
        </div>

        {summary.ratedSessionsCount === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            No focus ratings recorded in this date range yet.
          </p>
        ) : (
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={200} minHeight={200}>
              <LineChart
                data={summary.dailySeries}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} />
                <YAxis
                  domain={[1, 5]}
                  ticks={[1, 2, 3, 4, 5]}
                  tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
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
                  stroke="#7c3aed"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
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
