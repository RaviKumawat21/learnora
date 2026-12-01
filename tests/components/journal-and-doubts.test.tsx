import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RouterProvider, createMemoryRouter } from "react-router-dom";
import type { Session, User } from "@supabase/supabase-js";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/app/theme-provider";
import { routeConfig } from "@/app/router";
import { AuthContext, type AuthContextValue } from "@/features/auth/use-auth";
import * as doubtsApi from "@/features/doubts/doubts-api";
import * as notesApi from "@/features/learning-notes/notes-api";
import type { DoubtWithRelations } from "@/features/doubts/doubts-api";
import type {
  LearningNoteWithSession,
  SessionSummaryOption,
} from "@/features/learning-notes/notes-api";

const sampleSessions: SessionSummaryOption[] = [
  {
    id: "sess-1",
    session_date: "2026-12-02",
    start_time: "09:00:00",
    end_time: "11:30:00",
    subject: "Databases",
    topic: "PostgreSQL RLS",
  },
];

const sampleNote: LearningNoteWithSession = {
  id: "note-1",
  user_id: "user-1",
  session_id: "sess-1",
  title: "RLS Policy Evaluation",
  content: "USING filters existing rows; WITH CHECK validates new or updated rows.",
  key_takeaway: "Always pair USING and WITH CHECK for updates.",
  example: "CREATE POLICY ... USING (auth.uid() = user_id)",
  created_at: "2026-12-02T09:30:00Z",
  updated_at: "2026-12-02T09:30:00Z",
  study_sessions: sampleSessions[0],
};

const sampleDoubt: DoubtWithRelations = {
  id: "doubt-1",
  user_id: "user-1",
  session_id: "sess-1",
  learning_note_id: "note-1",
  question: "Does RLS apply to SECURITY DEFINER functions?",
  explanation: "Noticed handle_new_user inserts into profiles.",
  solution: "",
  status: "open",
  created_at: "2026-12-02T10:00:00Z",
  updated_at: "2026-12-02T10:00:00Z",
  study_sessions: {
    id: "sess-1",
    session_date: "2026-12-02",
    subject: "Databases",
    topic: "PostgreSQL RLS",
  },
  learning_notes: {
    id: "note-1",
    title: "RLS Policy Evaluation",
  },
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

describe("Learning Journal and Doubts flows", () => {
  beforeAll(async () => {
    await import("@/features/learning-notes/learning-journal-page");
    await import("@/features/doubts/doubts-page");
  });

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(notesApi, "fetchSessionOptionsForLinking").mockResolvedValue(sampleSessions);
    vi.spyOn(doubtsApi, "fetchNoteOptionsForLinking").mockResolvedValue([
      { id: "note-1", title: "RLS Policy Evaluation", created_at: "2026-12-02T09:30:00Z" },
    ]);
  });

  it("renders journal entries, saves a new note linked to a session, and never fakes success on error", async () => {
    const user = userEvent.setup();
    vi.spyOn(notesApi, "fetchLearningNotesPage").mockResolvedValue({
      notes: [sampleNote],
      totalCount: 1,
      linkedDoubtsByNote: {},
    });
    const createSpy = vi
      .spyOn(notesApi, "createLearningNote")
      .mockRejectedValueOnce(new Error("Network write failed"))
      .mockResolvedValueOnce(sampleNote);

    renderPage(["/journal"]);

    expect(
      await screen.findByRole("heading", { name: "Learning Journal" }, { timeout: 3000 }),
    ).toBeInTheDocument();
    expect(await screen.findByText("RLS Policy Evaluation")).toBeInTheDocument();
    expect(screen.getByText(/Always pair USING and WITH CHECK/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Add Note" }));
    const dialog = await screen.findByRole("dialog", { name: "Add Learning Note" });

    await user.type(within(dialog).getByLabelText("Title"), "Composite Indexes");
    await user.selectOptions(
      within(dialog).getByLabelText("Linked Study Session (optional)"),
      "sess-1",
    );
    await user.type(
      within(dialog).getByLabelText("Concept Explanation"),
      "Leftmost prefix matters.",
    );
    await user.click(within(dialog).getByRole("button", { name: "Save Note" }));

    // Failed save keeps dialog open and renders explicit error
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Network write failed");

    // Retry succeeds and closes dialog
    await user.click(within(dialog).getByRole("button", { name: "Save Note" }));
    expect(createSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        userId: "user-1",
        session_id: "sess-1",
        title: "Composite Indexes",
      }),
    );
  });

  it("renders doubts, filters by unresolved, and resolves a doubt while preserving the question", async () => {
    const user = userEvent.setup();
    const fetchDoubtsSpy = vi.spyOn(doubtsApi, "fetchDoubtsPage").mockResolvedValue({
      doubts: [sampleDoubt],
      totalCount: 1,
    });
    const updateDoubtSpy = vi.spyOn(doubtsApi, "updateDoubt").mockResolvedValue({
      ...sampleDoubt,
      status: "resolved",
      solution: "SECURITY DEFINER runs as function owner and bypasses caller RLS.",
    });

    renderPage(["/doubts"]);

    expect(
      await screen.findByText("Does RLS apply to SECURITY DEFINER functions?"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Unresolved" }));
    expect(fetchDoubtsSpy).toHaveBeenLastCalledWith(
      "user-1",
      expect.objectContaining({ statusFilter: "unresolved" }),
    );

    await user.click(
      screen.getByRole("button", {
        name: "Edit doubt: Does RLS apply to SECURITY DEFINER functions?",
      }),
    );
    const dialog = await screen.findByRole("dialog", { name: "Update / Resolve Doubt" });
    expect(within(dialog).getByLabelText("Question / Unclear Concept")).toHaveValue(
      "Does RLS apply to SECURITY DEFINER functions?",
    );

    await user.selectOptions(within(dialog).getByLabelText("Status"), "resolved");
    await user.type(
      within(dialog).getByLabelText("Solution / Answer (optional)"),
      "SECURITY DEFINER runs as function owner.",
    );
    await user.click(within(dialog).getByRole("button", { name: "Save Changes" }));

    expect(updateDoubtSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "doubt-1",
        userId: "user-1",
        updates: expect.objectContaining({
          question: "Does RLS apply to SECURITY DEFINER functions?",
          status: "resolved",
        }),
      }),
    );
  });
});
