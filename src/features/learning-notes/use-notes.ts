import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/use-auth";
import {
  type LearningNotesFilters,
  createLearningNote,
  deleteLearningNote,
  fetchLearningNotesPage,
  fetchSessionOptionsForLinking,
  updateLearningNote,
} from "@/features/learning-notes/notes-api";
import type { LearningNoteFormValues } from "@/lib/validation/learning-note";

export function useLearningNotes(filters: LearningNotesFilters) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["learning_notes", user?.id, filters] as const,
    queryFn: () => fetchLearningNotesPage(user!.id, filters),
    enabled: Boolean(user?.id),
  });
}

export function useSessionLinkOptions() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["study_sessions", user?.id, "link_options"] as const,
    queryFn: () => fetchSessionOptionsForLinking(user!.id),
    enabled: Boolean(user?.id),
  });
}

export function useLearningNoteMutations() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  function invalidateNotes() {
    if (!user?.id) return;
    void queryClient.invalidateQueries({ queryKey: ["learning_notes", user.id] });
    void queryClient.invalidateQueries({ queryKey: ["dashboard", user.id] });
  }

  const createNote = useMutation({
    mutationFn: (values: LearningNoteFormValues) => {
      if (!user) throw new Error("You must be signed in.");
      return createLearningNote({
        userId: user.id,
        session_id: values.session_id ? values.session_id : null,
        title: values.title,
        content: values.content,
        key_takeaway: values.key_takeaway,
        example: values.example,
      });
    },
    onSuccess: invalidateNotes,
  });

  const updateNote = useMutation({
    mutationFn: ({ id, values }: { id: string; values: LearningNoteFormValues }) => {
      if (!user) throw new Error("You must be signed in.");
      return updateLearningNote({
        id,
        userId: user.id,
        updates: {
          session_id: values.session_id ? values.session_id : null,
          title: values.title,
          content: values.content,
          key_takeaway: values.key_takeaway,
          example: values.example,
        },
      });
    },
    onSuccess: invalidateNotes,
  });

  const removeNote = useMutation({
    mutationFn: (id: string) => {
      if (!user) throw new Error("You must be signed in.");
      return deleteLearningNote({ id, userId: user.id });
    },
    onSuccess: invalidateNotes,
  });

  return {
    createNote,
    updateNote,
    removeNote,
  };
}
