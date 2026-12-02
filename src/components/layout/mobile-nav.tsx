import { useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { LogOut, MoreHorizontal, Plus } from "lucide-react";
import {
  MOBILE_MORE_NAV_ITEMS,
  MOBILE_PRIMARY_NAV_ITEMS,
} from "@/components/layout/navigation-config";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/features/auth/use-auth";
import { cn } from "@/lib/utils";

interface MobileNavProps {
  onOpenQuickAdd: () => void;
}

/**
 * Mobile bottom navigation bar with Home, Today, Journal, Revision, More, and thumb-friendly Add CTA.
 */
export function MobileNav({ onOpenQuickAdd }: MobileNavProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const { signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isMoreRouteActive = MOBILE_MORE_NAV_ITEMS.some((item) => item.to === location.pathname);

  function handleMoreNavigate(path: string) {
    setMoreOpen(false);
    navigate(path);
  }

  return (
    <>
      <button
        type="button"
        onClick={onOpenQuickAdd}
        aria-label="Add study record"
        className="fixed right-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-40 inline-flex h-12 items-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-primary-foreground shadow-glow ring-1 ring-inset ring-white/20 transition-transform active:scale-95 md:hidden cursor-pointer"
      >
        <Plus className="h-5 w-5" aria-hidden="true" />
        <span>Add</span>
      </button>

      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 rounded-2xl border border-border/80 bg-card/80 shadow-lg backdrop-blur-xl md:hidden"
      >
        <ul className="grid grid-cols-5 items-stretch p-1">
          {MOBILE_PRIMARY_NAV_ITEMS.map(({ id, shortLabel, to, icon: Icon }) => (
            <li key={id} className="min-w-0">
              <NavLink
                to={to}
                end={to === "/"}
                className={({ isActive }) =>
                  cn(
                    "relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[11px] font-medium transition-colors",
                    isActive
                      ? "bg-primary/10 text-primary font-semibold"
                      : "text-muted-foreground hover:text-foreground",
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute top-0 h-0.5 w-6 rounded-full bg-brand"
                      />
                    )}
                    <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span className="truncate max-w-full">{shortLabel}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}

          <li className="min-w-0">
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-expanded={moreOpen}
              aria-haspopup="dialog"
              className={cn(
                "flex min-h-14 w-full flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[11px] font-medium transition-colors cursor-pointer",
                isMoreRouteActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <MoreHorizontal className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="truncate max-w-full">More</span>
            </button>
          </li>
        </ul>
      </nav>

      <Dialog open={moreOpen} onOpenChange={setMoreOpen}>
        <DialogContent position="bottom">
          <DialogHeader>
            <DialogTitle>More Pages</DialogTitle>
            <DialogDescription>Secondary modules and workspace preferences</DialogDescription>
          </DialogHeader>

          <div className="mt-4 grid gap-2">
            {MOBILE_MORE_NAV_ITEMS.map(({ id, label, description, to, icon: Icon }) => {
              const active = location.pathname === to;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleMoreNavigate(to)}
                  className={cn(
                    "flex min-h-13 w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition-colors cursor-pointer",
                    active
                      ? "border-primary/30 bg-accent text-accent-foreground"
                      : "border-border bg-card text-foreground hover:bg-secondary",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                      active ? "bg-brand text-primary-foreground shadow-glow" : "bg-secondary",
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{label}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {description}
                    </span>
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setMoreOpen(false);
                void signOut();
              }}
              className="mt-2 flex min-h-12 w-full items-center gap-3 rounded-2xl border border-destructive/25 bg-destructive/5 px-3 py-2.5 text-left text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 cursor-pointer"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-destructive/10">
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>Sign Out</span>
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
