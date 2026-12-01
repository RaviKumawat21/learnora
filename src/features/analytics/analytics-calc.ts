import { format, parseISO } from "date-fns";
import type { AnalyticsRevisionRow, AnalyticsSessionRow } from "@/features/analytics/analytics-api";
import { shiftDateString } from "@/lib/date/local-date";

export interface DailyAnalyticsPoint {
  date: string;
  label: string;
  plannedHours: number;
  actualHours: number;
  plannedMinutes: number;
  actualMinutes: number;
  avgFocus: number | null;
  hasRecordedSession: boolean;
}

export interface WeeklyAnalyticsPoint {
  weekLabel: string;
  plannedHours: number;
  actualHours: number;
}

export interface SubjectBreakdownItem {
  subject: string;
  actualMinutes: number;
  actualHours: number;
  sessionsCount: number;
}

export interface AnalyticsSummary {
  totalPlannedMinutes: number;
  totalActualMinutes: number;
  totalSessions: number;
  completedSessions: number;
  completionRatePct: number | null;
  averageFocus: number | null;
  ratedSessionsCount: number;
  daysWithRecords: number;
  totalDaysInRange: number;
  dailySeries: DailyAnalyticsPoint[];
  weeklySeries: WeeklyAnalyticsPoint[];
  subjectBreakdown: SubjectBreakdownItem[];
  revisionStats: {
    total: number;
    completed: number;
    overdue: number;
    pendingOrActive: number;
    completionRatePct: number | null;
  };
}

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Computes analytics strictly from database rows, keeping missing days distinct from 0m sessions.
 */
export function computeAnalyticsSummary(params: {
  sessions: readonly AnalyticsSessionRow[];
  revisions: readonly AnalyticsRevisionRow[];
  startDate: string;
  endDate: string;
  todayDate: string;
}): AnalyticsSummary {
  const { sessions, revisions, startDate, endDate, todayDate } = params;

  const byDate = new Map<
    string,
    {
      plannedMinutes: number;
      actualMinutes: number;
      focusSum: number;
      focusCount: number;
      sessionCount: number;
    }
  >();

  const bySubject = new Map<string, { actualMinutes: number; sessionsCount: number }>();

  let totalPlannedMinutes = 0;
  let totalActualMinutes = 0;
  let completedSessions = 0;
  let totalFocusSum = 0;
  let ratedSessionsCount = 0;

  for (const session of sessions) {
    totalPlannedMinutes += session.planned_minutes;
    totalActualMinutes += session.actual_minutes;
    if (session.status === "done") {
      completedSessions += 1;
    }
    if (session.focus_score !== null) {
      totalFocusSum += session.focus_score;
      ratedSessionsCount += 1;
    }

    const dayBucket = byDate.get(session.session_date) ?? {
      plannedMinutes: 0,
      actualMinutes: 0,
      focusSum: 0,
      focusCount: 0,
      sessionCount: 0,
    };
    dayBucket.plannedMinutes += session.planned_minutes;
    dayBucket.actualMinutes += session.actual_minutes;
    dayBucket.sessionCount += 1;
    if (session.focus_score !== null) {
      dayBucket.focusSum += session.focus_score;
      dayBucket.focusCount += 1;
    }
    byDate.set(session.session_date, dayBucket);

    const subjectName = session.subject.trim() || "Untagged";
    const subjectBucket = bySubject.get(subjectName) ?? { actualMinutes: 0, sessionsCount: 0 };
    subjectBucket.actualMinutes += session.actual_minutes;
    subjectBucket.sessionsCount += 1;
    bySubject.set(subjectName, subjectBucket);
  }

  const dailySeries: DailyAnalyticsPoint[] = [];
  let cursor = startDate;
  let daysWithRecords = 0;

  while (cursor <= endDate) {
    const bucket = byDate.get(cursor);
    const hasRecordedSession = Boolean(bucket && bucket.sessionCount > 0);
    if (hasRecordedSession) {
      daysWithRecords += 1;
    }

    const plannedMinutes = bucket?.plannedMinutes ?? 0;
    const actualMinutes = bucket?.actualMinutes ?? 0;

    dailySeries.push({
      date: cursor,
      label: format(parseISO(cursor), "MMM d"),
      plannedHours: roundTwo(plannedMinutes / 60),
      actualHours: roundTwo(actualMinutes / 60),
      plannedMinutes,
      actualMinutes,
      avgFocus:
        bucket && bucket.focusCount > 0 ? roundTwo(bucket.focusSum / bucket.focusCount) : null,
      hasRecordedSession,
    });

    cursor = shiftDateString(cursor, 1);
  }

  // Group daily points into 7-day rolling buckets for weekly totals
  const weeklySeries: WeeklyAnalyticsPoint[] = [];
  for (let i = 0; i < dailySeries.length; i += 7) {
    const slice = dailySeries.slice(i, i + 7);
    const plannedSum = slice.reduce((acc, d) => acc + d.plannedMinutes, 0);
    const actualSum = slice.reduce((acc, d) => acc + d.actualMinutes, 0);
    const firstLabel = slice[0]?.label ?? "";
    const lastLabel = slice[slice.length - 1]?.label ?? "";
    weeklySeries.push({
      weekLabel: slice.length > 1 ? `${firstLabel}–${lastLabel}` : firstLabel,
      plannedHours: roundTwo(plannedSum / 60),
      actualHours: roundTwo(actualSum / 60),
    });
  }

  const subjectBreakdown: SubjectBreakdownItem[] = Array.from(bySubject.entries())
    .map(([subject, stats]) => ({
      subject,
      actualMinutes: stats.actualMinutes,
      actualHours: roundTwo(stats.actualMinutes / 60),
      sessionsCount: stats.sessionsCount,
    }))
    .sort((a, b) => b.actualMinutes - a.actualMinutes);

  let completedRevisions = 0;
  let overdueRevisions = 0;
  let pendingOrActiveRevisions = 0;

  for (const rev of revisions) {
    if (rev.status === "completed") {
      completedRevisions += 1;
    } else {
      pendingOrActiveRevisions += 1;
      if (rev.due_date < todayDate) {
        overdueRevisions += 1;
      }
    }
  }

  return {
    totalPlannedMinutes,
    totalActualMinutes,
    totalSessions: sessions.length,
    completedSessions,
    completionRatePct:
      sessions.length > 0 ? Math.round((completedSessions / sessions.length) * 100) : null,
    averageFocus: ratedSessionsCount > 0 ? roundTwo(totalFocusSum / ratedSessionsCount) : null,
    ratedSessionsCount,
    daysWithRecords,
    totalDaysInRange: dailySeries.length,
    dailySeries,
    weeklySeries,
    subjectBreakdown,
    revisionStats: {
      total: revisions.length,
      completed: completedRevisions,
      overdue: overdueRevisions,
      pendingOrActive: pendingOrActiveRevisions,
      completionRatePct:
        revisions.length > 0 ? Math.round((completedRevisions / revisions.length) * 100) : null,
    },
  };
}
