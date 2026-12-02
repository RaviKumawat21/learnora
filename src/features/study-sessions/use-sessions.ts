import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/use-auth";
import {
  type DailyPlanItem,
  createStudySession,
  deleteStudySession,
  fetchStudySessionsByDate,
  updateStudySession,
} from "@/features/study-sessions/sessions-api";
import { computeElapsedMinutesSince, computeExactElapsedMs } from "@/lib/date/local-date";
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
      learning_target?: string;
      learning_resources?: string;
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
      if (nextStatus === "done" || nextStatus === "partial") {
        const elapsed =
          item.session?.status === "in_progress" && item.session.started_at
            ? computeElapsedMinutesSince(item.session.started_at, nowMs)
            : 0;
        if (elapsed > 0) {
          nextActualMinutes = Math.max(nextActualMinutes, elapsed);
        } else if (nextActualMinutes === 0 && nextStatus === "done") {
          nextActualMinutes = item.plannedMinutes;
        }
      }

      if (item.session) {
        const priorElapsedMs = computeExactElapsedMs({
          actualMinutes: item.actualMinutes,
          startedAt: item.session.started_at,
          endedAt: item.session.ended_at,
          status: item.session.status,
          nowMs,
        });

        const nextStartedAt =
          nextStatus === "in_progress"
            ? item.session.status === "in_progress" && item.session.started_at
              ? item.session.started_at
              : new Date(nowMs - priorElapsedMs).toISOString()
            : item.session.started_at;

        return updateStudySession({
          id: item.session.id,
          userId: user.id,
          updates: {
            status: nextStatus,
            actual_minutes: nextActualMinutes,
            started_at: nextStartedAt,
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

  const saveGoalAndResources = useMutation({
    mutationFn: ({
      item,
      learning_target,
      learning_resources,
    }: {
      item: DailyPlanItem;
      learning_target: string;
      learning_resources: string;
    }) => {
      if (!user) throw new Error("You must be signed in.");
      if (item.session) {
        return updateStudySession({
          id: item.session.id,
          userId: user.id,
          updates: {
            learning_target: learning_target.trim(),
            learning_resources: learning_resources.trim(),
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
        learning_target: learning_target.trim(),
        learning_resources: learning_resources.trim(),
        planned_minutes: item.plannedMinutes,
        actual_minutes: 0,
        focus_score: null,
        status: item.status,
      });
    },
    onSuccess: invalidateSessionQueries,
  });

  return {
    createSession,
    updateSession,
    removeSession,
    transitionStatus,
    saveGoalAndResources,
  };
}
