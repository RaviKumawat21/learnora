import { z } from "zod";
import { timeToMinutes } from "@/lib/date/local-date";

const hhmmRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

export const studySessionSchema = z
  .object({
    start_time: z.string().regex(hhmmRegex, "Use valid HH:MM time."),
    end_time: z.string().regex(hhmmRegex, "Use valid HH:MM time."),
    subject: z.string().trim().max(100, "Subject must be 100 characters or fewer."),
    topic: z.string().trim().max(160, "Topic must be 160 characters or fewer."),
    learning_target: z
      .string()
      .trim()
      .max(300, "Target to learn must be 300 characters or fewer.")
      .optional()
      .default(""),
    learning_resources: z
      .string()
      .trim()
      .max(500, "Learning resources must be 500 characters or fewer.")
      .optional()
      .default(""),
    planned_minutes: z.coerce
      .number()
      .int("Planned minutes must be a whole number.")
      .min(0, "Planned minutes cannot be negative.")
      .max(1440, "Planned minutes cannot exceed 24 hours."),
    actual_minutes: z.coerce
      .number()
      .int("Actual minutes must be a whole number.")
      .min(0, "Actual minutes cannot be negative.")
      .max(1440, "Actual minutes cannot exceed 24 hours."),
    focus_score: z
      .union([z.literal(""), z.coerce.number().int().min(1).max(5)])
      .transform((val) => (val === "" ? null : val)),
    status: z.enum(["not_started", "in_progress", "done", "partial", "skipped"]),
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

export type StudySessionFormInput = z.input<typeof studySessionSchema>;
export type StudySessionFormValues = z.output<typeof studySessionSchema>;
