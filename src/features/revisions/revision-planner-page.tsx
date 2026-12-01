import { CheckSquare } from "lucide-react";
import { FeatureScaffoldSection, PageHeader } from "@/components/feedback/page-shell";

export default function RevisionPlannerPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Revision Planner"
        description="Plan manual revision tasks from your learning notes and doubts with due dates and priorities."
        badgeText="Phase 5"
      />

      <FeatureScaffoldSection
        icon={CheckSquare}
        title="Manual Revision Queue"
        description="Focused overdue and upcoming revision tracking without unnecessary complexity."
        plannedPhase="Phase 5"
        items={[
          "Create revision tasks directly from notes or doubts",
          "Priorities: Low, Medium, High",
          "Statuses: Pending, In progress, Completed",
          "Overdue and upcoming task grouping",
        ]}
      />
    </div>
  );
}
