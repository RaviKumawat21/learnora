import { CheckCircle2, Circle, FastForward, PauseCircle, PlayCircle } from "lucide-react";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import type { SessionStatus } from "@/types/database";

const STATUS_META: Record<
  SessionStatus,
  {
    label: string;
    variant: BadgeProps["variant"];
    icon: typeof Circle;
  }
> = {
  not_started: { label: "Not started", variant: "outline", icon: Circle },
  in_progress: { label: "In progress", variant: "default", icon: PlayCircle },
  done: { label: "Done", variant: "success", icon: CheckCircle2 },
  partial: { label: "Partial", variant: "warning", icon: PauseCircle },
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
