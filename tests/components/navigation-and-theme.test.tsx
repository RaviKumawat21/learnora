import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RouterProvider, createMemoryRouter } from "react-router-dom";
import type { Session, User } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/app/theme-provider";
import { routeConfig } from "@/app/router";
import { AuthContext, type AuthContextValue } from "@/features/auth/use-auth";
import * as analyticsApi from "@/features/analytics/analytics-api";
import * as dashboardApi from "@/features/dashboard/dashboard-api";
import * as doubtsApi from "@/features/doubts/doubts-api";
import * as notesApi from "@/features/learning-notes/notes-api";
import * as revisionsApi from "@/features/revisions/revisions-api";
import * as scheduleApi from "@/features/schedule/schedule-api";
import * as sessionsApi from "@/features/study-sessions/sessions-api";

const mockUser = { id: "user-test-1", email: "test@learnflow.app" } as User;
const mockAuthValue: AuthContextValue = {
  session: { user: mockUser } as Session,
  user: mockUser,
  profile: {
    id: "user-test-1",
    full_name: "Test Learner",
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

function renderApp(initialEntries: string[] = ["/"]) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const memoryRouter = createMemoryRouter(routeConfig, { initialEntries });
  return render(
    <QueryClientProvider client={qc}>
      <ThemeProvider>
        <AuthContext.Provider value={mockAuthValue}>
          <RouterProvider router={memoryRouter} />
        </AuthContext.Provider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

describe("Navigation and theme controls", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove("dark");
    document.documentElement.style.colorScheme = "";
    vi.spyOn(scheduleApi, "fetchScheduleSlots").mockResolvedValue([]);
    vi.spyOn(sessionsApi, "fetchStudySessionsByDate").mockResolvedValue([]);
    vi.spyOn(dashboardApi, "fetchRecentSessionsForStreak").mockResolvedValue([]);
    vi.spyOn(dashboardApi, "fetchWeeklyStudySessions").mockResolvedValue([]);
    vi.spyOn(dashboardApi, "fetchRecentNotesPreview").mockResolvedValue([]);
    vi.spyOn(dashboardApi, "fetchUpcomingRevisionsPreview").mockResolvedValue([]);
    vi.spyOn(notesApi, "fetchLearningNotesPage").mockResolvedValue({
      notes: [],
      totalCount: 0,
      linkedDoubtsByNote: {},
    });
    vi.spyOn(notesApi, "fetchSessionOptionsForLinking").mockResolvedValue([]);
    vi.spyOn(doubtsApi, "fetchDoubtsPage").mockResolvedValue({
      doubts: [],
      totalCount: 0,
    });
    vi.spyOn(doubtsApi, "fetchNoteOptionsForLinking").mockResolvedValue([]);
    vi.spyOn(revisionsApi, "fetchRevisionTasksPage").mockResolvedValue({
      tasks: [],
      totalCount: 0,
    });
    vi.spyOn(analyticsApi, "fetchAnalyticsSessions").mockResolvedValue([]);
    vi.spyOn(analyticsApi, "fetchAnalyticsRevisions").mockResolvedValue([]);
  });

  it("renders all primary desktop navigation routes and navigates cleanly", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeInTheDocument();

    const sidebarNav = screen.getByRole("navigation", { name: "Main navigation" });
    const expectedLabels = [
      "Dashboard",
      "Today's Study",
      "Learning Journal",
      "Doubts",
      "Revision Planner",
      "Analytics",
      "Schedule",
      "Settings",
    ];

    for (const label of expectedLabels) {
      expect(within(sidebarNav).getByRole("link", { name: label })).toBeInTheDocument();
    }

    await user.click(within(sidebarNav).getByRole("link", { name: "Learning Journal" }));
    expect(await screen.findByRole("heading", { name: "Learning Journal" })).toBeInTheDocument();
  });

  it("renders mobile bottom navigation and secondary pages inside More dialog", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    const mobileNav = screen.getByRole("navigation", { name: "Mobile bottom navigation" });
    expect(within(mobileNav).getByRole("link", { name: "Home" })).toBeInTheDocument();
    expect(within(mobileNav).getByRole("link", { name: "Today" })).toBeInTheDocument();
    expect(within(mobileNav).getByRole("link", { name: "Journal" })).toBeInTheDocument();
    expect(within(mobileNav).getByRole("link", { name: "Revision" })).toBeInTheDocument();

    await user.click(within(mobileNav).getByRole("button", { name: "More" }));

    const moreDialog = await screen.findByRole("dialog", { name: "More Pages" });
    await user.click(within(moreDialog).getByRole("button", { name: /Analytics/i }));

    expect(await screen.findByRole("heading", { name: "Analytics" })).toBeInTheDocument();
  });

  it("opens the Quick Add dialog and navigates to selected capture flow", async () => {
    const user = userEvent.setup();
    renderApp(["/"]);

    await user.click(screen.getByRole("button", { name: "Quick Add" }));
    const dialog = await screen.findByRole("dialog", { name: "Quick Add" });

    await user.click(within(dialog).getByRole("button", { name: /Record a Doubt/i }));
    expect(await screen.findByRole("heading", { name: "Doubts" })).toBeInTheDocument();
  });

  it("switches between light and dark themes and persists selection", async () => {
    const user = userEvent.setup();
    renderApp(["/settings"]);

    expect(await screen.findByRole("heading", { name: "Settings" })).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: /Dark/i }));
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(window.localStorage.getItem("learnflow-theme")).toBe("dark");

    await user.click(screen.getByRole("radio", { name: /Light/i }));
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(window.localStorage.getItem("learnflow-theme")).toBe("light");
  });

  it("renders a 404 page for unknown routes", async () => {
    renderApp(["/non-existent-route"]);
    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeInTheDocument();
  });
});
