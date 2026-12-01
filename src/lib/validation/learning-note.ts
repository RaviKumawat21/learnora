import { z } from "zod";

export const learningNoteSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Enter a note title.")
    .max(160, "Title must be 160 characters or fewer."),
  session_id: z.string().trim().optional().default(""),
  content: z.string().trim().max(10000, "Concept explanation is too long."),
  key_takeaway: z.string().trim().max(2000, "Key takeaway must be 2000 characters or fewer."),
  example: z.string().trim().max(4000, "Example must be 4000 characters or fewer."),
});

export type LearningNoteFormInput = z.input<typeof learningNoteSchema>;
export type LearningNoteFormValues = z.output<typeof learningNoteSchema>;
