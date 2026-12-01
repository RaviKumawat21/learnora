import { getSupabaseClient } from "@/lib/supabase/client";
import { sanitizePostgrestSearch } from "@/lib/supabase/search";
import type { DoubtRow, LearningNoteRow, StudySessionRow } from "@/types/database";

export const JOURNAL_PAGE_SIZE = 10;

export type SessionSummaryOption = Pick<
  StudySessionRow,
  "id" | "session_date" | "start_time" | "end_time" | "subject" | "topic"
>;

export interface LearningNoteWithSession extends LearningNoteRow {
  study_sessions: SessionSummaryOption | null;
}

export type LinkedDoubtSummary = Pick<DoubtRow, "id" | "learning_note_id" | "question" | "status">;

export interface LearningNotesFilters {
  page: number;
  pageSize?: number;
  search?: string;
  date?: string;
  subject?: string;
  topic?: string;
  sessionId?: string;
}

export interface LearningNotesPageResult {
  notes: LearningNoteWithSession[];
  totalCount: number;
  linkedDoubtsByNote: Record<string, LinkedDoubtSummary[]>;
}

/**
 * Fetches a paginated list of learning notes with optional keyword search and session/date filters.
 */
export async function fetchLearningNotesPage(
  userId: string,
  filters: LearningNotesFilters,
): Promise<LearningNotesPageResult> {
  const supabase = getSupabaseClient();
  const pageSize = filters.pageSize ?? JOURNAL_PAGE_SIZE;
  const from = Math.max(0, (filters.page - 1) * pageSize);
  const to = from + pageSize - 1;

  const hasSessionFilter = Boolean(filters.subject?.trim() || filters.topic?.trim());
  const sessionRelation = hasSessionFilter ? "study_sessions!inner" : "study_sessions";

  let query = supabase
    .from("learning_notes")
    .select(
      `id, user_id, session_id, title, content, key_takeaway, example, created_at, updated_at, ${sessionRelation}(id, session_date, start_time, end_time, subject, topic)`,
      { count: "exact" },
    )
    .eq("user_id", userId);

  if (filters.sessionId) {
    query = query.eq("session_id", filters.sessionId);
  }

  if (filters.date) {
    query = query
      .gte("created_at", `${filters.date}T00:00:00`)
      .lte("created_at", `${filters.date}T23:59:59.999`);
  }

  const subjectTerm = filters.subject ? sanitizePostgrestSearch(filters.subject) : "";
  if (subjectTerm) {
    query = query.ilike("study_sessions.subject", `%${subjectTerm}%`);
  }

  const topicTerm = filters.topic ? sanitizePostgrestSearch(filters.topic) : "";
  if (topicTerm) {
    query = query.ilike("study_sessions.topic", `%${topicTerm}%`);
  }

  const searchTerm = filters.search ? sanitizePostgrestSearch(filters.search) : "";
  if (searchTerm) {
    query = query.or(
      `title.ilike.%${searchTerm}%,content.ilike.%${searchTerm}%,key_takeaway.ilike.%${searchTerm}%,example.ilike.%${searchTerm}%`,
    );
  }

  const { data, count, error } = await query
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    throw new Error(error.message);
  }

  const notes = (data ?? []) as unknown as LearningNoteWithSession[];
  const noteIds = notes.map((n) => n.id);
  const linkedDoubtsByNote: Record<string, LinkedDoubtSummary[]> = {};

  if (noteIds.length > 0) {
    const { data: doubtsData, error: doubtsError } = await supabase
      .from("doubts")
      .select("id, learning_note_id, question, status")
      .eq("user_id", userId)
      .in("learning_note_id", noteIds)
      .order("created_at", { ascending: false });

    if (doubtsError) {
      throw new Error(doubtsError.message);
    }

    for (const doubt of doubtsData ?? []) {
      if (!doubt.learning_note_id) continue;
      if (!linkedDoubtsByNote[doubt.learning_note_id]) {
        linkedDoubtsByNote[doubt.learning_note_id] = [];
      }
      linkedDoubtsByNote[doubt.learning_note_id].push(doubt);
    }
  }

  return {
    notes,
    totalCount: count ?? notes.length,
    linkedDoubtsByNote,
  };
}

export async function fetchSessionOptionsForLinking(
  userId: string,
): Promise<SessionSummaryOption[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("study_sessions")
    .select("id, session_date, start_time, end_time, subject, topic")
    .eq("user_id", userId)
    .order("session_date", { ascending: false })
    .order("start_time", { ascending: false })
    .limit(50);

  if (error) {
    throw new Error(error.message);
  }
  return data ?? [];
}

export async function createLearningNote(params: {
  userId: string;
  session_id: string | null;
  title: string;
  content: string;
  key_takeaway: string;
  example: string;
}): Promise<LearningNoteRow> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("learning_notes")
    .insert({
      user_id: params.userId,
      session_id: params.session_id,
      title: params.title,
      content: params.content,
      key_takeaway: params.key_takeaway,
      example: params.example,
    })
    .select(
      "id, user_id, session_id, title, content, key_takeaway, example, created_at, updated_at",
    )
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function updateLearningNote(params: {
  id: string;
  userId: string;
  updates: Partial<
    Pick<LearningNoteRow, "session_id" | "title" | "content" | "key_takeaway" | "example">
  >;
}): Promise<LearningNoteRow> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("learning_notes")
    .update(params.updates)
    .eq("id", params.id)
    .eq("user_id", params.userId)
    .select(
      "id, user_id, session_id, title, content, key_takeaway, example, created_at, updated_at",
    )
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function deleteLearningNote(params: { id: string; userId: string }): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from("learning_notes")
    .delete()
    .eq("id", params.id)
    .eq("user_id", params.userId);

  if (error) {
    throw new Error(error.message);
  }
}
