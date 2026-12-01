import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/use-auth";
import {
  type DoubtsFilters,
  createDoubt,
  deleteDoubt,
  fetchDoubtsPage,
  fetchNoteOptionsForLinking,
  updateDoubt,
} from "@/features/doubts/doubts-api";
import type { DoubtFormValues } from "@/lib/validation/doubt";

export function useDoubts(filters: DoubtsFilters) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["doubts", user?.id, filters] as const,
    queryFn: () => fetchDoubtsPage(user!.id, filters),
    enabled: Boolean(user?.id),
  });
}

export function useNoteLinkOptions() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["learning_notes", user?.id, "link_options"] as const,
    queryFn: () => fetchNoteOptionsForLinking(user!.id),
    enabled: Boolean(user?.id),
  });
}

export function useDoubtMutations() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  function invalidateDoubts() {
    if (!user?.id) return;
    void queryClient.invalidateQueries({ queryKey: ["doubts", user.id] });
    void queryClient.invalidateQueries({ queryKey: ["learning_notes", user.id] });
  }

  const addDoubt = useMutation({
    mutationFn: (values: DoubtFormValues) => {
      if (!user) throw new Error("You must be signed in.");
      return createDoubt({
        userId: user.id,
        session_id: values.session_id ? values.session_id : null,
        learning_note_id: values.learning_note_id ? values.learning_note_id : null,
        question: values.question,
        explanation: values.explanation,
        solution: values.solution,
        status: values.status,
      });
    },
    onSuccess: invalidateDoubts,
  });

  const editDoubt = useMutation({
    mutationFn: ({ id, values }: { id: string; values: Partial<DoubtFormValues> }) => {
      if (!user) throw new Error("You must be signed in.");
      return updateDoubt({
        id,
        userId: user.id,
        updates: {
          ...(values.question !== undefined ? { question: values.question } : {}),
          ...(values.explanation !== undefined ? { explanation: values.explanation } : {}),
          ...(values.solution !== undefined ? { solution: values.solution } : {}),
          ...(values.status !== undefined ? { status: values.status } : {}),
          ...(values.session_id !== undefined
            ? { session_id: values.session_id ? values.session_id : null }
            : {}),
          ...(values.learning_note_id !== undefined
            ? { learning_note_id: values.learning_note_id ? values.learning_note_id : null }
            : {}),
        },
      });
    },
    onSuccess: invalidateDoubts,
  });

  const removeDoubt = useMutation({
    mutationFn: (id: string) => {
      if (!user) throw new Error("You must be signed in.");
      return deleteDoubt({ id, userId: user.id });
    },
    onSuccess: invalidateDoubts,
  });

  return {
    addDoubt,
    editDoubt,
    removeDoubt,
  };
}
