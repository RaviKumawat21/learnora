import { addDays, format, parseISO } from "date-fns";
import type { SessionStatus } from "@/types/database";

export const DEFAULT_TIMEZONE = "Asia/Kolkata";

export const COMMON_TIMEZONES: readonly string[] = [
  "Asia/Kolkata",
  "UTC",
  "Asia/Dubai",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Europe/London",
  "Europe/Berlin",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "Australia/Sydney",
];

/**
 * Returns YYYY-MM-DD in the user's configured IANA timezone.
 */
export function getLocalDateString(
  timezone: string = DEFAULT_TIMEZONE,
  referenceDate: Date = new Date(),
): string {
  try {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    const parts = formatter.formatToParts(referenceDate);
    const year = parts.find((p) => p.type === "year")?.value;
    const month = parts.find((p) => p.type === "month")?.value;
    const day = parts.find((p) => p.type === "day")?.value;
    if (year && month && day) {
      return `${year}-${month}-${day}`;
    }
  } catch {
    // Fall back to system local date if timezone string is invalid.
  }
  return format(referenceDate, "yyyy-MM-dd");
}

/**
 * Shifts a YYYY-MM-DD calendar date string by `deltaDays` days.
 */
export function shiftDateString(dateStr: string, deltaDays: number): string {
  const parsed = parseISO(dateStr);
  return format(addDays(parsed, deltaDays), "yyyy-MM-dd");
}

/**
 * Formats a YYYY-MM-DD calendar date into a readable label such as "Wed, Dec 2, 2026".
 */
export function formatDisplayDate(dateStr: string): string {
  return format(parseISO(dateStr), "EEE, MMM d, yyyy");
}

/**
 * Normalizes PostgreSQL `time` values ("07:00:00" or "07:00") to "HH:MM".
 */
export function normalizeTimeHHMM(timeStr: string): string {
  const parts = timeStr.trim().split(":");
  if (parts.length < 2) {
    return "00:00";
  }
  const hours = parts[0].padStart(2, "0");
  const minutes = parts[1].padStart(2, "0");
  return `${hours}:${minutes}`;
}

/**
 * Converts "HH:MM" or "HH:MM:SS" wall-clock time to 12-hour format (e.g., "7:00 AM").
 */
