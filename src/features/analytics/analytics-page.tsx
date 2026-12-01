import { BarChart3 } from "lucide-react";
import { FeatureScaffoldSection, PageHeader } from "@/components/feedback/page-shell";

export default function AnalyticsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        description="Compare planned vs. actual study hours, focus trends, subject time, and revision completion."
        badgeText="Phase 5"
      />

      <FeatureScaffoldSection
        icon={BarChart3}
        title="Study Analytics"
        description="Lazy-loaded charts built with Recharts and backed by SQL aggregations."
        plannedPhase="Phase 5"
        items={[
          "Planned vs. actual study hours comparison",
          "Daily and weekly totals with timezone awareness",
          "Subject-wise distribution and session completion rate",
          "Clear distinction between missing data and zero study time",
        ]}
      />
    </div>
  );
}
