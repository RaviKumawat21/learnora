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
    <section className="surface relative overflow-hidden p-5 sm:p-7">
      <HeroDecor />
      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          {Icon && (
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand text-primary-foreground shadow-glow ring-1 ring-inset ring-white/20">
              <Icon className="h-[22px] w-[22px]" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight sm:text-[1.75rem]">{title}</h1>
              {badgeText && <Badge variant="violet">{badgeText}</Badge>}
            </div>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p>
          </div>
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </section>
  );
}

/**
 * Decorative background for hero panels: soft brand glows over a faint dotted grid.
 */
export function HeroDecor() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <div className="absolute inset-0 bg-dot-grid [mask-image:linear-gradient(to_left,black,transparent_70%)]" />
      <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full bg-primary/20 blur-3xl" />
      <div className="absolute -bottom-28 right-1/4 h-56 w-56 rounded-full bg-violet-500/15 blur-3xl" />
    </div>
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
