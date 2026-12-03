import { computeDurationMinutes, normalizeTimeHHMM, timeToMinutes } from "@/lib/date/local-date";
import { getSupabaseClient } from "@/lib/supabase/client";
import type { ScheduleSlotRow, SessionStatus, StudySessionRow } from "@/types/database";

const SESSION_COLUMNS =
  "id, user_id, session_date, start_time, end_time, subject, topic, learning_target, learning_resources, planned_minutes, actual_minutes, focus_score, status, started_at, ended_at, created_at, updated_at";

export interface DailyPlanItem {
  key: string;
  slot: ScheduleSlotRow | null;
  session: StudySessionRow | null;
  startTime: string;
  endTime: string;
  title: string;
  activityType: ScheduleSlotRow["activity_type"];
  plannedMinutes: number;
  actualMinutes: number;
  status: SessionStatus;
  countsTowardStudy: boolean;
}

export interface DailyStudyTotals {
  plannedStudyMinutes: number;
  completedStudyMinutes: number;
  totalStudyBlocks: number;
  completedStudyBlocks: number;
  wellnessAndBreakBlocks: number;
}

/**
 * Merges active schedule slots with recorded study sessions for a single local calendar date.
 * Wellness and break slots appear in the day's timeline but do not count as focused study time.
 */
export function buildDailyPlan(
  slots: readonly ScheduleSlotRow[],
  sessions: readonly StudySessionRow[],
): { items: DailyPlanItem[]; totals: DailyStudyTotals } {
  const activeSlots = slots.filter((slot) => slot.is_active);
  const usedSessionIds = new Set<string>();
  const items: DailyPlanItem[] = [];

  for (const slot of activeSlots) {
    const slotStart = normalizeTimeHHMM(slot.start_time);
    const slotEnd = normalizeTimeHHMM(slot.end_time);

    const matchedSession =
      sessions.find((session) => {
        if (usedSessionIds.has(session.id)) return false;
        return (
          normalizeTimeHHMM(session.start_time) === slotStart &&
          normalizeTimeHHMM(session.end_time) === slotEnd
        );
      }) ?? null;

    if (matchedSession) {
      usedSessionIds.add(matchedSession.id);
    }

    const plannedMinutes =
      matchedSession?.planned_minutes ?? computeDurationMinutes(slotStart, slotEnd);
    const actualMinutes = matchedSession?.actual_minutes ?? 0;
    const status: SessionStatus = matchedSession?.status ?? "not_started";
    const countsTowardStudy = slot.activity_type === "study" || slot.activity_type === "other";

    items.push({
      key: `slot-${slot.id}`,
      slot,
      session: matchedSession,
      startTime: slotStart,
      endTime: slotEnd,
      title: slot.activity,
      activityType: slot.activity_type,
      plannedMinutes,
      actualMinutes,
      status,
      countsTowardStudy,
    });
  }

  // Include custom/rescheduled sessions not tied to an active slot time window.
  for (const session of sessions) {
    if (usedSessionIds.has(session.id)) continue;
    const start = normalizeTimeHHMM(session.start_time);
    const end = normalizeTimeHHMM(session.end_time);
    items.push({
      key: `session-${session.id}`,
      slot: null,
      session,
      startTime: start,
      endTime: end,
      title: session.subject || session.topic || "Custom study session",
      activityType: "study",
      plannedMinutes: session.planned_minutes,
      actualMinutes: session.actual_minutes,
      status: session.status,
      countsTowardStudy: true,
    });
  }

  items.sort((a, b) => a.startTime.localeCompare(b.startTime));

  const totals: DailyStudyTotals = {
    plannedStudyMinutes: 0,
    completedStudyMinutes: 0,
    totalStudyBlocks: 0,
    completedStudyBlocks: 0,
    wellnessAndBreakBlocks: 0,
  };

  for (const item of items) {
    if (!item.countsTowardStudy) {
      totals.wellnessAndBreakBlocks += 1;
      continue;
    }
    totals.totalStudyBlocks += 1;
    totals.plannedStudyMinutes += item.plannedMinutes;
    totals.completedStudyMinutes += item.actualMinutes;
    if (item.status === "done") {
      totals.completedStudyBlocks += 1;
    }
  }

  return { items, totals };
}

