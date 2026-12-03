import { Link } from "react-router-dom";
import { CalendarClock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SessionStatusBadge } from "@/features/study-sessions/session-status-badge";
import { type DailyPlanItem, isCurrentTimeWindow } from "@/features/study-sessions/sessions-api";
import { formatMinutesLabel, formatTime12h } from "@/lib/date/local-date";
import { cn } from "@/lib/utils";
import type { SessionStatus } from "@/types/database";

interface StudyTimelineProps {
  items: readonly DailyPlanItem[];
  isLoading: boolean;
  error: unknown;
  isToday?: boolean;
  currentTimeMinutes?: number;
}

const DOT_STYLES: Record<SessionStatus, string> = {
  done: "bg-emerald-500 ring-emerald-500/20",
  in_progress: "bg-primary ring-primary/30 animate-pulse-ring",
  partial: "bg-amber-500 ring-amber-500/20",
  skipped: "bg-slate-500 ring-slate-500/20",
  not_started: "bg-muted-foreground/50 ring-border",
};

/**
 * Vertical study timeline showing today's study blocks, status indicators, and targets.
 */
export function StudyTimeline({
  items,
  isLoading,
  error,
  isToday = false,
  currentTimeMinutes,
}: StudyTimelineProps) {
  return (
    <section className="surface p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold tracking-tight">Study Timeline</h2>
          <p className="text-xs text-muted-foreground">
            {isToday
              ? "Auto-sorted by time with active & upcoming blocks on top"
              : "Chronological blocks and session states for the selected day"}
          </p>
        </div>
        <Link
          to="/today"
          className="shrink-0 whitespace-nowrap rounded-lg px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-accent"
        >
          Manage all
        </Link>
      </div>

      {isLoading ? (
        <div className="mt-4 space-y-3" aria-busy="true">
          <Skeleton className="h-14 w-full rounded-lg" />
          <Skeleton className="h-14 w-full rounded-lg" />
          <Skeleton className="h-14 w-full rounded-lg" />
        </div>
      ) : error ? (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {error instanceof Error ? error.message : "Failed to load daily blocks."}
        </p>
      ) : items.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-border bg-secondary/30 p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground ring-1 ring-inset ring-primary/15">
            <CalendarClock className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm font-medium text-foreground">No blocks scheduled for today</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Configure your daily timetable slots or add an ad-hoc session.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button asChild size="sm" variant="outline">
              <Link to="/schedule">Configure Schedule</Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/today">Add Session</Link>
            </Button>
          </div>
        </div>
      ) : (
        <ol className="relative mt-5 space-y-3 pl-5 before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-px before:bg-border">
          {items.map((item) => {
            const isInCurrentWindow =
              isToday &&
              typeof currentTimeMinutes === "number" &&
              isCurrentTimeWindow(item, currentTimeMinutes);

            if (!item.countsTowardStudy) {
              return (
                <li
                  key={item.key}
                  className={cn(
                    "relative flex items-center justify-between gap-2 py-1",
                    isInCurrentWindow && "rounded-lg bg-primary/8 px-2",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute -left-[18px] h-2.5 w-2.5 rounded-full ring-4 ring-card",
                      isInCurrentWindow ? "bg-primary" : "bg-border",
                    )}
                  />
                  <div className="min-w-0 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span>
                      {formatTime12h(item.startTime)} – {formatTime12h(item.endTime)}
                    </span>
                    <span className="font-medium text-secondary-foreground">{item.title}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {isInCurrentWindow && (
                      <Badge variant="default" className="text-[11px]">
                        Now
                      </Badge>
                    )}
                    <Badge variant="outline" className="text-[11px]">
                      {item.activityType === "wellness" ? "Wellness" : "Break"}
                    </Badge>
                  </div>
                </li>
              );
            }

            const isActive = item.status === "in_progress";

            return (
              <li
                key={item.key}
                className={cn(
                  "relative rounded-xl border px-3.5 py-3 transition-colors",
                  isActive || isInCurrentWindow
                    ? "border-primary/40 bg-gradient-to-r from-primary/12 to-violet-500/5 shadow-xs"
                    : "border-border/80 bg-background/40 hover:border-primary/25 hover:bg-accent/30",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute -left-[19px] top-4 h-3 w-3 rounded-full ring-4",
                    isInCurrentWindow && item.status === "not_started"
                      ? "bg-primary ring-primary/30"
                      : DOT_STYLES[item.status],
                  )}
                />
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-medium text-muted-foreground">
                      {formatTime12h(item.startTime)} – {formatTime12h(item.endTime)} ·{" "}
                      {formatMinutesLabel(item.actualMinutes)} /{" "}
                      {formatMinutesLabel(item.plannedMinutes)}
                    </p>
                    <p className="truncate text-sm font-medium text-foreground">
                      {item.session?.subject || item.title}
                    </p>
                    {item.session?.learning_target && (
                      <p className="truncate text-xs text-muted-foreground">
                        Target: {item.session.learning_target}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {isInCurrentWindow && !isActive && (
                      <Badge variant="default" className="text-[11px]">
                        Now
                      </Badge>
                    )}
                    <SessionStatusBadge status={item.status} />
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
