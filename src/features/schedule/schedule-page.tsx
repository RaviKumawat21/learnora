import { CalendarClock } from "lucide-react";
import { FeatureScaffoldSection, PageHeader } from "@/components/feedback/page-shell";

export default function SchedulePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Schedule"
        description="Customize your daily timetable slots, activity labels, types, and active state."
        badgeText="Phase 3"
      />

      <FeatureScaffoldSection
        icon={CalendarClock}
        title="Configurable Daily Timetable"
        description="Your schedule is stored in the database per user—never hardcoded across the UI."
        plannedPhase="Phase 3"
        items={[
          "Six configurable study blocks plus wellness and break slots",
          "Edit start/end times, labels, and activity types",
          "Enable or disable slots without deleting history",
          "Local wall-clock time model paired with your IANA timezone",
        ]}
      />
    </div>
  );
}
