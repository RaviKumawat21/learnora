import { lazy } from "react";

export const DashboardPage = lazy(() => import("@/features/dashboard/dashboard-page"));
export const TodayStudyPage = lazy(() => import("@/features/study-sessions/today-study-page"));
export const LearningJournalPage = lazy(
  () => import("@/features/learning-notes/learning-journal-page"),
);
export const DoubtsPage = lazy(() => import("@/features/doubts/doubts-page"));
export const RevisionPlannerPage = lazy(() => import("@/features/revisions/revision-planner-page"));
export const AnalyticsPage = lazy(() => import("@/features/analytics/analytics-page"));
export const SchedulePage = lazy(() => import("@/features/schedule/schedule-page"));
export const SettingsPage = lazy(() => import("@/features/settings/settings-page"));
export const AuthPage = lazy(() => import("@/features/auth/auth-page"));
