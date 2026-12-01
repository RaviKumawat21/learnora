import { CheckCircle2, Circle, FastForward, PauseCircle, PlayCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { SessionStatus } from "@/types/database";

const STATUS_META: Record<
  SessionStatus,
  {
    label: string;
    variant: "outline" | "default" | "secondary" | "violet";
    icon: typeof Circle;
  }
> = {
  not_started: { label: "Not started", variant: "outline", icon: Circle },
  in_progress: { label: "In progress", variant: "default", icon: PlayCircle },
  done: { label: "Done", variant: "default", icon: CheckCircle2 },
  partial: { label: "Partial", variant: "violet", icon: PauseCircle },
  skipped: { label: "Skipped", variant: "secondary", icon: FastForward },
};

/**
 * Accessible status indicator combining icon and text label.
 */
export function SessionStatusBadge({ status }: { status: SessionStatus }) {
  const meta = STATUS_META[status];
  const Icon = meta.icon;

  return (
    <Badge variant={meta.variant}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{meta.label}</span>
    </Badge>
  );
}
