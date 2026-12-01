import { getSupabaseClient } from "@/lib/supabase/client";
import { sanitizePostgrestSearch } from "@/lib/supabase/search";
import type {
  LearningNoteRow,
  RevisionPriority,
  RevisionStatus,
  RevisionTaskRow,
} from "@/types/database";

export const REVISIONS_PAGE_SIZE = 20;

export type RevisionViewFilter = "all" | "overdue" | "upcoming" | "completed";
export type RevisionBucket = "overdue" | "due_today" | "upcoming" | "completed";

export type RevisionTaskWithNote = RevisionTaskRow & {
  learning_notes: Pick<LearningNoteRow, "id" | "title"> | null;
};

export interface RevisionFilters {
  page: number;
  pageSize?: number;
  todayDate: string;
  viewFilter?: RevisionViewFilter;
  priorityFilter?: "all" | RevisionPriority;
  search?: string;
}

export interface RevisionPageResult {
  tasks: RevisionTaskWithNote[];
  totalCount: number;
}

const REVISION_SELECT =
  "id, user_id, learning_note_id, topic, due_date, priority, status, completed_at, created_at, updated_at, learning_notes(id, title)";

/**
 * Classifies a revision task into overdue, due_today, upcoming, or completed relative to `todayDate`.
 */
export function classifyRevisionBucket(
  task: Pick<RevisionTaskRow, "due_date" | "status">,
  todayDate: string,
): RevisionBucket {
  if (task.status === "completed") {
    return "completed";
  }
  if (task.due_date < todayDate) {
    return "overdue";
  }
  if (task.due_date === todayDate) {
    return "due_today";
  }
  return "upcoming";
}

export async function fetchRevisionTasksPage(
  userId: string,
  filters: RevisionFilters,
): Promise<RevisionPageResult> {
  const supabase = getSupabaseClient();
  const pageSize = filters.pageSize ?? REVISIONS_PAGE_SIZE;
  const from = Math.max(0, (filters.page - 1) * pageSize);
  const to = from + pageSize - 1;

  let query = supabase
    .from("revision_tasks")
    .select(REVISION_SELECT, { count: "exact" })
    .eq("user_id", userId);

  if (filters.viewFilter === "completed") {
    query = query.eq("status", "completed");
  } else if (filters.viewFilter === "overdue") {
    query = query.neq("status", "completed").lt("due_date", filters.todayDate);
  } else if (filters.viewFilter === "upcoming") {
    query = query.neq("status", "completed").gte("due_date", filters.todayDate);
  }

  if (filters.priorityFilter && filters.priorityFilter !== "all") {
    query = query.eq("priority", filters.priorityFilter);
  }

  const searchTerm = filters.search ? sanitizePostgrestSearch(filters.search) : "";
  if (searchTerm) {
    query = query.ilike("topic", `%${searchTerm}%`);
  }

  const { data, count, error } = await query
    .order("due_date", { ascending: true })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    throw new Error(error.message);
  }

  return {
    tasks: (data ?? []) as unknown as RevisionTaskWithNote[],
    totalCount: count ?? data?.length ?? 0,
  };
}

export async function createRevisionTask(params: {
  userId: string;
  learning_note_id: string | null;
  topic: string;
  due_date: string;
  priority: RevisionPriority;
  status: RevisionStatus;
  completed_at: string | null;
}): Promise<RevisionTaskRow> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("revision_tasks")
    .insert({
      user_id: params.userId,
      learning_note_id: params.learning_note_id,
      topic: params.topic,
      due_date: params.due_date,
      priority: params.priority,
      status: params.status,
      completed_at: params.completed_at,
    })
    .select(
      "id, user_id, learning_note_id, topic, due_date, priority, status, completed_at, created_at, updated_at",
    )
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function updateRevisionTask(params: {
  id: string;
  userId: string;
  updates: Partial<
    Pick<
      RevisionTaskRow,
      "learning_note_id" | "topic" | "due_date" | "priority" | "status" | "completed_at"
    >
  >;
}): Promise<RevisionTaskRow> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("revision_tasks")
    .update(params.updates)
    .eq("id", params.id)
    .eq("user_id", params.userId)
    .select(
      "id, user_id, learning_note_id, topic, due_date, priority, status, completed_at, created_at, updated_at",
    )
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function deleteRevisionTask(params: { id: string; userId: string }): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from("revision_tasks")
    .delete()
    .eq("id", params.id)
    .eq("user_id", params.userId);

  if (error) {
    throw new Error(error.message);
  }
}
