import { getSupabaseClient } from "@/lib/supabase/client";
import type { ActivityType, ScheduleSlotRow } from "@/types/database";

export const DEFAULT_SCHEDULE_TEMPLATE: ReadonlyArray<{
  start_time: string;
  end_time: string;
  activity: string;
  activity_type: ActivityType;
  is_active: boolean;
  sort_order: number;
}> = [
  {
    start_time: "07:00",
    end_time: "08:00",
    activity: "Study / mental exercise",
    activity_type: "study",
    is_active: true,
    sort_order: 1,
  },
  {
    start_time: "08:00",
    end_time: "09:00",
    activity: "Running + Pranayama",
    activity_type: "wellness",
    is_active: true,
    sort_order: 2,
  },
  {
    start_time: "09:00",
    end_time: "11:30",
    activity: "Study",
    activity_type: "study",
    is_active: true,
    sort_order: 3,
  },
  {
    start_time: "11:30",
    end_time: "12:30",
    activity: "Lunch + break",
    activity_type: "break",
    is_active: true,
    sort_order: 4,
  },
  {
    start_time: "12:30",
    end_time: "14:30",
    activity: "Study",
    activity_type: "study",
    is_active: true,
    sort_order: 5,
  },
  {
    start_time: "14:30",
    end_time: "15:00",
    activity: "Break",
    activity_type: "break",
    is_active: true,
    sort_order: 6,
  },
  {
    start_time: "15:00",
    end_time: "17:00",
    activity: "Study",
    activity_type: "study",
    is_active: true,
    sort_order: 7,
  },
  {
    start_time: "17:00",
    end_time: "17:15",
    activity: "Break",
    activity_type: "break",
    is_active: true,
    sort_order: 8,
  },
  {
    start_time: "17:15",
    end_time: "19:00",
    activity: "Study",
    activity_type: "study",
    is_active: true,
    sort_order: 9,
  },
  {
    start_time: "19:00",
    end_time: "20:00",
    activity: "Break",
    activity_type: "break",
    is_active: true,
    sort_order: 10,
  },
  {
    start_time: "20:00",
    end_time: "23:00",
    activity: "Study",
    activity_type: "study",
    is_active: true,
    sort_order: 11,
  },
];

const SCHEDULE_COLUMNS =
  "id, user_id, start_time, end_time, activity, activity_type, is_active, sort_order, created_at, updated_at";

export async function fetchScheduleSlots(userId: string): Promise<ScheduleSlotRow[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("schedule_slots")
    .select(SCHEDULE_COLUMNS)
    .eq("user_id", userId)
    .order("sort_order", { ascending: true })
    .order("start_time", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }
  return data ?? [];
}

export async function createScheduleSlot(params: {
  userId: string;
  start_time: string;
  end_time: string;
  activity: string;
  activity_type: ActivityType;
  is_active: boolean;
  sort_order: number;
}): Promise<ScheduleSlotRow> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("schedule_slots")
    .insert({
      user_id: params.userId,
      start_time: params.start_time,
      end_time: params.end_time,
      activity: params.activity,
      activity_type: params.activity_type,
      is_active: params.is_active,
      sort_order: params.sort_order,
    })
    .select(SCHEDULE_COLUMNS)
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function updateScheduleSlot(params: {
  id: string;
  userId: string;
  updates: Partial<
    Pick<
      ScheduleSlotRow,
      "start_time" | "end_time" | "activity" | "activity_type" | "is_active" | "sort_order"
    >
  >;
}): Promise<ScheduleSlotRow> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("schedule_slots")
    .update(params.updates)
    .eq("id", params.id)
    .eq("user_id", params.userId)
    .select(SCHEDULE_COLUMNS)
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function deleteScheduleSlot(params: { id: string; userId: string }): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from("schedule_slots")
    .delete()
    .eq("id", params.id)
    .eq("user_id", params.userId);

  if (error) {
    throw new Error(error.message);
  }
}

export async function seedDefaultScheduleSlots(params: {
  userId: string;
  replaceExisting?: boolean;
}): Promise<ScheduleSlotRow[]> {
  const supabase = getSupabaseClient();

  if (params.replaceExisting) {
    const { error: deleteError } = await supabase
      .from("schedule_slots")
      .delete()
      .eq("user_id", params.userId);
    if (deleteError) {
      throw new Error(deleteError.message);
    }
  }

  const rowsToInsert = DEFAULT_SCHEDULE_TEMPLATE.map((slot) => ({
    ...slot,
    user_id: params.userId,
  }));

  const { data, error } = await supabase
    .from("schedule_slots")
    .insert(rowsToInsert)
    .select(SCHEDULE_COLUMNS);

  if (error) {
    throw new Error(error.message);
  }
  return data ?? [];
}

export async function updateUserTimezone(params: {
  userId: string;
  timezone: string;
}): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from("profiles")
    .update({ timezone: params.timezone })
    .eq("id", params.userId);

  if (error) {
    throw new Error(error.message);
  }
}
