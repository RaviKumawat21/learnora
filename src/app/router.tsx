import { type ReactElement, Suspense } from "react";
import { type RouteObject, createBrowserRouter } from "react-router-dom";
import {
  AnalyticsPage,
  AuthPage,
  DashboardPage,
  DoubtsPage,
  LearningJournalPage,
  RevisionPlannerPage,
  SchedulePage,
  SettingsPage,
  TodayStudyPage,
} from "@/app/lazy-pages";
import { NotFoundPage } from "@/components/feedback/not-found-page";
import { RouteFallback } from "@/components/feedback/route-fallback";
import { AppShell } from "@/components/layout/app-shell";
import { ProtectedRoute, PublicOnlyRoute } from "@/features/auth/protected-route";

function withSuspense(element: ReactElement): ReactElement {
  return <Suspense fallback={<RouteFallback />}>{element}</Suspense>;
}

export const routeConfig: RouteObject[] = [
  {
    element: <PublicOnlyRoute />,
    children: [{ path: "/auth", element: withSuspense(<AuthPage />) }],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: "/",
        element: <AppShell />,
        children: [
          { index: true, element: withSuspense(<DashboardPage />) },
          { path: "today", element: withSuspense(<TodayStudyPage />) },
          { path: "journal", element: withSuspense(<LearningJournalPage />) },
          { path: "doubts", element: withSuspense(<DoubtsPage />) },
          { path: "revision", element: withSuspense(<RevisionPlannerPage />) },
          { path: "analytics", element: withSuspense(<AnalyticsPage />) },
          { path: "schedule", element: withSuspense(<SchedulePage />) },
          { path: "settings", element: withSuspense(<SettingsPage />) },
          { path: "*", element: <NotFoundPage /> },
        ],
      },
    ],
  },
];

export const router = createBrowserRouter(routeConfig);
