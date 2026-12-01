import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/use-auth";
import {
  type RevisionFilters,
  createRevisionTask,
  deleteRevisionTask,
  fetchRevisionTasksPage,
  updateRevisionTask,
} from "@/features/revisions/revisions-api";
import type { RevisionTaskFormValues } from "@/lib/validation/revision";

export function useRevisionTasks(filters: RevisionFilters) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["revision_tasks", user?.id, filters] as const,
    queryFn: () => fetchRevisionTasksPage(user!.id, filters),
    enabled: Boolean(user?.id),
  });
}

export function useRevisionMutations() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  function invalidateRevisions() {
    if (!user?.id) return;
    void queryClient.invalidateQueries({ queryKey: ["revision_tasks", user.id] });
    void queryClient.invalidateQueries({ queryKey: ["dashboard", user.id] });
    void queryClient.invalidateQueries({ queryKey: ["analytics", user.id] });
  }

  const addRevision = useMutation({
    mutationFn: (values: RevisionTaskFormValues) => {
      if (!user) throw new Error("You must be signed in.");
      return createRevisionTask({
        userId: user.id,
        learning_note_id: values.learning_note_id ? values.learning_note_id : null,
        topic: values.topic,
        due_date: values.due_date,
        priority: values.priority,
        status: values.status,
        completed_at: values.status === "completed" ? new Date().toISOString() : null,
      });
    },
    onSuccess: invalidateRevisions,
  });

  const editRevision = useMutation({
    mutationFn: ({ id, values }: { id: string; values: Partial<RevisionTaskFormValues> }) => {
      if (!user) throw new Error("You must be signed in.");
      const completedUpdate =
        values.status !== undefined
          ? { completed_at: values.status === "completed" ? new Date().toISOString() : null }
          : {};

      return updateRevisionTask({
        id,
        userId: user.id,
        updates: {
          ...(values.topic !== undefined ? { topic: values.topic } : {}),
          ...(values.due_date !== undefined ? { due_date: values.due_date } : {}),
          ...(values.priority !== undefined ? { priority: values.priority } : {}),
          ...(values.status !== undefined ? { status: values.status } : {}),
          ...(values.learning_note_id !== undefined
            ? { learning_note_id: values.learning_note_id ? values.learning_note_id : null }
            : {}),
          ...completedUpdate,
        },
      });
    },
    onSuccess: invalidateRevisions,
  });

  const removeRevision = useMutation({
    mutationFn: (id: string) => {
      if (!user) throw new Error("You must be signed in.");
      return deleteRevisionTask({ id, userId: user.id });
    },
    onSuccess: invalidateRevisions,
  });

  return {
    addRevision,
    editRevision,
    removeRevision,
  };
}
