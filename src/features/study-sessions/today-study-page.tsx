import { Clock } from "lucide-react";
import { FeatureScaffoldSection, PageHeader } from "@/components/feedback/page-shell";

export default function TodayStudyPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Today's Study"
        description="View your daily time blocks, track session states, and attach learning notes."
        badgeText="Phase 3–4"
      />

      <FeatureScaffoldSection
        icon={Clock}
        title="Daily Study Sessions"
        description="Track each scheduled slot independently without rigid lock-in."
        plannedPhase="Phase 3 & 4"
        items={[
          "States: Not started, In progress, Done, Partial, Skipped",
          "Start, pause, finish, or manually log session minutes",
          "Attach learning notes and doubts directly to a session",
          "Wellness and break blocks displayed without skewing study totals",
        ]}
      />
    </div>
  );
}
