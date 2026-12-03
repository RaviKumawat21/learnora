import { describe, expect, it } from "vitest";
import { buildSevenDaySummary } from "@/features/dashboard/use-dashboard";
import {
  type DailyPlanItem,
  buildDailyPlan,
  sortDailyPlanForCurrentTime,
} from "@/features/study-sessions/sessions-api";
import { getLocalTimeMinutes } from "@/lib/date/local-date";
import { scheduleSlotSchema } from "@/lib/validation/schedule";
import { studySessionSchema } from "@/lib/validation/study-session";
import type { ScheduleSlotRow, StudySessionRow } from "@/types/database";

describe("schedule and study-session validation & logic", () => {
  it("validates schedule slots and rejects end_time <= start_time", () => {
    expect(
      scheduleSlotSchema.safeParse({
        start_time: "07:00",
        end_time: "08:00",
        activity: "Study / mental exercise",
        activity_type: "study",
        is_active: true,
      }).success,
    ).toBe(true);

    const invalid = scheduleSlotSchema.safeParse({
      start_time: "10:00",
      end_time: "09:00",
      activity: "Study",
      activity_type: "study",
      is_active: true,
    });
    expect(invalid.success).toBe(false);
  });

  it("validates study sessions and transforms empty focus_score to null", () => {
    const parsed = studySessionSchema.parse({
      start_time: "09:00",
      end_time: "11:30",
      subject: "Algorithms",
      topic: "Graphs",
      planned_minutes: "150",
      actual_minutes: "120",
      focus_score: "",
      status: "partial",
    });

    expect(parsed.planned_minutes).toBe(150);
    expect(parsed.actual_minutes).toBe(120);
    expect(parsed.focus_score).toBeNull();
  });

  it("merges schedule slots and sessions while excluding wellness and break blocks from study totals", () => {
    const slots: ScheduleSlotRow[] = [
      {
        id: "slot-1",
        user_id: "u1",
        start_time: "07:00:00",
        end_time: "08:00:00",
        activity: "Study / mental exercise",
        activity_type: "study",
        is_active: true,
        sort_order: 1,
        created_at: "",
        updated_at: "",
      },
      {
        id: "slot-2",
        user_id: "u1",
        start_time: "08:00:00",
        end_time: "09:00:00",
        activity: "Running + Pranayama",
        activity_type: "wellness",
        is_active: true,
        sort_order: 2,
        created_at: "",
        updated_at: "",
      },
      {
        id: "slot-3",
        user_id: "u1",
        start_time: "11:30:00",
        end_time: "12:30:00",
        activity: "Lunch + break",
        activity_type: "break",
        is_active: true,
        sort_order: 3,
        created_at: "",
        updated_at: "",
      },
    ];

    const sessions: StudySessionRow[] = [
      {
        id: "sess-1",
        user_id: "u1",
        session_date: "2026-12-02",
        start_time: "07:00:00",
        end_time: "08:00:00",
        subject: "Maths",
        topic: "Calculus",
        learning_target: "Integration by parts",
        learning_resources: "MIT 18.01 notes",
        planned_minutes: 60,
        actual_minutes: 55,
        focus_score: 4,
        status: "done",
        started_at: null,
        ended_at: null,
        created_at: "",
        updated_at: "",
      },
      {
        id: "sess-custom",
        user_id: "u1",
        session_date: "2026-12-02",
        start_time: "21:00:00",
        end_time: "22:00:00",
        subject: "Revision",
        topic: "Extra",
        learning_target: "",
        learning_resources: "",
        planned_minutes: 60,
        actual_minutes: 30,
        focus_score: 5,
        status: "partial",
        started_at: null,
        ended_at: null,
        created_at: "",
        updated_at: "",
      },
    ];

    const { items, totals } = buildDailyPlan(slots, sessions);

    expect(items).toHaveLength(4);
    expect(totals.plannedStudyMinutes).toBe(120);
    expect(totals.completedStudyMinutes).toBe(85);
    expect(totals.totalStudyBlocks).toBe(2);
    expect(totals.completedStudyBlocks).toBe(1);
    expect(totals.wellnessAndBreakBlocks).toBe(2);
  });

  it("builds a dense 7-day summary ending on the selected date", () => {
    const summary = buildSevenDaySummary(
      [
        {
          session_date: "2026-12-02",
          planned_minutes: 120,
          actual_minutes: 90,
          status: "done",
        },
        {
          session_date: "2026-12-02",
          planned_minutes: 60,
          actual_minutes: 30,
          status: "partial",
        },
      ],
      "2026-12-02",
    );

    expect(summary).toHaveLength(7);
    expect(summary[0]?.date).toBe("2026-11-26");
    expect(summary[6]).toEqual({
      date: "2026-12-02",
      plannedMinutes: 180,
      actualMinutes: 120,
    });
  });

  it("sorts today's events by current time putting active and current-window blocks on top", () => {
    const makeItem = (
      key: string,
      startTime: string,
      endTime: string,
      status: DailyPlanItem["status"],
      countsTowardStudy = true,
    ): DailyPlanItem => ({
      key,
      slot: null,
      session: null,
      startTime,
      endTime,
      title: key,
      activityType: countsTowardStudy ? "study" : "break",
      plannedMinutes: 60,
      actualMinutes: status === "done" ? 60 : 0,
      status,
      countsTowardStudy,
    });

    const items: DailyPlanItem[] = [
      makeItem("morning-done", "07:00", "08:00", "done"),
      makeItem("morning-break", "08:00", "09:00", "not_started", false),
      makeItem("missed-study", "10:00", "11:00", "not_started"),
      makeItem("current-window", "14:00", "15:00", "not_started"),
      makeItem("evening-running", "20:00", "21:00", "in_progress"),
      makeItem("evening-next", "21:00", "22:00", "not_started"),
    ];

    // Simulated local time: 2:30 PM (870 minutes)
    const sorted = sortDailyPlanForCurrentTime(items, 14 * 60 + 30);
    expect(sorted.map((item) => item.key)).toEqual([
      "evening-running",
      "current-window",
      "evening-next",
      "missed-study",
      "morning-done",
      "morning-break",
    ]);

    // Resolves local time-of-day minutes cleanly in Asia/Kolkata (+05:30)
    // 09:00 UTC == 14:30 IST (870 minutes)
    expect(getLocalTimeMinutes("Asia/Kolkata", new Date("2026-12-03T09:00:00.000Z"))).toBe(870);
  });
});
