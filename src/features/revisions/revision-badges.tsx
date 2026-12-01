import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Circle,
  Clock,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { RevisionBucket } from "@/features/revisions/revisions-api";
import type { RevisionPriority, RevisionStatus } from "@/types/database";

const PRIORITY_META: Record<
  RevisionPriority,
  { label: string; variant: "outline" | "secondary" | "violet"; icon: typeof ArrowDown }
> = {
  low: { label: "Low priority", variant: "outline", icon: ArrowDown },
  medium: { label: "Medium priority", variant: "secondary", icon: ArrowRight },
  high: { label: "High priority", variant: "violet", icon: ArrowUp },
};

const STATUS_META: Record<
  RevisionStatus,
  { label: string; variant: "outline" | "default" | "secondary"; icon: typeof Circle }
> = {
  pending: { label: "Pending", variant: "outline", icon: Circle },
  in_progress: { label: "In progress", variant: "default", icon: Clock },
  completed: { label: "Completed", variant: "secondary", icon: CheckCircle2 },
};

export function RevisionPriorityBadge({ priority }: { priority: RevisionPriority }) {
  const meta = PRIORITY_META[priority];
  const Icon = meta.icon;
  return (
    <Badge variant={meta.variant}>
      <Icon className="h-3 w-3" aria-hidden="true" />
      <span>{meta.label}</span>
    </Badge>
  );
}

export function RevisionStatusBadge({
  status,
  bucket,
}: {
  status: RevisionStatus;
  bucket: RevisionBucket;
}) {
  if (bucket === "overdue") {
    return (
      <Badge variant="violet">
        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
        <span>Overdue</span>
      </Badge>
    );
  }
  const meta = STATUS_META[status];
  const Icon = meta.icon;
  return (
    <Badge variant={meta.variant}>
      <Icon className="h-3 w-3" aria-hidden="true" />
      <span>{meta.label}</span>
    </Badge>
  );
}
