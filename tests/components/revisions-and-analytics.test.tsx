import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RouterProvider, createMemoryRouter } from "react-router-dom";
import type { Session, User } from "@supabase/supabase-js";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/app/theme-provider";
import { routeConfig } from "@/app/router";
import * as analyticsApi from "@/features/analytics/analytics-api";
import { AuthContext, type AuthContextValue } from "@/features/auth/use-auth";
import * as doubtsApi from "@/features/doubts/doubts-api";
import * as revisionsApi from "@/features/revisions/revisions-api";
import type { RevisionTaskWithNote } from "@/features/revisions/revisions-api";
import { getLocalDateString, shiftDateString } from "@/lib/date/local-date";

const TODAY = getLocalDateString("Asia/Kolkata");
const TOMORROW = shiftDateString(TODAY, 1);

// Avoid ResizeObserver issues in jsdom when Recharts ResponsiveContainer mounts
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = ResizeObserverStub;

const sampleTask: RevisionTaskWithNote = {
  id: "rev-1",
  user_id: "user-1",
  learning_note_id: "note-1",
  topic: "Review PostgreSQL Indexes",
  due_date: TODAY,
  priority: "high",
  status: "pending",
  completed_at: null,
  created_at: "2026-12-01T10:00:00Z",
  updated_at: "2026-12-01T10:00:00Z",
  learning_notes: { id: "note-1", title: "B-Tree Indexing" },
};

function renderPage(initialEntries: string[]) {
  const user = { id: "user-1", email: "ravi@example.com" } as User;
  const authValue: AuthContextValue = {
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

  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const memoryRouter = createMemoryRouter(routeConfig, { initialEntries });

  return render(
    <QueryClientProvider client={qc}>
      <ThemeProvider>
        <AuthContext.Provider value={authValue}>
          <RouterProvider router={memoryRouter} />
        </AuthContext.Provider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

describe("Revision Planner and Analytics pages", () => {
  beforeAll(async () => {
    await import("@/features/revisions/revision-planner-page");
    await import("@/features/analytics/analytics-page");
  });

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(doubtsApi, "fetchNoteOptionsForLinking").mockResolvedValue([
      { id: "note-1", title: "B-Tree Indexing", created_at: "2026-12-01T10:00:00Z" },
    ]);
  });

  it("renders revision tasks, completes a task, reschedules, and creates a new task", async () => {
    const user = userEvent.setup();
    vi.spyOn(revisionsApi, "fetchRevisionTasksPage").mockResolvedValue({
      tasks: [sampleTask],
      totalCount: 1,
    });
    const updateSpy = vi.spyOn(revisionsApi, "updateRevisionTask").mockResolvedValue({
      ...sampleTask,
      status: "completed",
      completed_at: "2026-12-02T05:00:00Z",
    });
    const createSpy = vi.spyOn(revisionsApi, "createRevisionTask").mockResolvedValue(sampleTask);

    renderPage(["/revision"]);

    expect(
      await screen.findByRole("heading", { name: "Revision Planner" }, { timeout: 3000 }),
    ).toBeInTheDocument();
    expect(await screen.findByText("Review PostgreSQL Indexes")).toBeInTheDocument();

    // Reschedule +1d
    await user.click(screen.getByRole("button", { name: "+1d" }));
    expect(updateSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "rev-1",
        updates: expect.objectContaining({ due_date: TOMORROW }),
      }),
    );

    // Complete task
    await user.click(screen.getByRole("button", { name: "Complete" }));
    expect(updateSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "rev-1",
        updates: expect.objectContaining({ status: "completed" }),
      }),
    );

    // Create new revision task
    await user.click(screen.getByRole("button", { name: "Schedule Revision" }));
    const dialog = await screen.findByRole("dialog", { name: "Schedule Revision" });
    await user.type(within(dialog).getByLabelText("Revision Topic"), "Practice DP Problems");
    await user.selectOptions(within(dialog).getByLabelText("Priority"), "high");
    await user.click(within(dialog).getByRole("button", { name: "Create Task" }));

    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user-1",
        topic: "Practice DP Problems",
        priority: "high",
      }),
    );
  });

  it("renders Analytics metrics from database sessions and switches date range", async () => {
    const user = userEvent.setup();
    const fetchSessionsSpy = vi.spyOn(analyticsApi, "fetchAnalyticsSessions").mockResolvedValue([
      {
        session_date: TODAY,
        subject: "System Design",
        planned_minutes: 120,
        actual_minutes: 90,
        focus_score: 4,
        status: "done",
      },
    ]);
    vi.spyOn(analyticsApi, "fetchAnalyticsRevisions").mockResolvedValue([
      { due_date: TODAY, status: "completed" },
      { due_date: TOMORROW, status: "pending" },
    ]);

    renderPage(["/analytics"]);

    expect(
      await screen.findByRole("heading", { name: "Analytics" }, { timeout: 3000 }),
    ).toBeInTheDocument();
    expect(await screen.findByText("1h 30m")).toBeInTheDocument();
    expect(screen.getByText("100%")).toBeInTheDocument();
    expect(screen.getByText("4 / 5")).toBeInTheDocument();
    expect(screen.getByText("50%")).toBeInTheDocument();
    expect(screen.getByText("Days with records: 1 / 7")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "14 days" }));
    expect(fetchSessionsSpy).toHaveBeenLastCalledWith("user-1", shiftDateString(TODAY, -13), TODAY);
  });
});
