import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Placeholder loading block matching expected content geometry.
 */
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("animate-pulse rounded-lg bg-muted", className)} {...props} />;
}
