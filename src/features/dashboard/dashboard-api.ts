import { shiftDateString } from "@/lib/date/local-date";
import { getSupabaseClient } from "@/lib/supabase/client";
import type { LearningNoteRow, RevisionTaskRow, StudySessionRow } from "@/types/database";

export type StreakSessionRow = Pick<StudySessionRow, "session_date" | "status" | "actual_minutes">;
export type WeeklySessionRow = Pick<
  StudySessionRow,
  "session_date" | "planned_minutes" | "actual_minutes" | "status"
>;
export type DashboardNotePreview = Pick<
  LearningNoteRow,
  "id" | "title" | "key_takeaway" | "created_at"
>;
export type DashboardRevisionPreview = Pick<
  RevisionTaskRow,
  "id" | "topic" | "due_date" | "priority" | "status"
>;

export async function fetchRecentSessionsForStreak(
  userId: string,
  endDateStr: string,
): Promise<StreakSessionRow[]> {
  const supabase = getSupabaseClient();
  const startDateStr = shiftDateString(endDateStr, -60);
  const { data, error } = await supabase
    .from("study_sessions")
    .select("session_date, status, actual_minutes")
    .eq("user_id", userId)
    .gte("session_date", startDateStr)
    .lte("session_date", endDateStr);

  if (error) {
    throw new Error(error.message);
  }
  return data ?? [];
}

export async function fetchWeeklyStudySessions(
  userId: string,
  endDateStr: string,
): Promise<WeeklySessionRow[]> {
  const supabase = getSupabaseClient();
  const startDateStr = shiftDateString(endDateStr, -6);
  const { data, error } = await supabase
    .from("study_sessions")
    .select("session_date, planned_minutes, actual_minutes, status")
    .eq("user_id", userId)
    .gte("session_date", startDateStr)
    .lte("session_date", endDateStr)
    .order("session_date", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }
  return data ?? [];
}

export async function fetchRecentNotesPreview(userId: string): Promise<DashboardNotePreview[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("learning_notes")
    .select("id, title, key_takeaway, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(5);

  if (error) {
    throw new Error(error.message);
  }
  return data ?? [];
}

export async function fetchUpcomingRevisionsPreview(
  userId: string,
): Promise<DashboardRevisionPreview[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("revision_tasks")
    .select("id, topic, due_date, priority, status")
    .eq("user_id", userId)
    .neq("status", "completed")
    .order("due_date", { ascending: true })
    .limit(5);

  if (error) {
    throw new Error(error.message);
  }
  return data ?? [];
}
