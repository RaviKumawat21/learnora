import { NavLink } from "react-router-dom";
import { GraduationCap, LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { NAV_ITEMS } from "@/components/layout/navigation-config";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/use-auth";
import { cn } from "@/lib/utils";

interface SidebarProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
  className?: string;
}

/**
 * Primary desktop and tablet navigation sidebar.
 */
export function Sidebar({
  collapsed = false,
  onToggleCollapse,
  onNavigate,
  className,
}: SidebarProps) {
  const { user, profile, signOut } = useAuth();
  const displayName = profile?.full_name?.trim() || user?.email || "Account";

  return (
    <aside
      aria-label="Primary sidebar navigation"
      className={cn(
        "flex h-full flex-col border-r border-border bg-card/75 transition-[width] duration-200",
        collapsed ? "w-[4.5rem]" : "w-64",
        className,
      )}
    >
      <div
        className={cn(
          "flex h-16 items-center px-4",
          collapsed ? "justify-center" : "justify-between",
        )}
      >
        <NavLink
          to="/"
          onClick={onNavigate}
          className="flex min-h-11 items-center gap-2.5 rounded-lg text-foreground no-underline"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand text-primary-foreground shadow-glow ring-1 ring-inset ring-white/20">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </span>
          {!collapsed && (
            <span className="flex flex-col leading-tight">
              <span className="font-display text-[15px] font-bold tracking-tight">LearnFlow</span>
              <span className="text-[11px] text-muted-foreground">Study Tracker</span>
            </span>
          )}
        </NavLink>

        {onToggleCollapse && !collapsed && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="hidden lg:inline-flex"
          >
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          </Button>
        )}
      </div>

      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-3">
        <p
          className={cn(
            "mb-2 px-3 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/80",
            collapsed && "sr-only",
          )}
        >
          Workspace
        </p>
        <ul className="space-y-1">
          {NAV_ITEMS.map(({ id, label, to, icon: Icon }) => (
            <li key={id}>
              <NavLink
                to={to}
                end={to === "/"}
                onClick={onNavigate}
                title={collapsed ? label : undefined}
                className={({ isActive }) =>
                  cn(
                    "group relative flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-200",
                    collapsed && "justify-center px-0",
                    isActive
                      ? "bg-gradient-to-r from-primary/15 via-primary/8 to-transparent text-foreground ring-1 ring-inset ring-primary/20"
                      : "text-muted-foreground hover:bg-secondary/80 hover:text-foreground",
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && !collapsed && (
                      <span
                        aria-hidden="true"
                        className="absolute -left-3 top-2.5 bottom-2.5 w-1 rounded-r-full bg-brand"
                      />
                    )}
                    <span
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-all duration-200",
                        isActive
                          ? "bg-brand text-primary-foreground shadow-glow"
                          : "text-muted-foreground group-hover:bg-card group-hover:text-foreground group-hover:shadow-2xs",
                      )}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    {!collapsed && <span className="truncate">{label}</span>}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {onToggleCollapse && collapsed && (
        <div className="flex justify-center p-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            title="Expand sidebar"
          >
            <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      )}

      {!collapsed && (
        <div className="p-3">
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-card px-3 py-2.5 shadow-2xs">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-primary-foreground ring-2 ring-card"
              >
                {displayName.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-foreground">{displayName}</p>
                {user?.email && (
                  <p className="truncate text-[11px] text-muted-foreground">{user.email}</p>
                )}
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => void signOut()}
              aria-label="Sign out"
              title="Sign out"
              className="h-9 w-9 shrink-0"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </aside>
  );
}
