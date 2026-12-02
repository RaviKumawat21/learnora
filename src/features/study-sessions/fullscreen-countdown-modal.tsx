import { useEffect, useRef, useState } from "react";
import {
  BookMarked,
  Check,
  Clock,
  ExternalLink,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Target,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SessionStatusBadge } from "@/features/study-sessions/session-status-badge";
import type { DailyPlanItem } from "@/features/study-sessions/sessions-api";
import { computeCountdownSnapshot, formatMinutesLabel, formatTime12h } from "@/lib/date/local-date";
import { extractSafeHttpUrl } from "@/lib/url";
import { cn } from "@/lib/utils";
import type { SessionStatus } from "@/types/database";

interface FullScreenCountdownModalProps {
  item: DailyPlanItem | null;
  isMutating: boolean;
  onClose: () => void;
  onTransition: (item: DailyPlanItem, nextStatus: SessionStatus) => Promise<void>;
}

const RING_RADIUS = 112;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/**
 * Full-screen distraction-free study countdown overlay with live second-by-second timer,
 * circular progress ring, browser fullscreen toggle, and session transition controls.
 */
export function FullScreenCountdownModal({
  item,
  isMutating,
  onClose,
  onTransition,
}: FullScreenCountdownModalProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [isBrowserFullscreen, setIsBrowserFullscreen] = useState(false);

  const isOpen = Boolean(item);
  const isRunning = item?.status === "in_progress";

  useEffect(() => {
    if (!isOpen || !isRunning) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, isRunning]);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !document.fullscreenElement) {
        onClose();
      }
    }

    function handleFullscreenChange() {
      setIsBrowserFullscreen(Boolean(document.fullscreenElement));
    }

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      if (document.fullscreenElement && typeof document.exitFullscreen === "function") {
        void document.exitFullscreen().catch(() => {});
      }
    };
  }, [isOpen, onClose]);

  if (!item) return null;

  const countdown = computeCountdownSnapshot({
    plannedMinutes: item.plannedMinutes,
    actualMinutes: item.actualMinutes,
    startedAt: item.session?.started_at,
    endedAt: item.session?.ended_at,
    status: item.status,
    nowMs,
  });

  const ringOffset = RING_CIRCUMFERENCE * (1 - countdown.progressPct / 100);
  const target = item.session?.learning_target?.trim() ?? "";
  const resources = item.session?.learning_resources?.trim() ?? "";
  const safeResourceUrl = extractSafeHttpUrl(resources);
  const canUseFullscreen =
    typeof document !== "undefined" &&
    typeof document.documentElement?.requestFullscreen === "function";

  async function toggleBrowserFullscreen() {
    try {
      if (document.fullscreenElement) {
        if (typeof document.exitFullscreen === "function") {
          await document.exitFullscreen();
        }
        return;
      }
      const targetEl = containerRef.current ?? document.documentElement;
      if (typeof targetEl.requestFullscreen === "function") {
        await targetEl.requestFullscreen();
      }
    } catch {
      // Native fullscreen may be blocked or unsupported in embedded environments.
    }
  }

  async function handleTransitionAndSync(nextStatus: SessionStatus) {
    if (!item) return;
    setNowMs(Date.now());
    await onTransition(item, nextStatus);
    if (nextStatus === "done") {
      if (document.fullscreenElement && typeof document.exitFullscreen === "function") {
        await document.exitFullscreen().catch(() => {});
      }
      onClose();
    }
  }

  async function handleClose() {
    if (document.fullscreenElement && typeof document.exitFullscreen === "function") {
      await document.exitFullscreen().catch(() => {});
    }
    onClose();
  }

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="fullscreen-countdown-title"
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto bg-[#050814] text-slate-100"
    >
      {/* Subtle deep-navy ambient radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(99,102,241,0.18),transparent_60%),radial-gradient(circle_at_80%_80%,rgba(124,58,237,0.12),transparent_55%)]"
      />

      {/* Top Bar */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#070b17]/80 px-4 py-3.5 backdrop-blur-md sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="default">
            <Clock className="h-3 w-3" aria-hidden="true" />
            <span>Focus Countdown</span>
          </Badge>
          <span className="text-xs font-medium text-slate-300">
            {formatTime12h(item.startTime)} – {formatTime12h(item.endTime)}
          </span>
          <SessionStatusBadge status={item.status} />
        </div>

        <div className="flex items-center gap-2">
          {canUseFullscreen && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void toggleBrowserFullscreen()}
              aria-pressed={isBrowserFullscreen}
              className="border-white/15 bg-white/5 text-slate-100 hover:bg-white/10 hover:text-white"
            >
              {isBrowserFullscreen ? (
                <>
                  <Minimize2 className="h-4 w-4" aria-hidden="true" />
                  <span>Exit Browser Fullscreen</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-4 w-4" aria-hidden="true" />
                  <span>Browser Fullscreen</span>
                </>
              )}
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => void handleClose()}
            aria-label="Close full screen countdown"
            className="text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span>Close</span>
          </Button>
        </div>
      </header>

      {/* Center Stage */}
      <main className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-8 text-center">
        <div className="space-y-1.5">
          <h1
            id="fullscreen-countdown-title"
            className="text-2xl font-semibold tracking-tight text-white sm:text-3xl"
          >
            {item.session?.subject || item.title}
          </h1>
          {item.session?.topic && <p className="text-sm text-slate-300">{item.session.topic}</p>}
        </div>

        {/* Circular SVG Ring + Giant Tabular Clock */}
        <div className="relative my-8 flex h-64 w-64 items-center justify-center sm:h-72 sm:w-72">
          <svg viewBox="0 0 260 260" className="h-full w-full -rotate-90" aria-hidden="true">
            <circle
              cx="130"
              cy="130"
              r={RING_RADIUS}
              fill="none"
              stroke="rgba(148, 163, 184, 0.16)"
              strokeWidth="10"
            />
            <circle
              cx="130"
              cy="130"
              r={RING_RADIUS}
              fill="none"
              stroke={countdown.isOvertime ? "#34d399" : "#6366f1"}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={ringOffset}
              className="transition-all duration-500 ease-out"
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center px-4">
            <span
              className={cn(
                "text-xs font-semibold uppercase tracking-widest",
                countdown.isOvertime ? "text-emerald-400" : "text-indigo-300",
              )}
            >
              {item.status === "done"
                ? "Completed"
                : item.status === "partial"
                  ? "Paused"
                  : countdown.isOvertime
                    ? "Overtime"
                    : isRunning
                      ? "Time Remaining"
                      : "Planned Duration"}
            </span>
            <p
              aria-live="off"
              className="mt-1 font-mono text-4xl font-semibold tracking-tight text-white tabular-nums sm:text-5xl"
            >
              {countdown.isOvertime
                ? `+${countdown.formattedOvertime}`
                : countdown.formattedRemaining}
            </p>
            <span className="mt-2 text-xs text-slate-400 tabular-nums">
              Elapsed {countdown.formattedElapsed} / {formatMinutesLabel(item.plannedMinutes)}
            </span>
          </div>
        </div>

        {/* Target & Learning Resources Strip */}
        {(target || resources) && (
          <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-white/5 p-4 text-left backdrop-blur-xs space-y-2">
            {target && (
              <div className="flex items-start gap-2.5 text-sm">
                <Target className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" aria-hidden="true" />
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Target to Learn
                  </p>
                  <p className="text-slate-100">{target}</p>
                </div>
              </div>
            )}
            {resources && (
              <div className="flex items-start gap-2.5 text-sm">
                <BookMarked className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Learning Resources
                  </p>
                  {safeResourceUrl ? (
                    <a
                      href={safeResourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 break-all text-sky-300 hover:underline"
                    >
                      <span>{resources}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  ) : (
                    <p className="text-slate-100">{resources}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Bottom Controls */}
      <footer className="relative z-10 border-t border-white/10 bg-[#070b17]/80 px-4 py-4 backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-lg flex-wrap items-center justify-center gap-3">
          {!isRunning ? (
            <Button
              size="lg"
              onClick={() => void handleTransitionAndSync("in_progress")}
              disabled={isMutating}
              className="min-h-12 min-w-44"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>{item.status === "partial" ? "Resume Countdown" : "Start Countdown"}</span>
            </Button>
          ) : (
            <>
              <Button
                size="lg"
                variant="outline"
                onClick={() => void handleTransitionAndSync("partial")}
                disabled={isMutating}
                className="min-h-12 border-white/15 bg-white/5 text-white hover:bg-white/10"
              >
                <Pause className="h-4 w-4" aria-hidden="true" />
                <span>Pause</span>
              </Button>
              <Button
                size="lg"
                onClick={() => void handleTransitionAndSync("done")}
                disabled={isMutating}
                className="min-h-12 min-w-40"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Finish Session</span>
              </Button>
            </>
          )}
        </div>
      </footer>
    </div>
  );
}
