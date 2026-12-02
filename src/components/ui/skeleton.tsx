import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Placeholder loading block matching expected content geometry.
 */
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "animate-shimmer rounded-lg bg-[linear-gradient(90deg,var(--muted)_0%,color-mix(in_oklab,var(--muted)_50%,var(--card))_50%,var(--muted)_100%)] bg-[length:200%_100%]",
        className,
      )}
      {...props}
    />
  );
}
