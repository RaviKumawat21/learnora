import {
  BarChart3,
  BookOpen,
  CalendarClock,
  CheckSquare,
  Clock,
  HelpCircle,
  LayoutDashboard,
  Settings,
} from "lucide-react";
import type { NavItem } from "@/types/navigation";

/**
 * Primary navigation routes matching the LearnFlow desktop and mobile navigation model.
 */
export const NAV_ITEMS: readonly NavItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    shortLabel: "Home",
    to: "/",
    icon: LayoutDashboard,
    description: "Daily study overview, streak, upcoming revisions, and quick actions.",
    mobilePrimary: true,
  },
  {
    id: "today",
    label: "Today's Study",
    shortLabel: "Today",
    to: "/today",
    icon: Clock,
    description: "Track your planned study blocks, wellness time, and breaks for today.",
    mobilePrimary: true,
  },
  {
    id: "journal",
    label: "Learning Journal",
    shortLabel: "Journal",
    to: "/journal",
    icon: BookOpen,
    description: "Chronological learning records with key takeaways, examples, and search.",
    mobilePrimary: true,
  },
  {
    id: "doubts",
    label: "Doubts",
    shortLabel: "Doubts",
    to: "/doubts",
    icon: HelpCircle,
    description: "Capture unclear concepts and track resolutions linked to sessions.",
    mobilePrimary: false,
  },
  {
    id: "revision",
    label: "Revision Planner",
    shortLabel: "Revision",
    to: "/revision",
    icon: CheckSquare,
    description: "Schedule manual revision tasks with due dates and priorities.",
    mobilePrimary: true,
  },
  {
    id: "analytics",
    label: "Analytics",
    shortLabel: "Analytics",
    to: "/analytics",
    icon: BarChart3,
    description: "Planned vs. actual hours, focus trends, and subject distribution.",
    mobilePrimary: false,
  },
  {
    id: "schedule",
    label: "Schedule",
    shortLabel: "Schedule",
    to: "/schedule",
    icon: CalendarClock,
    description: "Configure study blocks, wellness activities, breaks, and timezone.",
    mobilePrimary: false,
  },
  {
    id: "settings",
    label: "Settings",
    shortLabel: "Settings",
    to: "/settings",
    icon: Settings,
    description: "Appearance, account preferences, and data export controls.",
    mobilePrimary: false,
  },
] as const;

export const MOBILE_PRIMARY_NAV_ITEMS = NAV_ITEMS.filter((item) => item.mobilePrimary);
export const MOBILE_MORE_NAV_ITEMS = NAV_ITEMS.filter((item) => !item.mobilePrimary);
