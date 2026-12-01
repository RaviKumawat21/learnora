import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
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

function makeAuthValue(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  return {
    session: null,
    user: null,
    profile: null,
    isLoading: false,
    isConfigured: true,
    configError: null,
    signIn: vi.fn(async () => ({ error: null })),
    signUp: vi.fn(async () => ({ error: null, needsEmailConfirmation: true })),
    signOut: vi.fn(async () => ({ error: null })),
    requestPasswordReset: vi.fn(async () => ({ error: null })),
    refreshProfile: vi.fn(async () => {}),
    ...overrides,
  };
}

function renderWithAuth(authValue: AuthContextValue, initialEntries: string[]) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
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

describe("Authentication and protected routes", () => {
  beforeEach(() => {
    vi.spyOn(scheduleApi, "fetchScheduleSlots").mockResolvedValue([]);
    vi.spyOn(sessionsApi, "fetchStudySessionsByDate").mockResolvedValue([]);
    vi.spyOn(dashboardApi, "fetchRecentSessionsForStreak").mockResolvedValue([]);
    vi.spyOn(dashboardApi, "fetchWeeklyStudySessions").mockResolvedValue([]);
    vi.spyOn(dashboardApi, "fetchRecentNotesPreview").mockResolvedValue([]);
    vi.spyOn(dashboardApi, "fetchUpcomingRevisionsPreview").mockResolvedValue([]);
  });
  it("redirects unauthenticated users from protected routes to /auth", async () => {
    renderWithAuth(makeAuthValue(), ["/journal"]);
    expect(
      await screen.findByRole("heading", { name: "Sign in to LearnFlow" }),
    ).toBeInTheDocument();
  });

  it("redirects authenticated users away from /auth to the dashboard", async () => {
    const fakeUser = { id: "user-1", email: "ravi@example.com" } as User;
    const fakeSession = { user: fakeUser } as Session;
    renderWithAuth(makeAuthValue({ user: fakeUser, session: fakeSession }), ["/auth"]);

    expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
  });

  it("validates sign-in inputs and surfaces server auth errors cleanly", async () => {
    const user = userEvent.setup();
    const signIn = vi.fn(async () => ({ error: "Invalid login credentials" }));
    renderWithAuth(makeAuthValue({ signIn }), ["/auth"]);

    await screen.findByRole("heading", { name: "Sign in to LearnFlow" });
    await user.click(screen.getByRole("button", { name: "Sign In" }));

    expect(await screen.findByText("Enter a valid email address.")).toBeInTheDocument();
    expect(signIn).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText("Email"), "ravi@example.com");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Sign In" }));

    expect(signIn).toHaveBeenCalledWith("ravi@example.com", "password123");
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid login credentials");
  });

  it("supports sign-up mode and displays confirmation notice", async () => {
    const user = userEvent.setup();
    const signUp = vi.fn(async () => ({ error: null, needsEmailConfirmation: true }));
    renderWithAuth(makeAuthValue({ signUp }), ["/auth"]);

    await user.click(await screen.findByRole("button", { name: "Create an account" }));
    expect(await screen.findByRole("heading", { name: "Create your account" })).toBeInTheDocument();

    await user.type(screen.getByLabelText("Full Name"), "Ravi Kumawat");
    await user.type(screen.getByLabelText("Email"), "ravi@example.com");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.type(screen.getByLabelText("Confirm Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Create Account" }));

    expect(signUp).toHaveBeenCalledWith({
      fullName: "Ravi Kumawat",
      email: "ravi@example.com",
      password: "password123",
    });
    expect(await screen.findByRole("status")).toHaveTextContent(/confirmation link/i);
  });

  it("displays user profile details and triggers sign out from Settings", async () => {
    const user = userEvent.setup();
    const signOut = vi.fn(async () => ({ error: null }));
    const fakeUser = { id: "user-1", email: "ravi@example.com" } as User;
    const fakeSession = { user: fakeUser } as Session;

    renderWithAuth(
      makeAuthValue({
        user: fakeUser,
        session: fakeSession,
        profile: {
          id: "user-1",
          full_name: "Ravi Kumawat",
          avatar_url: null,
          timezone: "Asia/Kolkata",
          created_at: "2026-12-02T00:00:00Z",
          updated_at: "2026-12-02T00:00:00Z",
        },
        signOut,
      }),
      ["/settings"],
    );

    expect(await screen.findByRole("heading", { name: "Settings" })).toBeInTheDocument();
    expect(screen.getAllByText("Ravi Kumawat").length).toBeGreaterThan(0);
    expect(screen.getByText("Asia/Kolkata")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Sign Out" }));
    expect(signOut).toHaveBeenCalledTimes(1);
  });
});
