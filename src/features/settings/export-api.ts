import { getSupabaseClient } from "@/lib/supabase/client";
import type {
  DoubtRow,
  LearningNoteRow,
  ProfileRow,
  RevisionTaskRow,
  ScheduleSlotRow,
  StudySessionRow,
} from "@/types/database";

export interface LearnFlowExportPayload {
  app: "LearnFlow";
  schema_version: 2;
  exported_at: string;
  user_id: string;
  profile: ProfileRow | null;
  schedule_slots: ScheduleSlotRow[];
  study_sessions: StudySessionRow[];
  learning_notes: LearningNoteRow[];
  doubts: DoubtRow[];
  revision_tasks: RevisionTaskRow[];
}

/**
 * Escapes a single CSV field using RFC 4180 quoting and neutralizes spreadsheet formula injection.
 */
export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return "";
  let str = String(value);
  if (/^[=+\-@]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Serializes study session rows into a portable CSV spreadsheet string.
 */
export function formatStudySessionsCsv(sessions: readonly StudySessionRow[]): string {
  const headers = [
    "id",
    "session_date",
    "start_time",
    "end_time",
    "subject",
    "topic",
    "learning_target",
    "learning_resources",
    "planned_minutes",
    "actual_minutes",
    "focus_score",
    "status",
    "started_at",
    "ended_at",
    "created_at",
    "updated_at",
  ];

  const lines = [headers.join(",")];
  for (const session of sessions) {
    lines.push(
      [
        session.id,
        session.session_date,
        session.start_time,
        session.end_time,
        session.subject,
        session.topic,
        session.learning_target,
        session.learning_resources,
        session.planned_minutes,
        session.actual_minutes,
        session.focus_score,
        session.status,
        session.started_at,
        session.ended_at,
        session.created_at,
        session.updated_at,
      ]
        .map(escapeCsvCell)
        .join(","),
    );
  }
  return lines.join("\r\n");
}

/**
 * Fetches all user-owned records from Supabase under RLS for full backup export.
 */
export async function fetchUserExportData(userId: string): Promise<LearnFlowExportPayload> {
  const supabase = getSupabaseClient();

  const [profileRes, slotsRes, sessionsRes, notesRes, doubtsRes, revisionsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, avatar_url, timezone, created_at, updated_at")
      .eq("id", userId)
      .maybeSingle(),
    supabase
      .from("schedule_slots")
      .select(
        "id, user_id, start_time, end_time, activity, activity_type, is_active, sort_order, created_at, updated_at",
      )
      .eq("user_id", userId)
      .order("sort_order", { ascending: true }),
    supabase
      .from("study_sessions")
      .select(
        "id, user_id, session_date, start_time, end_time, subject, topic, learning_target, learning_resources, planned_minutes, actual_minutes, focus_score, status, started_at, ended_at, created_at, updated_at",
      )
      .eq("user_id", userId)
      .order("session_date", { ascending: false }),
    supabase
      .from("learning_notes")
      .select(
        "id, user_id, session_id, title, content, key_takeaway, example, created_at, updated_at",
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("doubts")
      .select(
        "id, user_id, session_id, learning_note_id, question, explanation, solution, status, created_at, updated_at",
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("revision_tasks")
      .select(
        "id, user_id, learning_note_id, topic, due_date, priority, status, completed_at, created_at, updated_at",
      )
      .eq("user_id", userId)
      .order("due_date", { ascending: true }),
  ]);

  const errors = [
    profileRes.error,
    slotsRes.error,
    sessionsRes.error,
    notesRes.error,
    doubtsRes.error,
    revisionsRes.error,
  ].filter(Boolean);

  if (errors.length > 0) {
    throw new Error(errors[0]!.message);
  }

  return {
    app: "LearnFlow",
    schema_version: 2,
    exported_at: new Date().toISOString(),
    user_id: userId,
    profile: profileRes.data ?? null,
    schedule_slots: slotsRes.data ?? [],
    study_sessions: sessionsRes.data ?? [],
    learning_notes: notesRes.data ?? [],
    doubts: doubtsRes.data ?? [],
    revision_tasks: revisionsRes.data ?? [],
  };
}

/**
 * Triggers a browser file download cleanly for serialized JSON or CSV export content.
 */
export function triggerTextDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
