import { describe, expect, it } from "vitest";
import { getAnalyticsDateRange } from "@/features/analytics/analytics-api";
import { computeAnalyticsSummary } from "@/features/analytics/analytics-calc";
import { classifyRevisionBucket } from "@/features/revisions/revisions-api";
import { revisionTaskSchema } from "@/lib/validation/revision";

describe("revision tasks and analytics calculations", () => {
  it("validates revision tasks and classifies due-date buckets accurately", () => {
    expect(
      revisionTaskSchema.safeParse({
        topic: "Revise Red-Black Trees",
        learning_note_id: "",
        due_date: "2026-12-03",
        priority: "high",
        status: "pending",
      }).success,
    ).toBe(true);

    expect(
      revisionTaskSchema.safeParse({
        topic: "",
        due_date: "not-a-date",
        priority: "medium",
        status: "pending",
      }).success,
    ).toBe(false);

    expect(
      classifyRevisionBucket({ due_date: "2026-12-01", status: "pending" }, "2026-12-02"),
    ).toBe("overdue");
    expect(
      classifyRevisionBucket({ due_date: "2026-12-02", status: "in_progress" }, "2026-12-02"),
    ).toBe("due_today");
    expect(
      classifyRevisionBucket({ due_date: "2026-12-05", status: "pending" }, "2026-12-02"),
    ).toBe("upcoming");
    expect(
      classifyRevisionBucket({ due_date: "2026-11-28", status: "completed" }, "2026-12-02"),
    ).toBe("completed");
  });

  it("computes date ranges and analytics distinguishing missing days from zero-minute sessions", () => {
    const range = getAnalyticsDateRange("2026-12-02", 7);
    expect(range).toEqual({ startDate: "2026-11-26", endDate: "2026-12-02" });

    const summary = computeAnalyticsSummary({
      sessions: [
        {
          session_date: "2026-11-30",
          subject: "Algorithms",
          planned_minutes: 120,
          actual_minutes: 90,
          focus_score: 4,
          status: "done",
        },
        {
          session_date: "2026-12-01",
          subject: "Algorithms",
          planned_minutes: 60,
          actual_minutes: 0,
          focus_score: null,
          status: "skipped",
        },
        {
          session_date: "2026-12-02",
          subject: "Databases",
          planned_minutes: 60,
          actual_minutes: 60,
          focus_score: 5,
          status: "done",
        },
      ],
      revisions: [
        { due_date: "2026-12-01", status: "pending" },
        { due_date: "2026-12-02", status: "completed" },
      ],
      startDate: range.startDate,
      endDate: range.endDate,
      todayDate: "2026-12-02",
    });

    expect(summary.totalPlannedMinutes).toBe(240);
    expect(summary.totalActualMinutes).toBe(150);
    expect(summary.completedSessions).toBe(2);
    expect(summary.totalSessions).toBe(3);
    expect(summary.completionRatePct).toBe(67);
    expect(summary.averageFocus).toBe(4.5);
    expect(summary.daysWithRecords).toBe(3);
    expect(summary.totalDaysInRange).toBe(7);

    // Nov 26 has no recorded sessions -> hasRecordedSession is false, avgFocus is null
    const nov26 = summary.dailySeries.find((d) => d.date === "2026-11-26");
    expect(nov26?.hasRecordedSession).toBe(false);
    expect(nov26?.avgFocus).toBeNull();

    // Dec 1 has a skipped 0m session -> hasRecordedSession is true, avgFocus is null (not 0)
    const dec01 = summary.dailySeries.find((d) => d.date === "2026-12-01");
    expect(dec01?.hasRecordedSession).toBe(true);
    expect(dec01?.actualMinutes).toBe(0);
    expect(dec01?.avgFocus).toBeNull();

    expect(summary.subjectBreakdown[0]).toEqual({
      subject: "Algorithms",
      actualMinutes: 90,
      actualHours: 1.5,
      sessionsCount: 2,
    });
    expect(summary.revisionStats).toEqual({
      total: 2,
      completed: 1,
      overdue: 1,
      pendingOrActive: 1,
      completionRatePct: 50,
    });
  });
});
