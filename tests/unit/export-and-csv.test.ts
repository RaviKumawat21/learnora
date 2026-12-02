import { describe, expect, it } from "vitest";
import { escapeCsvCell, formatStudySessionsCsv } from "@/features/settings/export-api";
import type { StudySessionRow } from "@/types/database";

describe("data export CSV formatting and safety", () => {
  it("escapes quotes, commas, newlines, and neutralizes spreadsheet formula injection", () => {
    expect(escapeCsvCell(null)).toBe("");
    expect(escapeCsvCell(undefined)).toBe("");
    expect(escapeCsvCell(42)).toBe("42");
    expect(escapeCsvCell('B-Tree "Split", Pt 1')).toBe('"B-Tree ""Split"", Pt 1"');
    expect(escapeCsvCell("line1\nline2")).toBe('"line1\nline2"');
    expect(escapeCsvCell("=CMD()")).toBe("'=CMD()");
    expect(escapeCsvCell("+1+1")).toBe("'+1+1");
    expect(escapeCsvCell("-10")).toBe("'-10");
    expect(escapeCsvCell("@SUM(A1)")).toBe("'@SUM(A1)");
  });

  it("serializes study sessions with headers and RFC 4180 CRLF line endings", () => {
    const sample: StudySessionRow = {
      id: "sess-1",
      user_id: "user-1",
      session_date: "2026-12-02",
      start_time: "07:00",
      end_time: "08:00",
      subject: "Systems, OS",
      topic: "Virtual Memory",
      learning_target: "Master TLB & page tables",
      learning_resources: "OSTEP Ch. 19",
      planned_minutes: 60,
      actual_minutes: 55,
      focus_score: 5,
      status: "done",
      started_at: "2026-12-02T01:30:00Z",
      ended_at: "2026-12-02T02:25:00Z",
      created_at: "2026-12-02T01:30:00Z",
      updated_at: "2026-12-02T02:25:00Z",
    };

    const csv = formatStudySessionsCsv([sample]);
    const rows = csv.split("\r\n");
    expect(rows).toHaveLength(2);
    expect(rows[0]).toContain("session_date,start_time,end_time,subject");
    expect(rows[1]).toContain('"Systems, OS",Virtual Memory,Master TLB & page tables');
  });
});
