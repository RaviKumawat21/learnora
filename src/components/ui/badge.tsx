import * as React from "react";
import { type VariantProps, cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap transition-colors",
  {
    variants: {
      variant: {
        default: "border-primary/15 bg-accent text-accent-foreground",
        secondary: "border-border bg-secondary text-secondary-foreground",
        violet: "border-violet-500/15 bg-violet-soft text-violet-soft-foreground",
        outline: "border-border bg-card/60 text-muted-foreground",
        success: "border-success/20 bg-success-soft text-success-soft-foreground",
        warning: "border-warning/20 bg-warning-soft text-warning-soft-foreground",
        info: "border-info/20 bg-info-soft text-info-soft-foreground",
        destructive: "border-destructive/20 bg-destructive/10 text-destructive",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

/**
 * Compact semantic status or category label.
 */
export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
