import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookMarked,
  Check,
  Maximize2,
  Pause,
  Play,
  Radio,
  Target,
  Timer,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { DailyPlanItem } from "@/features/study-sessions/sessions-api";
import {
  computeCountdownSnapshot,
  computeElapsedMinutesSince,
  formatMinutesLabel,
  formatTime12h,
} from "@/lib/date/local-date";
import type { SessionStatus } from "@/types/database";

interface ActiveSessionCardProps {
  activeSession: DailyPlanItem | null;
  nextPendingBlock: DailyPlanItem | null;
  completedCount: number;
  totalStudyBlocks: number;
  isMutating: boolean;
  onTransition: (item: DailyPlanItem, nextStatus: SessionStatus) => Promise<void>;
  onOpenFullScreen?: (item: DailyPlanItem) => void;
  showDetailsLink?: boolean;
  showNextPending?: boolean;
}

/**
 * Highlights the currently running study session (with live countdown progress) or the next block to start.
 */
export function ActiveSessionCard({
  activeSession,
  nextPendingBlock,
  completedCount,
  totalStudyBlocks,
  isMutating,
  onTransition,
  onOpenFullScreen,
  showDetailsLink = true,
  showNextPending = true,
}: ActiveSessionCardProps) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!activeSession?.session?.started_at) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeSession?.session?.started_at]);

  if (activeSession) {
    const elapsedMinutes = activeSession.session?.started_at
      ? computeElapsedMinutesSince(activeSession.session.started_at, nowMs)
      : activeSession.actualMinutes;
    const countdown = computeCountdownSnapshot({
      plannedMinutes: activeSession.plannedMinutes,
      actualMinutes: activeSession.actualMinutes,
      startedAt: activeSession.session?.started_at,
      endedAt: activeSession.session?.ended_at,
      status: activeSession.status,
      nowMs,
    });
    const progressPct = countdown.progressPct;

    return (
      <section
        aria-label="Active study session"
        className="rounded-xl border border-primary/40 bg-gradient-to-br from-primary/12 via-card to-violet-soft/20 p-5 shadow-sm"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="default">
                <Radio className="h-3 w-3" aria-hidden="true" />
                <span>Active Session</span>
              </Badge>
              <span className="text-xs font-medium text-muted-foreground">
                {formatTime12h(activeSession.startTime)} – {formatTime12h(activeSession.endTime)}
              </span>
              <Badge variant="outline" className="font-mono tabular-nums">
                <Timer className="h-3 w-3 text-primary" aria-hidden="true" />
                <span>
                  {countdown.isOvertime
                    ? `+${countdown.formattedOvertime} overtime`
                    : `${countdown.formattedRemaining} left`}
                </span>
              </Badge>
              <Badge variant="outline">
                {formatMinutesLabel(elapsedMinutes)} /{" "}
                {formatMinutesLabel(activeSession.plannedMinutes)}
              </Badge>
            </div>

            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              {activeSession.session?.subject || activeSession.title}
            </h2>

            {(activeSession.session?.learning_target ||
              activeSession.session?.learning_resources) && (
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {activeSession.session.learning_target && (
                  <span className="inline-flex items-center gap-1.5">
                    <Target className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    <span>{activeSession.session.learning_target}</span>
                  </span>
                )}
                {activeSession.session.learning_resources && (
                  <span className="inline-flex items-center gap-1.5">
                    <BookMarked className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                    <span>{activeSession.session.learning_resources}</span>
                  </span>
                )}
              </div>
            )}

            <div className="pt-1">
              <div
                role="progressbar"
                aria-valuenow={progressPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Active session progress"
                className="h-2 w-full overflow-hidden rounded-full bg-secondary"
              >
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {onOpenFullScreen && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => onOpenFullScreen(activeSession)}
                aria-label={`Full screen countdown for active session ${activeSession.title}`}
              >
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
                <span>Full Screen</span>
              </Button>
            )}
            <Button
              size="sm"
              onClick={() => void onTransition(activeSession, "done")}
              disabled={isMutating}
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Finish</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void onTransition(activeSession, "partial")}
              disabled={isMutating}
            >
              <Pause className="h-4 w-4" aria-hidden="true" />
              <span>Partial</span>
            </Button>
            {showDetailsLink && (
              <Button asChild size="sm" variant="ghost">
                <Link to="/today">
                  <span>Details</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            )}
          </div>
        </div>
      </section>
    );
  }

  if (showNextPending && nextPendingBlock) {
    return (
      <section
        aria-label="Next planned study session"
        className="rounded-xl border border-border bg-card p-5 shadow-2xs"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="violet">Up Next</Badge>
              <span className="text-xs font-medium text-muted-foreground">
                {formatTime12h(nextPendingBlock.startTime)} –{" "}
                {formatTime12h(nextPendingBlock.endTime)} (
                {formatMinutesLabel(nextPendingBlock.plannedMinutes)})
              </span>
            </div>
            <h2 className="truncate text-base font-semibold tracking-tight text-foreground">
              {nextPendingBlock.session?.subject || nextPendingBlock.title}
            </h2>
            {nextPendingBlock.session?.learning_target && (
              <p className="truncate text-xs text-muted-foreground">
                Target: {nextPendingBlock.session.learning_target}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenFullScreen && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => onOpenFullScreen(nextPendingBlock)}
                aria-label={`Full screen countdown for next session ${nextPendingBlock.title}`}
              >
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
                <span>Full Screen</span>
              </Button>
            )}
            <Button
              size="sm"
              onClick={() => void onTransition(nextPendingBlock, "in_progress")}
              disabled={isMutating}
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>Start {formatTime12h(nextPendingBlock.startTime)} Block</span>
            </Button>
          </div>
        </div>
      </section>
    );
  }

  if (totalStudyBlocks > 0 && completedCount === totalStudyBlocks) {
    return (
      <section
        aria-label="Daily study complete"
        className="rounded-xl border border-primary/30 bg-primary/10 px-5 py-4"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-foreground">
              All {totalStudyBlocks} planned study blocks completed
            </p>
            <p className="text-xs text-muted-foreground">
              Capture key takeaways in your Learning Journal or schedule a revision task.
            </p>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link to="/journal?new=1">Add Learning Note</Link>
          </Button>
        </div>
      </section>
    );
  }

  return null;
}
