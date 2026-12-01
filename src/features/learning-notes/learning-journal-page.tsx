import { BookOpen } from "lucide-react";
import { FeatureScaffoldSection, PageHeader } from "@/components/feedback/page-shell";

export default function LearningJournalPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Learning Journal"
        description="Chronological learning records capturing concepts, key takeaways, and examples."
        badgeText="Phase 4"
      />

      <FeatureScaffoldSection
        icon={BookOpen}
        title="Journal Entries & Search"
        description="Every study session should leave behind a clear, searchable learning record."
        plannedPhase="Phase 4"
        items={[
          "Concept explanation, key takeaway, and concrete example",
          "Debounced keyword search with paginated loading",
          "Filter by date, subject, topic, and study session",
          "Safe local drafts in IndexedDB before server sync",
        ]}
      />
    </div>
  );
}
