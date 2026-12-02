import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface PageHeaderProps {
  title: string;
  description: string;
  badgeText?: string;
  icon?: LucideIcon;
  actions?: ReactNode;
}

/**
 * Consistent hero-style page header matching the dark-navy Dashboard visual language.
 */
export function PageHeader({
  title,
  description,
  badgeText,
  icon: Icon,
  actions,
}: PageHeaderProps) {
  return (
    <section className="rounded-2xl border border-border bg-gradient-to-br from-card via-card to-primary/10 p-5 shadow-xs sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-start gap-3.5">
          {Icon && (
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/25">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</h1>
              {badgeText && <Badge variant="violet">{badgeText}</Badge>}
            </div>
            <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>
          </div>
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </section>
  );
}

interface FeatureScaffoldCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  plannedPhase: string;
  items: readonly string[];
}

/**
 * Clean modular overview block for Phase 1 route shells before backend data is connected.
 */
export function FeatureScaffoldSection({
  icon: Icon,
  title,
  description,
  plannedPhase,
  items,
}: FeatureScaffoldCardProps) {
  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-2xs">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold tracking-tight">{title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          </div>
        </div>
        <Badge variant="violet" className="self-start">
          {plannedPhase}
        </Badge>
      </div>

      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {items.map((item) => (
          <li
            key={item}
            className="flex items-center gap-2 rounded-lg border border-border/70 bg-background/60 px-3 py-2 text-sm text-foreground"
          >
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
