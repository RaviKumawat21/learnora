import { describe, expect, it } from "vitest";
import { sanitizePostgrestSearch } from "@/lib/supabase/search";
import { doubtSchema } from "@/lib/validation/doubt";
import { learningNoteSchema } from "@/lib/validation/learning-note";

describe("learning notes and doubts validation", () => {
  it("validates learning note fields and trims whitespace", () => {
    const valid = learningNoteSchema.parse({
      title: "  B-Tree Indexing  ",
      session_id: "",
      content: "Balanced search trees keep lookups logarithmic.",
      key_takeaway: "Put equality columns before range columns.",
      example: "CREATE INDEX idx ON sessions(user_id, session_date);",
    });

    expect(valid.title).toBe("B-Tree Indexing");
    expect(
      learningNoteSchema.safeParse({ title: "   ", content: "", key_takeaway: "", example: "" })
        .success,
    ).toBe(false);
  });

  it("validates doubt fields and status enum", () => {
    expect(
      doubtSchema.safeParse({
        question: "Why does RLS require WITH CHECK on inserts?",
        session_id: "",
        learning_note_id: "",
        status: "open",
        explanation: "",
        solution: "",
      }).success,
    ).toBe(true);

    expect(
      doubtSchema.safeParse({
        question: "?",
        status: "open",
        explanation: "",
        solution: "",
      }).success,
    ).toBe(false);
  });

  it("sanitizes PostgREST filter control characters from search strings", () => {
    expect(sanitizePostgrestSearch("index,title.eq.(1)%*")).toBe("index title.eq. 1");
  });
});
