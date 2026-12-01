import { HelpCircle } from "lucide-react";
import { FeatureScaffoldSection, PageHeader } from "@/components/feedback/page-shell";

export default function DoubtsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Doubts"
        description="Record unclear questions during study and track their explanation and resolution."
        badgeText="Phase 4"
      />

      <FeatureScaffoldSection
        icon={HelpCircle}
        title="Doubt Resolution Workflow"
        description="Keep open questions visible until resolved, while preserving the original question."
        plannedPhase="Phase 4"
        items={[
          "Statuses: Open, In progress, Resolved",
          "Link doubts to study sessions and learning notes",
          "Store explanation and solution separately from the question",
          "Quick filter for unresolved doubts",
        ]}
      />
    </div>
  );
}