/**
 * Returns true when `nowMinutes` (0–1439) falls inside `[startTime, endTime)` and the block is not completed/skipped.
 */
export function isCurrentTimeWindow(item: DailyPlanItem, nowMinutes: number): boolean {
  if (item.status === "done" || item.status === "skipped") {
    return false;
  }
  const startMin = timeToMinutes(item.startTime);
  const endMin = timeToMinutes(item.endTime);
  if (Number.isNaN(startMin) || Number.isNaN(endMin)) {
    return false;
  }
  return nowMinutes >= startMin && nowMinutes < endMin;
}

function getTodaySortTier(item: DailyPlanItem, nowMinutes: number): number {
  if (item.status === "in_progress") {
    return 0;
  }

  const startMin = timeToMinutes(item.startTime);
  const endMin = timeToMinutes(item.endTime);
  const isFinished = item.status === "done" || item.status === "skipped";

  if (!isFinished && !Number.isNaN(startMin) && !Number.isNaN(endMin)) {
    if (nowMinutes >= startMin && nowMinutes < endMin) {
      return 1;
    }
    if (endMin > nowMinutes) {
      return 2;
    }
  }

  if (!isFinished && item.countsTowardStudy) {
    return 3;
  }

  return 4;
}

/**
 * Sorts today's events automatically by time with the current running or happening-now block on top,
 * followed by upcoming blocks in chronological time, unfinished earlier study blocks, and finished items.
 */
export function sortDailyPlanForCurrentTime(
  items: readonly DailyPlanItem[],
  nowMinutes: number,
): DailyPlanItem[] {
  return [...items].sort((a, b) => {
    const tierDiff = getTodaySortTier(a, nowMinutes) - getTodaySortTier(b, nowMinutes);
    if (tierDiff !== 0) {
      return tierDiff;
    }
    const startDiff = a.startTime.localeCompare(b.startTime);
    if (startDiff !== 0) {
      return startDiff;
    }
    return a.endTime.localeCompare(b.endTime);
  });
}

export async function fetchStudySessionsByDate(
  userId: string,
  sessionDate: string,
): Promise<StudySessionRow[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("study_sessions")
    .select(SESSION_COLUMNS)
    .eq("user_id", userId)
    .eq("session_date", sessionDate)
    .order("start_time", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }
  return data ?? [];
}

export async function createStudySession(params: {
  userId: string;
  session_date: string;
  start_time: string;
  end_time: string;
  subject: string;
  topic: string;
  learning_target?: string;
  learning_resources?: string;
  planned_minutes: number;
  actual_minutes: number;
  focus_score: number | null;
  status: SessionStatus;
  started_at?: string | null;
  ended_at?: string | null;
}): Promise<StudySessionRow> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("study_sessions")
    .insert({
      user_id: params.userId,
      session_date: params.session_date,
      start_time: params.start_time,
      end_time: params.end_time,
      subject: params.subject,
      topic: params.topic,
      learning_target: params.learning_target ?? "",
      learning_resources: params.learning_resources ?? "",
      planned_minutes: params.planned_minutes,
      actual_minutes: params.actual_minutes,
      focus_score: params.focus_score,
      status: params.status,
      started_at: params.started_at ?? null,
      ended_at: params.ended_at ?? null,
    })
    .select(SESSION_COLUMNS)
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function updateStudySession(params: {
  id: string;
  userId: string;
  updates: Partial<
    Pick<
      StudySessionRow,
      | "start_time"
      | "end_time"
      | "subject"
      | "topic"
      | "learning_target"
      | "learning_resources"
      | "planned_minutes"
      | "actual_minutes"
      | "focus_score"
      | "status"
      | "started_at"
      | "ended_at"
    >
  >;
}): Promise<StudySessionRow> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("study_sessions")
    .update(params.updates)
    .eq("id", params.id)
    .eq("user_id", params.userId)
    .select(SESSION_COLUMNS)
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function deleteStudySession(params: { id: string; userId: string }): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from("study_sessions")
    .delete()
    .eq("id", params.id)
    .eq("user_id", params.userId);

  if (error) {
    throw new Error(error.message);
  }
}
