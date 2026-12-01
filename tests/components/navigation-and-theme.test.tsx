import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RouterProvider, createMemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";
import { AppProviders } from "@/app/providers";
import { routeConfig } from "@/app/router";

function renderApp(initialEntries: string[] = ["/"]) {
  const memoryRouter = createMemoryRouter(routeConfig, { initialEntries });
  return render(
    <AppProviders>
      <RouterProvider router={memoryRouter} />
    </AppProviders>,
  );
}

describe("Navigation and theme controls", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove("dark");
    document.documentElement.style.colorScheme = "";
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
