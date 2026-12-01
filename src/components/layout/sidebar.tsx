import { NavLink } from "react-router-dom";
import { GraduationCap, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { NAV_ITEMS } from "@/components/layout/navigation-config";
import { Button } from "@/components/ui/button";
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
                    "flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    collapsed && "justify-center px-0",
                    isActive
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed && <span className="truncate">{label}</span>}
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
        <div className="border-t border-border p-4">
          <div className="rounded-lg bg-secondary/70 px-3 py-2.5">
            <p className="text-xs font-medium text-foreground">Phase 1 · Foundation</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Responsive shell ready. Supabase sync starts in Phase 2.
            </p>
          </div>
        </div>
      )}
    </aside>
  );
}
