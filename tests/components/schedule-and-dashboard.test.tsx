import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RouterProvider, createMemoryRouter } from "react-router-dom";
import type { Session, User } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/app/theme-provider";
import { routeConfig } from "@/app/router";
import { AuthContext, type AuthContextValue } from "@/features/auth/use-auth";
import * as dashboardApi from "@/features/dashboard/dashboard-api";
import * as scheduleApi from "@/features/schedule/schedule-api";
import * as sessionsApi from "@/features/study-sessions/sessions-api";
import { getLocalDateString, shiftDateString } from "@/lib/date/local-date";
import type { ScheduleSlotRow, StudySessionRow } from "@/types/database";

const TODAY = getLocalDateString("Asia/Kolkata");

const sampleSlots: ScheduleSlotRow[] = [
  {
    id: "slot-1",
    user_id: "user-1",
    start_time: "07:00:00",
    end_time: "08:00:00",
    activity: "Study / mental exercise",
    activity_type: "study",
    is_active: true,
    sort_order: 1,
    created_at: "2026-12-02T00:00:00Z",
    updated_at: "2026-12-02T00:00:00Z",
  },
  {
    id: "slot-2",
    user_id: "user-1",
    start_time: "08:00:00",
    end_time: "09:00:00",
    activity: "Running + Pranayama",
    activity_type: "wellness",
    is_active: true,
    sort_order: 2,
    created_at: "2026-12-02T00:00:00Z",
    updated_at: "2026-12-02T00:00:00Z",
  },
];

function makeAuthValue(): AuthContextValue {
  const user = { id: "user-1", email: "ravi@example.com" } as User;
  return {
    session: { user } as Session,
    user,
    profile: {
      id: "user-1",
      full_name: "Ravi Kumawat",
      avatar_url: null,
      timezone: "Asia/Kolkata",
      created_at: "2026-12-02T00:00:00Z",
      updated_at: "2026-12-02T00:00:00Z",
    },
    isLoading: false,
    isConfigured: true,
    configError: null,
    signIn: vi.fn(async () => ({ error: null })),
    signUp: vi.fn(async () => ({ error: null })),
    signOut: vi.fn(async () => ({ error: null })),
    requestPasswordReset: vi.fn(async () => ({ error: null })),
    refreshProfile: vi.fn(async () => {}),
  };
}

