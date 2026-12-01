import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  Flame,
  HelpCircle,
  LayoutDashboard,
} from "lucide-react";
import { FeatureScaffoldSection, PageHeader } from "@/components/feedback/page-shell";
import { Button } from "@/components/ui/button";

const SUMMARY_SLOTS = [
  {
    label: "Planned Study Today",
    value: "—",
    hint: "Connects to your schedule in Phase 3",
    icon: Clock,
  },
  {
    label: "Completed Sessions",
    value: "0",
    hint: "No sessions recorded yet",
    icon: CheckCircle2,
  },
  {
    label: "Study Streak",
    value: "0 days",
    hint: "Streak rules activate with session tracking",
    icon: Flame,
  },
] as const;

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Your daily overview of study progress, streak, upcoming revisions, and recent notes."
        badgeText="Phase 1 Shell"
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to="/today">
              <span>Open Today&apos;s Study</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        }
      />

      <section
        aria-label="Daily metrics overview"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {SUMMARY_SLOTS.map(({ label, value, hint, icon: Icon }) => (
          <div key={label} className="rounded-xl border border-border bg-card p-5 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {label}
              </span>
              <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight">{value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <FeatureScaffoldSection
          icon={LayoutDashboard}
          title="Study Overview & Quick Actions"
          description="Dashboard metrics will aggregate directly from Supabase PostgreSQL using user-scoped SQL queries."
          plannedPhase="Phase 3"
          items={[
            "Today's planned vs. completed study time",
            "Current study streak with transparent rules",
            "Quick start session, add note, and add doubt",
            "Weekly study-hours Recharts visualization",
          ]}
        />

        <section className="rounded-xl border border-border bg-card p-5 shadow-2xs">
          <h2 className="text-base font-semibold tracking-tight">Explore Modules</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Navigate directly to any LearnFlow workspace module.
          </p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Button asChild variant="outline" className="justify-start">
              <Link to="/journal">
                <BookOpen className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Learning Journal</span>
              </Link>
            </Button>
            <Button asChild variant="outline" className="justify-start">
              <Link to="/doubts">
                <HelpCircle className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Doubts Tracker</span>
              </Link>
            </Button>
            <Button asChild variant="outline" className="justify-start">
              <Link to="/schedule">
                <CalendarClock className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Edit Schedule</span>
              </Link>
            </Button>
            <Button asChild variant="outline" className="justify-start">
              <Link to="/settings">
                <span>Theme &amp; Preferences</span>
              </Link>
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
