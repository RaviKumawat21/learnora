import { describe, expect, it } from "vitest";
import {
  calculateStudyStreak,
  computeCountdownSnapshot,
  computeDurationMinutes,
  formatCountdownClock,
  formatMinutesLabel,
  formatTime12h,
  getLocalDateString,
  getTimeOfDayGreeting,
  normalizeTimeHHMM,
  shiftDateString,
} from "@/lib/date/local-date";

describe("date and duration helpers", () => {
  it("formats local calendar dates in the requested IANA timezone", () => {
    // 2026-12-01T20:00:00Z is already 2026-12-02 01:30 in Asia/Kolkata (+05:30)
    const utcInstant = new Date("2026-12-01T20:00:00.000Z");
    expect(getLocalDateString("UTC", utcInstant)).toBe("2026-12-01");
    expect(getLocalDateString("Asia/Kolkata", utcInstant)).toBe("2026-12-02");
  });

  it("shifts calendar date strings accurately", () => {
    expect(shiftDateString("2026-12-02", -2)).toBe("2026-11-30");
    expect(shiftDateString("2026-12-02", 1)).toBe("2026-12-03");
  });

  it("normalizes and formats wall-clock times", () => {
    expect(normalizeTimeHHMM("07:00:00")).toBe("07:00");
    expect(formatTime12h("07:00:00")).toBe("7:00 AM");
    expect(formatTime12h("12:30")).toBe("12:30 PM");
    expect(formatTime12h("20:00")).toBe("8:00 PM");
  });

  it("computes duration minutes and formats labels", () => {
    expect(computeDurationMinutes("09:00", "11:30")).toBe(150);
    expect(computeDurationMinutes("14:00", "12:00")).toBe(0);
    expect(formatMinutesLabel(0)).toBe("0m");
    expect(formatMinutesLabel(45)).toBe("45m");
    expect(formatMinutesLabel(120)).toBe("2h");
    expect(formatMinutesLabel(150)).toBe("2h 30m");
  });

  it("calculates consecutive study streak respecting yesterday fallback and skipped days", () => {
    const streakWhenTodayDone = calculateStudyStreak(
      [
        { session_date: "2026-12-02", status: "done", actual_minutes: 60 },
        { session_date: "2026-12-01", status: "partial", actual_minutes: 25 },
        { session_date: "2026-11-30", status: "done", actual_minutes: 90 },
        { session_date: "2026-11-28", status: "done", actual_minutes: 60 },
      ],
      "2026-12-02",
    );
    expect(streakWhenTodayDone).toBe(3);

    const streakBeforeTodayStarts = calculateStudyStreak(
      [
        { session_date: "2026-12-01", status: "done", actual_minutes: 60 },
        { session_date: "2026-11-30", status: "done", actual_minutes: 60 },
        { session_date: "2026-11-29", status: "skipped", actual_minutes: 0 },
      ],
      "2026-12-02",
    );
    expect(streakBeforeTodayStarts).toBe(2);
  });

  it("computes time-of-day greeting in the user's IANA timezone", () => {
    // 03:00 UTC is 08:30 IST (morning) and 22:00 prev day EST (evening)
    const sample = new Date("2026-12-02T03:00:00.000Z");
    expect(getTimeOfDayGreeting("Asia/Kolkata", sample)).toBe("Good morning");
    expect(getTimeOfDayGreeting("America/New_York", sample)).toBe("Good evening");
  });

  it("formats countdown clocks and computes live remaining and overtime snapshots", () => {
    expect(formatCountdownClock(0)).toBe("00:00");
    expect(formatCountdownClock(125)).toBe("02:05");
    expect(formatCountdownClock(3600)).toBe("01:00:00");
    expect(formatCountdownClock(5025)).toBe("01:23:45");

    const notStarted = computeCountdownSnapshot({
      plannedMinutes: 60,
      actualMinutes: 0,
      startedAt: null,
      status: "not_started",
      nowMs: 1_700_000_000_000,
    });
    expect(notStarted.formattedRemaining).toBe("01:00:00");
    expect(notStarted.progressPct).toBe(0);
    expect(notStarted.isOvertime).toBe(false);

    const startedMs = 1_700_000_000_000;
    const running = computeCountdownSnapshot({
      plannedMinutes: 60,
      actualMinutes: 0,
      startedAt: new Date(startedMs).toISOString(),
      status: "in_progress",
      nowMs: startedMs + 15 * 60 * 1000 + 30 * 1000,
    });
    expect(running.formattedRemaining).toBe("44:30");
    expect(running.formattedElapsed).toBe("15:30");
    expect(running.progressPct).toBe(26);
    expect(running.isOvertime).toBe(false);

    const overtime = computeCountdownSnapshot({
      plannedMinutes: 30,
      actualMinutes: 0,
      startedAt: new Date(startedMs).toISOString(),
      status: "in_progress",
      nowMs: startedMs + 32 * 60 * 1000 + 10 * 1000,
    });
    expect(overtime.formattedRemaining).toBe("00:00");
    expect(overtime.isOvertime).toBe(true);
    expect(overtime.formattedOvertime).toBe("02:10");

    // Pausing before 1 minute elapses preserves exact seconds via started_at / ended_at
    const pausedEarly = computeCountdownSnapshot({
      plannedMinutes: 60,
      actualMinutes: 0,
      startedAt: new Date(startedMs).toISOString(),
      endedAt: new Date(startedMs + 18_000).toISOString(),
      status: "partial",
      nowMs: startedMs + 300_000,
    });
    expect(pausedEarly.formattedElapsed).toBe("00:18");
    expect(pausedEarly.formattedRemaining).toBe("59:42");
  });
});