function renderProtectedApp(initialEntries: string[]) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const memoryRouter = createMemoryRouter(routeConfig, { initialEntries });

  return render(
    <QueryClientProvider client={qc}>
      <ThemeProvider>
        <AuthContext.Provider value={makeAuthValue()}>
          <RouterProvider router={memoryRouter} />
        </AuthContext.Provider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

describe("Schedule, Today's Study, and Dashboard integration", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(dashboardApi, "fetchRecentSessionsForStreak").mockResolvedValue([]);
    vi.spyOn(dashboardApi, "fetchWeeklyStudySessions").mockResolvedValue([]);
    vi.spyOn(dashboardApi, "fetchRecentNotesPreview").mockResolvedValue([]);
    vi.spyOn(dashboardApi, "fetchUpcomingRevisionsPreview").mockResolvedValue([]);
  });

  it("displays database schedule slots and allows adding a new slot", async () => {
    const user = userEvent.setup();
    vi.spyOn(scheduleApi, "fetchScheduleSlots").mockResolvedValue(sampleSlots);
    const createSpy = vi.spyOn(scheduleApi, "createScheduleSlot").mockResolvedValue({
      ...sampleSlots[0],
      id: "slot-3",
      start_time: "20:00:00",
      end_time: "22:00:00",
      activity: "Evening Revision",
      sort_order: 3,
    });

    renderProtectedApp(["/schedule"]);

    expect(await screen.findByText("Study / mental exercise")).toBeInTheDocument();
    expect(screen.getByText("Running + Pranayama")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Add Slot/i }));
    const dialog = await screen.findByRole("dialog", { name: "Add Schedule Slot" });

    await user.clear(within(dialog).getByLabelText("Start Time"));
    await user.type(within(dialog).getByLabelText("Start Time"), "20:00");
    await user.clear(within(dialog).getByLabelText("End Time"));
    await user.type(within(dialog).getByLabelText("End Time"), "22:00");
    await user.type(within(dialog).getByLabelText("Activity Label"), "Evening Revision");
    await user.click(within(dialog).getByRole("button", { name: "Add Slot" }));

    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user-1",
        activity: "Evening Revision",
        start_time: "20:00",
        end_time: "22:00",
      }),
    );
  });

  it("shows empty schedule state and loads default timetable on demand", async () => {
    const user = userEvent.setup();
    vi.spyOn(scheduleApi, "fetchScheduleSlots").mockResolvedValue([]);
    const seedSpy = vi
      .spyOn(scheduleApi, "seedDefaultScheduleSlots")
      .mockResolvedValue(sampleSlots);

    renderProtectedApp(["/schedule"]);

    expect(await screen.findByText("No schedule slots yet")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Load Default Timetable" }));
    expect(seedSpy).toHaveBeenCalledWith({ userId: "user-1", replaceExisting: false });
  });

  it("renders Today's Study blocks and allows starting a session", async () => {
    const user = userEvent.setup();
    vi.spyOn(scheduleApi, "fetchScheduleSlots").mockResolvedValue(sampleSlots);
    vi.spyOn(sessionsApi, "fetchStudySessionsByDate").mockResolvedValue([]);
    const createSessionSpy = vi.spyOn(sessionsApi, "createStudySession").mockResolvedValue({
      id: "sess-1",
      user_id: "user-1",
      session_date: "2026-12-02",
      start_time: "07:00",
      end_time: "08:00",
      subject: "Study / mental exercise",
      topic: "",
      learning_target: "",
      learning_resources: "",
      planned_minutes: 60,
      actual_minutes: 0,
      focus_score: null,
      status: "in_progress",
      started_at: "2026-12-02T01:30:00Z",
      ended_at: null,
      created_at: "",
      updated_at: "",
    } satisfies StudySessionRow);

    renderProtectedApp(["/today"]);

    expect(await screen.findByText("Study / mental exercise")).toBeInTheDocument();
    expect(screen.getByText("Excluded from focused study time")).toBeInTheDocument();

    // Save inline target to learn & learning resources right on the session block
    await user.type(
      screen.getByLabelText("Target to learn for Study / mental exercise"),
      "Master B-Tree splits",
    );
    await user.type(
      screen.getByLabelText("Learning resources for Study / mental exercise"),
      "https://www.postgresql.org/docs/",
    );
    expect(
      screen.getByRole("link", { name: "Open resource link for Study / mental exercise" }),
    ).toHaveAttribute("href", "https://www.postgresql.org/docs/");

    await user.click(screen.getByRole("button", { name: "Save Goal" }));
    expect(createSessionSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user-1",
        learning_target: "Master B-Tree splits",
        learning_resources: "https://www.postgresql.org/docs/",
      }),
    );

    await user.click(screen.getByRole("button", { name: "Start" }));
    expect(createSessionSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user-1",
        status: "in_progress",
        planned_minutes: 60,
      }),
    );

    // Launch Full Screen countdown overlay for the study block
    await user.click(
      screen.getByRole("button", { name: "Full screen countdown for Study / mental exercise" }),
    );
    const countdownDialog = await screen.findByRole("dialog", {
      name: "Study / mental exercise",
    });
    expect(within(countdownDialog).getByText("01:00:00")).toBeInTheDocument();
    expect(
      within(countdownDialog).getByRole("button", { name: "Start Countdown" }),
    ).toBeInTheDocument();

    await user.click(within(countdownDialog).getByRole("button", { name: "Start Countdown" }));
    expect(createSessionSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        userId: "user-1",
        status: "in_progress",
        planned_minutes: 60,
      }),
    );

    await user.click(
      within(countdownDialog).getByRole("button", { name: "Close full screen countdown" }),
    );
    expect(
      screen.queryByRole("dialog", { name: "Study / mental exercise" }),
    ).not.toBeInTheDocument();
  });

  it("shows personalized greeting, 4 KPI cards, timeline, active session highlight, and weekly empty state", async () => {
    const user = userEvent.setup();
    vi.spyOn(scheduleApi, "fetchScheduleSlots").mockResolvedValue(sampleSlots);
    vi.spyOn(sessionsApi, "fetchStudySessionsByDate").mockResolvedValue([
      {
        id: "sess-1",
        user_id: "user-1",
        session_date: "2026-12-02",
        start_time: "07:00:00",
        end_time: "08:00:00",
        subject: "Linear Algebra",
        topic: "Eigenvalues",
        learning_target: "Diagonalization proofs",
        learning_resources: "Gilbert Strang Ch. 6",
        planned_minutes: 60,
        actual_minutes: 30,
        focus_score: null,
        status: "in_progress",
        started_at: new Date(Date.now() - 25 * 60000).toISOString(),
        ended_at: null,
        created_at: "",
        updated_at: "",
      },
    ]);
    vi.spyOn(dashboardApi, "fetchRecentSessionsForStreak").mockResolvedValue([
      { session_date: shiftDateString(TODAY, -1), status: "done", actual_minutes: 45 },
      { session_date: shiftDateString(TODAY, -2), status: "done", actual_minutes: 60 },
    ]);

    renderProtectedApp(["/"]);

    expect(await screen.findByText(/Good (morning|afternoon|evening), Ravi/i)).toBeInTheDocument();
    expect(await screen.findByText("Active Session")).toBeInTheDocument();
    expect(screen.getAllByText("Linear Algebra").length).toBeGreaterThan(0);
    expect(screen.getByText("Completed Hours")).toBeInTheDocument();
    expect(screen.getByText("Planned Hours")).toBeInTheDocument();
    expect(screen.getByText("50%")).toBeInTheDocument();
    expect(screen.getByText("2 days")).toBeInTheDocument();
    expect(screen.getByText("No study data recorded this week")).toBeInTheDocument();

    // Dashboard active session banner also opens Full Screen countdown with Pause/Finish
    await user.click(
      screen.getByRole("button", {
        name: "Full screen countdown for active session Study / mental exercise",
      }),
    );
    const activeDialog = await screen.findByRole("dialog", { name: "Linear Algebra" });
    expect(within(activeDialog).getByText("Diagonalization proofs")).toBeInTheDocument();
    expect(within(activeDialog).getByRole("button", { name: "Pause" })).toBeInTheDocument();
    expect(
      within(activeDialog).getByRole("button", { name: "Finish Session" }),
    ).toBeInTheDocument();
  });

  it("preserves exact countdown seconds when paused under 1 minute and allows resuming", async () => {
    const user = userEvent.setup();
    const startMs = Date.UTC(2026, 11, 2, 1, 30, 0);
    vi.spyOn(scheduleApi, "fetchScheduleSlots").mockResolvedValue(sampleSlots);
    vi.spyOn(sessionsApi, "fetchStudySessionsByDate").mockResolvedValue([
      {
        id: "sess-paused",
        user_id: "user-1",
        session_date: "2026-12-02",
        start_time: "07:00:00",
        end_time: "08:00:00",
        subject: "Networks",
        topic: "TCP Congestion",
        learning_target: "CUBIC vs BBR",
        learning_resources: "",
        planned_minutes: 60,
        actual_minutes: 0,
        focus_score: null,
        status: "partial",
        started_at: new Date(startMs).toISOString(),
        ended_at: new Date(startMs + 25_000).toISOString(),
        created_at: "",
        updated_at: "",
      },
    ]);
    const updateSpy = vi.spyOn(sessionsApi, "updateStudySession").mockResolvedValue({
      id: "sess-paused",
      user_id: "user-1",
      session_date: "2026-12-02",
      start_time: "07:00:00",
      end_time: "08:00:00",
      subject: "Networks",
      topic: "TCP Congestion",
      learning_target: "CUBIC vs BBR",
      learning_resources: "",
      planned_minutes: 60,
      actual_minutes: 0,
      focus_score: null,
      status: "in_progress",
      started_at: new Date().toISOString(),
      ended_at: null,
      created_at: "",
      updated_at: "",
    });

    renderProtectedApp(["/today"]);

    expect(await screen.findByText("59:35 paused")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Resume" }));

    expect(updateSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "sess-paused",
        userId: "user-1",
        updates: expect.objectContaining({
          status: "in_progress",
          ended_at: null,
        }),
      }),
    );

    const passedStartedAt = updateSpy.mock.calls[0]?.[0].updates.started_at;
    expect(passedStartedAt).toBeTruthy();
    const backdatedDeltaMs = Date.now() - new Date(passedStartedAt!).getTime();
    expect(backdatedDeltaMs).toBeGreaterThanOrEqual(24_000);
    expect(backdatedDeltaMs).toBeLessThan(30_000);
  });

  it("automatically places a currently running later session at the top of Today's Study", async () => {
    const slots: ScheduleSlotRow[] = [
      {
        ...sampleSlots[0],
        id: "slot-morning",
        start_time: "07:00:00",
        end_time: "08:00:00",
        activity: "Morning Algorithms",
        sort_order: 1,
      },
      {
        ...sampleSlots[0],
        id: "slot-night",
        start_time: "22:00:00",
        end_time: "23:00:00",
        activity: "Night System Design",
        sort_order: 2,
      },
    ];
    vi.spyOn(scheduleApi, "fetchScheduleSlots").mockResolvedValue(slots);
    vi.spyOn(sessionsApi, "fetchStudySessionsByDate").mockResolvedValue([
      {
        id: "sess-night",
        user_id: "user-1",
        session_date: TODAY,
        start_time: "22:00:00",
        end_time: "23:00:00",
        subject: "Night System Design",
        topic: "Sharding",
        learning_target: "",
        learning_resources: "",
        planned_minutes: 60,
        actual_minutes: 0,
        focus_score: null,
        status: "in_progress",
        started_at: new Date(Date.now() - 60_000).toISOString(),
        ended_at: null,
        created_at: "",
        updated_at: "",
      },
    ]);

    renderProtectedApp(["/today"]);

    const list = await screen.findByRole("list", { name: "Daily study blocks" });
    const rows = within(list).getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent("Night System Design");
    expect(rows[1]).toHaveTextContent("Morning Algorithms");
  });
});
