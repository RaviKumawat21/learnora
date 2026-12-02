import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export type StatTone = "primary" | "sky" | "emerald" | "violet" | "amber" | "rose";

const TONE_STYLES: Record<StatTone, { icon: string; glow: string; bar: string }> = {
  primary: {
    icon: "bg-primary/12 text-primary ring-primary/20",
    glow: "bg-primary/20",
    bar: "from-indigo-500 to-violet-500",
  },
  sky: {
    icon: "bg-sky-500/12 text-sky-600 ring-sky-500/20 dark:text-sky-400",
    glow: "bg-sky-500/20",
    bar: "from-sky-500 to-cyan-400",
  },
  emerald: {
    icon: "bg-emerald-500/12 text-emerald-600 ring-emerald-500/20 dark:text-emerald-400",
    glow: "bg-emerald-500/20",
    bar: "from-emerald-500 to-teal-400",
  },
  violet: {
    icon: "bg-violet-500/12 text-violet-600 ring-violet-500/20 dark:text-violet-300",
    glow: "bg-violet-500/20",
    bar: "from-violet-500 to-fuchsia-500",
  },
  amber: {
    icon: "bg-amber-500/12 text-amber-600 ring-amber-500/20 dark:text-amber-400",
    glow: "bg-amber-500/20",
    bar: "from-amber-500 to-orange-400",
  },
  rose: {
    icon: "bg-rose-500/12 text-rose-600 ring-rose-500/20 dark:text-rose-400",
    glow: "bg-rose-500/20",
    bar: "from-rose-500 to-pink-500",
  },
};

interface StatCardProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: LucideIcon;
  tone?: StatTone;
  isLoading?: boolean;
  /** Optional 0–100 value rendered as a slim progress bar under the metric. */
  progressPct?: number | null;
  /** Accessible name for the progress bar; when omitted the bar is decorative. */
  progressLabel?: string;
  size?: "default" | "compact";
  className?: string;
}

/**
 * Compact KPI card with a tinted icon tile, large metric, supporting hint, and optional progress bar.
 */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "primary",
  isLoading = false,
  progressPct,
  progressLabel,
  size = "default",
  className,
}: StatCardProps) {
  const styles = TONE_STYLES[tone];
  const compact = size === "compact";

  return (
    <article
      className={cn(
        "surface surface-hover group relative overflow-hidden",
        compact ? "p-3.5 sm:p-4" : "p-4 sm:p-5",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-60 blur-2xl transition-opacity duration-300 group-hover:opacity-100",
          styles.glow,
        )}
      />
      <div className="relative flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <span
          className={cn(
            "flex shrink-0 items-center justify-center rounded-xl ring-1 ring-inset",
            compact ? "h-8 w-8" : "h-9 w-9",
            styles.icon,
          )}
        >
          <Icon className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} aria-hidden="true" />
        </span>
      </div>

      <div className="relative">
        {isLoading ? (
          <Skeleton className={cn("h-7 w-24", compact ? "mt-1.5" : "mt-2")} />
        ) : (
          <div
            className={cn(
              "font-display font-bold tracking-tight text-foreground tabular-nums",
              compact ? "mt-1 text-lg sm:text-xl" : "mt-1.5 text-2xl sm:text-[1.7rem]",
            )}
          >
            {value}
          </div>
        )}

        {typeof progressPct === "number" && (
          <div
            {...(progressLabel
              ? {
                  role: "progressbar",
                  "aria-label": progressLabel,
                  "aria-valuenow": progressPct,
                  "aria-valuemin": 0,
                  "aria-valuemax": 100,
                }
              : { "aria-hidden": true })}
            className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-secondary"
          >
            <div
              className={cn(
                "h-full rounded-full bg-gradient-to-r transition-[width] duration-700 ease-out",
                styles.bar,
              )}
              style={{ width: `${Math.max(0, Math.min(100, progressPct))}%` }}
            />
          </div>
        )}

        {hint && (
          <p
            className={cn("text-muted-foreground", compact ? "mt-1 text-[11px]" : "mt-1.5 text-xs")}
          >
            {hint}
          </p>
        )}
      </div>
    </article>
  );
}
