import { useQuery } from "@tanstack/react-query";
import {
  fetchAnalyticsRevisions,
  fetchAnalyticsSessions,
  getAnalyticsDateRange,
} from "@/features/analytics/analytics-api";
import { computeAnalyticsSummary } from "@/features/analytics/analytics-calc";
import { useAuth } from "@/features/auth/use-auth";

export function useStudyAnalytics(todayDate: string, rangeDays: 7 | 14 | 30) {
  const { user } = useAuth();
  const { startDate, endDate } = getAnalyticsDateRange(todayDate, rangeDays);

  return useQuery({
    queryKey: ["analytics", user?.id, startDate, endDate] as const,
    queryFn: async () => {
      const [sessions, revisions] = await Promise.all([
        fetchAnalyticsSessions(user!.id, startDate, endDate),
        fetchAnalyticsRevisions(user!.id),
      ]);
      return computeAnalyticsSummary({
        sessions,
        revisions,
        startDate,
        endDate,
        todayDate,
      });
    },
    enabled: Boolean(user?.id && todayDate),
  });
}
