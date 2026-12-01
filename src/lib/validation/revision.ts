import { z } from "zod";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const revisionTaskSchema = z.object({
  topic: z
    .string()
    .trim()
    .min(1, "Enter a revision topic.")
    .max(200, "Topic must be 200 characters or fewer."),
  learning_note_id: z.string().trim().optional().default(""),
  due_date: z.string().regex(dateRegex, "Choose a valid due date."),
  priority: z.enum(["low", "medium", "high"]),
  status: z.enum(["pending", "in_progress", "completed"]),
});

export type RevisionTaskFormInput = z.input<typeof revisionTaskSchema>;
export type RevisionTaskFormValues = z.output<typeof revisionTaskSchema>;
