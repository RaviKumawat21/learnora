import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/use-auth";
import {
  type DailyPlanItem,
  createStudySession,
  deleteStudySession,
  fetchStudySessionsByDate,
  updateStudySession,
} from "@/features/study-sessions/sessions-api";
import { computeElapsedMinutesSince } from "@/lib/date/local-date";
import type { SessionStatus, StudySessionRow } from "@/types/database";

export function sessionsByDateQueryKey(userId: string | undefined, sessionDate: string) {
  return ["study_sessions", userId, sessionDate] as const;
}

export function useStudySessionsByDate(sessionDate: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: sessionsByDateQueryKey(user?.id, sessionDate),
    queryFn: () => fetchStudySessionsByDate(user!.id, sessionDate),
    enabled: Boolean(user?.id && sessionDate),
  });
}

export function useStudySessionMutations(sessionDate: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  function invalidateSessionQueries() {
    if (!user?.id) return;
    void queryClient.invalidateQueries({ queryKey: sessionsByDateQueryKey(user.id, sessionDate) });
    void queryClient.invalidateQueries({ queryKey: ["dashboard", user.id] });
  }

  const createSession = useMutation({
    mutationFn: (input: {
      start_time: string;
      end_time: string;
      subject: string;
      topic: string;
      planned_minutes: number;
      actual_minutes: number;
      focus_score: number | null;
      status: SessionStatus;
      started_at?: string | null;
      ended_at?: string | null;
    }) => {
      if (!user) throw new Error("You must be signed in.");
      return createStudySession({
        userId: user.id,
        session_date: sessionDate,
        ...input,
      });
    },
    onSuccess: invalidateSessionQueries,
  });

  const updateSession = useMutation({
    mutationFn: (input: {
      id: string;
      updates: Partial<
        Pick<
          StudySessionRow,
          | "start_time"
          | "end_time"
          | "subject"
          | "topic"
          | "planned_minutes"
          | "actual_minutes"
          | "focus_score"
          | "status"
          | "started_at"
          | "ended_at"
        >
      >;
    }) => {
      if (!user) throw new Error("You must be signed in.");
      return updateStudySession({ userId: user.id, ...input });
    },
    onSuccess: invalidateSessionQueries,
  });

  const removeSession = useMutation({
    mutationFn: (id: string) => {
      if (!user) throw new Error("You must be signed in.");
      return deleteStudySession({ id, userId: user.id });
    },
    onSuccess: invalidateSessionQueries,
  });

  const transitionStatus = useMutation({
    mutationFn: ({ item, nextStatus }: { item: DailyPlanItem; nextStatus: SessionStatus }) => {
      if (!user) throw new Error("You must be signed in.");
      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();

      let nextActualMinutes = item.actualMinutes;
      if (nextActualMinutes === 0 && (nextStatus === "done" || nextStatus === "partial")) {
        const elapsed = item.session?.started_at
          ? computeElapsedMinutesSince(item.session.started_at, nowMs)
          : 0;
        if (elapsed > 0) {
          nextActualMinutes = elapsed;
        } else if (nextStatus === "done") {
          nextActualMinutes = item.plannedMinutes;
        }
      }

      if (item.session) {
        return updateStudySession({
          id: item.session.id,
          userId: user.id,
          updates: {
            status: nextStatus,
            actual_minutes: nextActualMinutes,
            started_at:
              nextStatus === "in_progress"
                ? (item.session.started_at ?? nowIso)
                : item.session.started_at,
            ended_at: nextStatus === "done" || nextStatus === "partial" ? nowIso : null,
          },
        });
      }

      return createStudySession({
        userId: user.id,
        session_date: sessionDate,
        start_time: item.startTime,
        end_time: item.endTime,
        subject: item.slot?.activity ?? item.title,
        topic: "",
        planned_minutes: item.plannedMinutes,
        actual_minutes: nextActualMinutes,
        focus_score: null,
        status: nextStatus,
        started_at: nextStatus === "in_progress" ? nowIso : null,
        ended_at: nextStatus === "done" || nextStatus === "partial" ? nowIso : null,
      });
    },
    onSuccess: invalidateSessionQueries,
  });

  return {
    createSession,
    updateSession,
    removeSession,
    transitionStatus,
  };
}
