import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/use-auth";
import {
  fetchRecentNotesPreview,
  fetchRecentSessionsForStreak,
  fetchUpcomingRevisionsPreview,
  fetchWeeklyStudySessions,
} from "@/features/dashboard/dashboard-api";
import { calculateStudyStreak, shiftDateString } from "@/lib/date/local-date";
import type { WeeklySessionRow } from "@/features/dashboard/dashboard-api";

export interface DailyBarSummary {
  date: string;
  plannedMinutes: number;
  actualMinutes: number;
}

/**
 * Aggregates raw sessions into a dense 7-day array ending on `endDateStr`.
 */
export function buildSevenDaySummary(
  sessions: readonly WeeklySessionRow[],
  endDateStr: string,
): DailyBarSummary[] {
  const byDate = new Map<string, { planned: number; actual: number }>();

  for (const session of sessions) {
    const existing = byDate.get(session.session_date) ?? { planned: 0, actual: 0 };
    existing.planned += session.planned_minutes;
    existing.actual += session.actual_minutes;
    byDate.set(session.session_date, existing);
  }

  const days: DailyBarSummary[] = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const date = shiftDateString(endDateStr, offset);
    const bucket = byDate.get(date);
    days.push({
      date,
      plannedMinutes: bucket?.planned ?? 0,
      actualMinutes: bucket?.actual ?? 0,
    });
  }
  return days;
}

export function useDashboardSummaries(selectedDate: string, todayDate: string) {
  const { user } = useAuth();
  const userId = user?.id;

  const streakQuery = useQuery({
    queryKey: ["dashboard", userId, "streak", todayDate],
    queryFn: async () => {
      const rows = await fetchRecentSessionsForStreak(userId!, todayDate);
      return calculateStudyStreak(rows, todayDate);
    },
    enabled: Boolean(userId && todayDate),
  });

  const weeklyQuery = useQuery({
    queryKey: ["dashboard", userId, "weekly", selectedDate],
    queryFn: async () => {
      const rows = await fetchWeeklyStudySessions(userId!, selectedDate);
      return buildSevenDaySummary(rows, selectedDate);
    },
    enabled: Boolean(userId && selectedDate),
  });

  const recentNotesQuery = useQuery({
    queryKey: ["dashboard", userId, "recent_notes"],
    queryFn: () => fetchRecentNotesPreview(userId!),
    enabled: Boolean(userId),
  });

  const upcomingRevisionsQuery = useQuery({
    queryKey: ["dashboard", userId, "upcoming_revisions"],
    queryFn: () => fetchUpcomingRevisionsPreview(userId!),
    enabled: Boolean(userId),
  });

  return {
    streakQuery,
    weeklyQuery,
    recentNotesQuery,
    upcomingRevisionsQuery,
  };
}
