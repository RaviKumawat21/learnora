import { Navigate, Outlet, useLocation } from "react-router-dom";
import { RouteFallback } from "@/components/feedback/route-fallback";
import { useAuth } from "@/features/auth/use-auth";

/**
 * Guards authenticated routes. Redirects unauthenticated visitors to `/auth`.
 */
export function ProtectedRoute() {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl p-6">
        <RouteFallback />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}

/**
 * Prevents signed-in users from staying on the `/auth` page.
 */
export function PublicOnlyRoute() {
  const { user, isLoading } = useAuth();
  const location = useLocation();
  const redirectState = location.state as { from?: string } | null;

  if (isLoading) {
    return (
      <div className="mx-auto max-w-md p-6">
        <RouteFallback />
      </div>
    );
  }

  if (user) {
    const target = redirectState?.from && redirectState.from !== "/auth" ? redirectState.from : "/";
    return <Navigate to={target} replace />;
  }

  return <Outlet />;
}
