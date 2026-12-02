import { Skeleton } from "@/components/ui/skeleton";

/**
 * Lightweight route-level loading skeleton used with React.Suspense for lazy routes.
 */
export function RouteFallback() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading page content">
      <Skeleton className="h-28 w-full rounded-2xl" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-28 w-full rounded-2xl" />
      </div>
      <Skeleton className="h-56 w-full rounded-2xl" />
    </div>
  );
}
