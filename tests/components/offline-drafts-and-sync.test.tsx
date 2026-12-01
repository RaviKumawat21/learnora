import "fake-indexeddb/auto";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RouterProvider, createMemoryRouter } from "react-router-dom";
import type { Session, User } from "@supabase/supabase-js";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/app/theme-provider";
import { routeConfig } from "@/app/router";
import { AuthContext, type AuthContextValue } from "@/features/auth/use-auth";
import * as notesApi from "@/features/learning-notes/notes-api";
import * as supabaseModule from "@/lib/supabase/client";
import { getOfflineDb } from "@/offline/database";
import { OfflineSyncProvider } from "@/offline/offline-provider";

function renderOfflineApp(initialEntries: string[]) {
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
          <OfflineSyncProvider>
            <RouterProvider router={memoryRouter} />
          </OfflineSyncProvider>
        </AuthContext.Provider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

describe("Offline drafts and reconnection sync UI", () => {
  beforeAll(async () => {
    await import("@/features/learning-notes/learning-journal-page");
  });

  beforeEach(async () => {
    vi.restoreAllMocks();
    Object.defineProperty(window.navigator, "onLine", {
      configurable: true,
      value: true,
    });
    const db = await getOfflineDb();
    if (db) {
      await db.clear("drafts");
      await db.clear("syncQueue");
    }
    vi.spyOn(notesApi, "fetchLearningNotesPage").mockResolvedValue({
      notes: [],
      totalCount: 0,
      linkedDoubtsByNote: {},
    });
    vi.spyOn(notesApi, "fetchSessionOptionsForLinking").mockResolvedValue([]);
  });

  it("saves drafts locally while typing and queues & syncs notes across offline/online transitions", async () => {
    const user = userEvent.setup();
    const upsertMock = vi.fn(async () => ({ error: null }));
    vi.spyOn(supabaseModule, "getSupabaseClient").mockReturnValue({
      from: () => ({ upsert: upsertMock }),
    } as unknown as ReturnType<typeof supabaseModule.getSupabaseClient>);

    renderOfflineApp(["/journal"]);

    expect(
      await screen.findByRole("heading", { name: "Learning Journal" }, { timeout: 3000 }),
    ).toBeInTheDocument();

    // Go offline
    Object.defineProperty(window.navigator, "onLine", { configurable: true, value: false });
    act(() => {
      window.dispatchEvent(new Event("offline"));
    });
    expect(
      await screen.findByText(/Offline — drafts are saved locally in this browser/i),
    ).toBeInTheDocument();

    // Open Add Note dialog and type while offline
    await user.click(screen.getByRole("button", { name: "Add Note" }));
    const dialog = await screen.findByRole("dialog", { name: "Add Learning Note" });
    await user.type(within(dialog).getByLabelText("Title"), "Offline IndexedDB Draft");

    expect(
      await within(dialog).findByText("Draft saved locally (not on server)"),
    ).toBeInTheDocument();

    // Close and re-open dialog -> draft survives!
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await user.click(screen.getByRole("button", { name: "Add Note" }));
    const reopenedDialog = await screen.findByRole("dialog", { name: "Add Learning Note" });
    expect(within(reopenedDialog).getByLabelText("Title")).toHaveValue("Offline IndexedDB Draft");

    // Submit while offline -> queues locally rather than failing or faking server save
    await user.click(within(reopenedDialog).getByRole("button", { name: "Save Note" }));
    expect(await screen.findByText(/1 queued for sync/i)).toBeInTheDocument();

    // Reconnect -> triggers safe synchronization
    Object.defineProperty(window.navigator, "onLine", { configurable: true, value: true });
    act(() => {
      window.dispatchEvent(new Event("online"));
    });

    expect(
      await screen.findByText("All queued offline changes saved to server."),
    ).toBeInTheDocument();
    expect(upsertMock).toHaveBeenCalledTimes(1);
  });
});
