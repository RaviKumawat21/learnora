import { z } from "zod";

export const doubtSchema = z.object({
  question: z
    .string()
    .trim()
    .min(3, "Describe your doubt or question (at least 3 characters).")
    .max(2000, "Question must be 2000 characters or fewer."),
  session_id: z.string().trim().optional().default(""),
  learning_note_id: z.string().trim().optional().default(""),
  status: z.enum(["open", "in_progress", "resolved"]),
  explanation: z.string().trim().max(5000, "Explanation is too long."),
  solution: z.string().trim().max(5000, "Solution is too long."),
});

export type DoubtFormInput = z.input<typeof doubtSchema>;
export type DoubtFormValues = z.output<typeof doubtSchema>;
