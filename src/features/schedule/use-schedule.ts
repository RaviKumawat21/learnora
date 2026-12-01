import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/use-auth";
import {
  createScheduleSlot,
  deleteScheduleSlot,
  fetchScheduleSlots,
  seedDefaultScheduleSlots,
  updateScheduleSlot,
  updateUserTimezone,
} from "@/features/schedule/schedule-api";
import type { ActivityType, ScheduleSlotRow } from "@/types/database";

export function scheduleQueryKey(userId: string | undefined) {
  return ["schedule_slots", userId] as const;
}

export function useScheduleSlots() {
  const { user } = useAuth();

  return useQuery({
    queryKey: scheduleQueryKey(user?.id),
    queryFn: () => fetchScheduleSlots(user!.id),
    enabled: Boolean(user?.id),
  });
}

export function useScheduleMutations() {
  const { user, refreshProfile } = useAuth();
  const queryClient = useQueryClient();

  function invalidateSchedule() {
    if (user?.id) {
      void queryClient.invalidateQueries({ queryKey: scheduleQueryKey(user.id) });
    }
  }

  const createSlot = useMutation({
    mutationFn: (input: {
      start_time: string;
      end_time: string;
      activity: string;
      activity_type: ActivityType;
      is_active: boolean;
      sort_order: number;
    }) => {
      if (!user) throw new Error("You must be signed in.");
      return createScheduleSlot({ userId: user.id, ...input });
    },
    onSuccess: invalidateSchedule,
  });

  const updateSlot = useMutation({
    mutationFn: (input: {
      id: string;
      updates: Partial<
        Pick<
          ScheduleSlotRow,
          "start_time" | "end_time" | "activity" | "activity_type" | "is_active" | "sort_order"
        >
      >;
    }) => {
      if (!user) throw new Error("You must be signed in.");
      return updateScheduleSlot({ userId: user.id, ...input });
    },
    onSuccess: invalidateSchedule,
  });

  const removeSlot = useMutation({
    mutationFn: (id: string) => {
      if (!user) throw new Error("You must be signed in.");
      return deleteScheduleSlot({ id, userId: user.id });
    },
    onSuccess: invalidateSchedule,
  });

  const reorderSlots = useMutation({
    mutationFn: async (pair: { first: ScheduleSlotRow; second: ScheduleSlotRow }) => {
      if (!user) throw new Error("You must be signed in.");
      await Promise.all([
        updateScheduleSlot({
          id: pair.first.id,
          userId: user.id,
          updates: { sort_order: pair.second.sort_order },
        }),
        updateScheduleSlot({
          id: pair.second.id,
          userId: user.id,
          updates: { sort_order: pair.first.sort_order },
        }),
      ]);
    },
    onSuccess: invalidateSchedule,
  });

  const restoreDefaults = useMutation({
    mutationFn: (replaceExisting: boolean) => {
      if (!user) throw new Error("You must be signed in.");
      return seedDefaultScheduleSlots({ userId: user.id, replaceExisting });
    },
    onSuccess: invalidateSchedule,
  });

  const saveTimezone = useMutation({
    mutationFn: async (timezone: string) => {
      if (!user) throw new Error("You must be signed in.");
      await updateUserTimezone({ userId: user.id, timezone });
      await refreshProfile();
    },
  });

  return {
    createSlot,
    updateSlot,
    removeSlot,
    reorderSlots,
    restoreDefaults,
    saveTimezone,
  };
}
