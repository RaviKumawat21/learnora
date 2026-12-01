import { shiftDateString } from "@/lib/date/local-date";
import { getSupabaseClient } from "@/lib/supabase/client";
import type { RevisionTaskRow, StudySessionRow } from "@/types/database";

export type AnalyticsSessionRow = Pick<
  StudySessionRow,
  "session_date" | "subject" | "planned_minutes" | "actual_minutes" | "focus_score" | "status"
>;

export type AnalyticsRevisionRow = Pick<RevisionTaskRow, "due_date" | "status">;

export async function fetchAnalyticsSessions(
  userId: string,
  startDate: string,
  endDate: string,
): Promise<AnalyticsSessionRow[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("study_sessions")
    .select("session_date, subject, planned_minutes, actual_minutes, focus_score, status")
    .eq("user_id", userId)
    .gte("session_date", startDate)
    .lte("session_date", endDate)
    .order("session_date", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }
  return data ?? [];
}

export async function fetchAnalyticsRevisions(userId: string): Promise<AnalyticsRevisionRow[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("revision_tasks")
    .select("due_date, status")
    .eq("user_id", userId);

  if (error) {
    throw new Error(error.message);
  }
  return data ?? [];
}

export function getAnalyticsDateRange(
  endDate: string,
  rangeDays: 7 | 14 | 30,
): { startDate: string; endDate: string } {
  return {
    startDate: shiftDateString(endDate, -(rangeDays - 1)),
    endDate,
  };
}
