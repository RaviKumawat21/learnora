import { z } from "zod";
import { timeToMinutes } from "@/lib/date/local-date";

const hhmmRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

export const scheduleSlotSchema = z
  .object({
    start_time: z.string().regex(hhmmRegex, "Use valid HH:MM time."),
    end_time: z.string().regex(hhmmRegex, "Use valid HH:MM time."),
    activity: z
      .string()
      .trim()
      .min(1, "Enter an activity name.")
      .max(100, "Activity must be 100 characters or fewer."),
    activity_type: z.enum(["study", "wellness", "break", "other"]),
    is_active: z.boolean(),
  })
  .refine(
    (data) => {
      const start = timeToMinutes(data.start_time);
      const end = timeToMinutes(data.end_time);
      return !Number.isNaN(start) && !Number.isNaN(end) && end > start;
    },
    {
      message: "End time must be after start time.",
      path: ["end_time"],
    },
  );

export type ScheduleSlotFormValues = z.infer<typeof scheduleSlotSchema>;
