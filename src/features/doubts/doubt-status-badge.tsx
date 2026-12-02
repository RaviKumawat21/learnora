import { CheckCircle2, Clock, HelpCircle } from "lucide-react";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import type { DoubtStatus } from "@/types/database";

const DOUBT_STATUS_META: Record<
  DoubtStatus,
  { label: string; variant: BadgeProps["variant"]; icon: typeof HelpCircle }
> = {
  open: { label: "Open", variant: "warning", icon: HelpCircle },
  in_progress: { label: "In progress", variant: "default", icon: Clock },
  resolved: { label: "Resolved", variant: "success", icon: CheckCircle2 },
};

/**
 * Accessible doubt status badge pairing icon and label.
 */
export function DoubtStatusBadge({ status }: { status: DoubtStatus }) {
  const meta = DOUBT_STATUS_META[status];
  const Icon = meta.icon;

  return (
    <Badge variant={meta.variant}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{meta.label}</span>
    </Badge>
  );
}
