import { getSupabaseClient } from "@/lib/supabase/client";
import { sanitizePostgrestSearch } from "@/lib/supabase/search";
import type { DoubtRow, DoubtStatus, LearningNoteRow, StudySessionRow } from "@/types/database";

export const DOUBTS_PAGE_SIZE = 10;

export type DoubtStatusFilter = "all" | "unresolved" | DoubtStatus;

export type DoubtWithRelations = DoubtRow & {
  study_sessions: Pick<StudySessionRow, "id" | "session_date" | "subject" | "topic"> | null;
  learning_notes: Pick<LearningNoteRow, "id" | "title"> | null;
};

export type NoteLinkOption = Pick<LearningNoteRow, "id" | "title" | "created_at">;

export interface DoubtsFilters {
  page: number;
  pageSize?: number;
  search?: string;
  statusFilter?: DoubtStatusFilter;
  noteId?: string;
  sessionId?: string;
}

export interface DoubtsPageResult {
  doubts: DoubtWithRelations[];
  totalCount: number;
}

const DOUBT_SELECT =
  "id, user_id, session_id, learning_note_id, question, explanation, solution, status, created_at, updated_at, study_sessions(id, session_date, subject, topic), learning_notes(id, title)";

/**
 * Fetches paginated doubts filtered by status (including unresolved), search keyword, note, or session.
 */
export async function fetchDoubtsPage(
  userId: string,
  filters: DoubtsFilters,
): Promise<DoubtsPageResult> {
  const supabase = getSupabaseClient();
  const pageSize = filters.pageSize ?? DOUBTS_PAGE_SIZE;
  const from = Math.max(0, (filters.page - 1) * pageSize);
  const to = from + pageSize - 1;

  let query = supabase
    .from("doubts")
    .select(DOUBT_SELECT, { count: "exact" })
    .eq("user_id", userId);

  if (filters.statusFilter === "unresolved") {
    query = query.in("status", ["open", "in_progress"]);
  } else if (filters.statusFilter && filters.statusFilter !== "all") {
    query = query.eq("status", filters.statusFilter);
  }

  if (filters.noteId) {
    query = query.eq("learning_note_id", filters.noteId);
  }

  if (filters.sessionId) {
    query = query.eq("session_id", filters.sessionId);
  }

  const searchTerm = filters.search ? sanitizePostgrestSearch(filters.search) : "";
  if (searchTerm) {
    query = query.or(
      `question.ilike.%${searchTerm}%,explanation.ilike.%${searchTerm}%,solution.ilike.%${searchTerm}%`,
    );
  }

  const { data, count, error } = await query
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    throw new Error(error.message);
  }

  return {
    doubts: (data ?? []) as unknown as DoubtWithRelations[],
    totalCount: count ?? data?.length ?? 0,
  };
}

export async function fetchNoteOptionsForLinking(userId: string): Promise<NoteLinkOption[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("learning_notes")
    .select("id, title, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    throw new Error(error.message);
  }
  return data ?? [];
}

export async function createDoubt(params: {
  userId: string;
  session_id: string | null;
  learning_note_id: string | null;
  question: string;
  explanation: string;
  solution: string;
  status: DoubtStatus;
}): Promise<DoubtRow> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("doubts")
    .insert({
      user_id: params.userId,
      session_id: params.session_id,
      learning_note_id: params.learning_note_id,
      question: params.question,
      explanation: params.explanation,
      solution: params.solution,
      status: params.status,
    })
    .select(
      "id, user_id, session_id, learning_note_id, question, explanation, solution, status, created_at, updated_at",
    )
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function updateDoubt(params: {
  id: string;
  userId: string;
  updates: Partial<
    Pick<
      DoubtRow,
      "session_id" | "learning_note_id" | "question" | "explanation" | "solution" | "status"
    >
  >;
}): Promise<DoubtRow> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("doubts")
    .update(params.updates)
    .eq("id", params.id)
    .eq("user_id", params.userId)
    .select(
      "id, user_id, session_id, learning_note_id, question, explanation, solution, status, created_at, updated_at",
    )
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function deleteDoubt(params: { id: string; userId: string }): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from("doubts")
    .delete()
    .eq("id", params.id)
    .eq("user_id", params.userId);

  if (error) {
    throw new Error(error.message);
  }
}