export function formatTime12h(timeStr: string): string {
  const [hourRaw, minuteRaw] = normalizeTimeHHMM(timeStr).split(":");
  const hour = Number(hourRaw);
  const minute = Number(minuteRaw);
  if (Number.isNaN(hour) || Number.isNaN(minute)) {
    return timeStr;
  }
  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:${String(minute).padStart(2, "0")} ${period}`;
}

/**
 * Parses "HH:MM" into minutes since midnight. Returns NaN when malformed.
 */
export function timeToMinutes(timeStr: string): number {
  const [hStr, mStr] = normalizeTimeHHMM(timeStr).split(":");
  const hours = Number(hStr);
  const minutes = Number(mStr);
  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return Number.NaN;
  }
  return hours * 60 + minutes;
}

/**
 * Computes planned duration in minutes between two wall-clock times. Returns 0 if end <= start.
 */
export function computeDurationMinutes(startTime: string, endTime: string): number {
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
    return 0;
  }
  return end - start;
}

/**
 * Formats a minute count cleanly, e.g. "0m", "45m", "2h", or "2h 30m".
 */
export function formatMinutesLabel(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safe / 60);
  const minutes = safe % 60;
  if (hours === 0) {
    return `${minutes}m`;
  }
  if (minutes === 0) {
    return `${hours}h`;
  }
  return `${hours}h ${minutes}m`;
}

export interface StreakSessionSample {
  session_date: string;
  status: SessionStatus;
  actual_minutes: number;
}

/**
 * Calculates consecutive study days ending on `todayStr` (or yesterday if today has no logged work yet).
 * A day qualifies if at least one session is `done` or (`partial` with `actual_minutes > 0`).
 */
export function calculateStudyStreak(
  sessions: readonly StreakSessionSample[],
  todayStr: string,
): number {
  const qualifyingDates = new Set<string>();
  for (const session of sessions) {
    if (session.status === "done" || (session.status === "partial" && session.actual_minutes > 0)) {
      qualifyingDates.add(session.session_date);
    }
  }

  let cursor = qualifyingDates.has(todayStr) ? todayStr : shiftDateString(todayStr, -1);
  let streak = 0;

  while (qualifyingDates.has(cursor)) {
    streak += 1;
    cursor = shiftDateString(cursor, -1);
  }

  return streak;
}

/**
 * Computes elapsed whole minutes from an ISO timestamp up to `nowMs`.
 */
export function computeElapsedMinutesSince(startedAt: string, nowMs: number = Date.now()): number {
  const startMs = new Date(startedAt).getTime();
  if (Number.isNaN(startMs) || nowMs <= startMs) {
    return 0;
  }
  return Math.round((nowMs - startMs) / 60000);
}

function getLocalClockParts(
  timezone: string = DEFAULT_TIMEZONE,
  referenceDate: Date = new Date(),
): { hour: number; minute: number } {
  let hour = referenceDate.getHours();
  let minute = referenceDate.getMinutes();
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      hour: "numeric",
      minute: "numeric",
      hour12: false,
    }).formatToParts(referenceDate);
    const hourVal = Number(parts.find((p) => p.type === "hour")?.value);
    const minuteVal = Number(parts.find((p) => p.type === "minute")?.value);
    if (!Number.isNaN(hourVal)) {
      hour = hourVal % 24;
    }
    if (!Number.isNaN(minuteVal) && minuteVal >= 0 && minuteVal <= 59) {
      minute = minuteVal;
    }
  } catch {
    // Fall back to system clock when timezone is invalid.
  }
  return { hour, minute };
}

/**
 * Returns minutes since midnight (0–1439) resolved in the user's configured IANA timezone.
 */
export function getLocalTimeMinutes(
  timezone: string = DEFAULT_TIMEZONE,
  referenceDate: Date = new Date(),
): number {
  const { hour, minute } = getLocalClockParts(timezone, referenceDate);
  return hour * 60 + minute;
}

/**
 * Returns a localized time-of-day greeting ("Good morning", "Good afternoon", or "Good evening")
 * resolved in the user's configured IANA timezone.
 */
export function getTimeOfDayGreeting(
  timezone: string = DEFAULT_TIMEZONE,
  referenceDate: Date = new Date(),
): string {
  const { hour } = getLocalClockParts(timezone, referenceDate);

  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/**
 * Formats a non-negative second count as "HH:MM:SS" (>= 1h) or "MM:SS" (< 1h).
 */
export function formatCountdownClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

export interface CountdownSnapshot {
  totalPlannedSeconds: number;
  elapsedSeconds: number;
  remainingSeconds: number;
  overtimeSeconds: number;
  isOvertime: boolean;
  progressPct: number;
  formattedRemaining: string;
  formattedElapsed: string;
  formattedOvertime: string;
}

/**
 * Computes exact elapsed milliseconds for a study block using live/paused timestamps when present,
 * falling back to manually logged `actualMinutes` when timestamps are absent.
 */
export function computeExactElapsedMs(params: {
  actualMinutes: number;
  startedAt?: string | null;
  endedAt?: string | null;
  status: SessionStatus;
  nowMs?: number;
}): number {
  const fallbackMs = Math.max(0, Math.round(params.actualMinutes) * 60_000);
  const startMs = params.startedAt ? new Date(params.startedAt).getTime() : Number.NaN;

  if (params.status === "in_progress" && !Number.isNaN(startMs)) {
    const nowMs = params.nowMs ?? Date.now();
    return Math.max(fallbackMs, Math.max(0, nowMs - startMs));
  }

  if (params.status === "partial" && !Number.isNaN(startMs) && params.endedAt) {
    const endMs = new Date(params.endedAt).getTime();
    if (!Number.isNaN(endMs) && endMs > startMs) {
      return Math.max(fallbackMs, endMs - startMs);
    }
  }

  return fallbackMs;
}

/**
 * Computes real-time countdown progress for a study block based on its planned duration,
 * logged minutes, current status, and live start/end timestamps.
 */
export function computeCountdownSnapshot(params: {
  plannedMinutes: number;
  actualMinutes: number;
  startedAt: string | null | undefined;
  endedAt?: string | null;
  status: SessionStatus;
  nowMs?: number;
}): CountdownSnapshot {
  const totalPlannedSeconds = Math.max(0, Math.round(params.plannedMinutes) * 60);
  const elapsedMs = computeExactElapsedMs({
    actualMinutes: params.actualMinutes,
    startedAt: params.startedAt,
    endedAt: params.endedAt,
    status: params.status,
    nowMs: params.nowMs,
  });
  const elapsedSeconds = Math.floor(elapsedMs / 1000);

  const remainingSeconds =
    params.status === "done" ? 0 : Math.max(0, totalPlannedSeconds - elapsedSeconds);
  const overtimeSeconds =
    params.status === "in_progress" &&
    totalPlannedSeconds > 0 &&
    elapsedSeconds > totalPlannedSeconds
      ? elapsedSeconds - totalPlannedSeconds
      : 0;
  const isOvertime = overtimeSeconds > 0;
  const progressPct =
    params.status === "done"
      ? 100
      : totalPlannedSeconds > 0
        ? Math.min(100, Math.round((elapsedSeconds / totalPlannedSeconds) * 100))
        : 0;

  return {
    totalPlannedSeconds,
    elapsedSeconds,
    remainingSeconds,
    overtimeSeconds,
    isOvertime,
    progressPct,
    formattedRemaining: formatCountdownClock(remainingSeconds),
    formattedElapsed: formatCountdownClock(elapsedSeconds),
    formattedOvertime: formatCountdownClock(overtimeSeconds),
  };
}
