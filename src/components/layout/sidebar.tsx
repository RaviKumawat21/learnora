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
        "flex h-full flex-col border-r border-border bg-card transition-[width] duration-150",
        collapsed ? "w-[4.5rem]" : "w-64",
        className,
      )}
    >
      <div
        className={cn(
          "flex h-16 items-center border-b border-border px-4",
          collapsed ? "justify-center" : "justify-between",
        )}
      >
        <NavLink
          to="/"
          onClick={onNavigate}
          className="flex min-h-11 items-center gap-2.5 rounded-lg text-foreground no-underline"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </span>
          {!collapsed && (
            <span className="flex flex-col leading-tight">
              <span className="text-sm font-semibold tracking-tight">LearnFlow</span>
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

      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-4">
        <p
          className={cn(
            "mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground",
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
                    "group relative flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150",
                    collapsed && "justify-center px-0",
                    isActive
                      ? "bg-primary/15 text-foreground shadow-2xs ring-1 ring-primary/30"
                      : "text-muted-foreground hover:bg-secondary/80 hover:text-foreground",
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && !collapsed && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-primary"
                      />
                    )}
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0 transition-colors",
                        isActive
                          ? "text-primary"
                          : "text-muted-foreground group-hover:text-foreground",
                      )}
                      aria-hidden="true"
                    />
                    {!collapsed && <span className="truncate">{label}</span>}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {onToggleCollapse && collapsed && (
        <div className="border-t border-border p-3 flex justify-center">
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
        <div className="border-t border-border p-3.5">
          <div className="flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-secondary/60 px-3 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/20 text-xs font-semibold text-primary"
              >
                {displayName.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-foreground">{displayName}</p>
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
