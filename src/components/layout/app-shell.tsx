import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { GraduationCap, Menu, Plus } from "lucide-react";
import { PwaUpdateBanner } from "@/components/feedback/pwa-update-banner";
import { SyncStatusBanner } from "@/components/feedback/sync-status-banner";
import { MobileNav } from "@/components/layout/mobile-nav";
import { NAV_ITEMS } from "@/components/layout/navigation-config";
import { QuickAddDialog } from "@/components/layout/quick-add-dialog";
import { Sidebar } from "@/components/layout/sidebar";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * Responsive application shell with persistent desktop sidebar, collapsible tablet drawer,
 * and mobile bottom navigation.
 */
export function AppShell() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [tabletMenuOpen, setTabletMenuOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const location = useLocation();

  const currentNav = NAV_ITEMS.find((item) => item.to === location.pathname) ?? NAV_ITEMS[0];

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        Skip to main content
      </a>

      {/* Persistent Desktop Sidebar (>=1024px) */}
      <div className="hidden lg:block lg:shrink-0">
        <div className="sticky top-0 h-screen">
          <Sidebar
            collapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
          />
        </div>
      </div>

      {/* Tablet Navigation Drawer (768px - 1023px) */}
      <Dialog open={tabletMenuOpen} onOpenChange={setTabletMenuOpen}>
        <DialogContent
          position="center"
          className="left-0 top-0 h-full max-h-none max-w-[17rem] translate-x-0 translate-y-0 rounded-none rounded-r-2xl border-r p-0 data-[state=open]:animate-slide-in-left"
        >
          <DialogHeader className="sr-only">
            <DialogTitle>Navigation menu</DialogTitle>
            <DialogDescription>Navigate between LearnFlow modules</DialogDescription>
          </DialogHeader>
          <Sidebar onNavigate={() => setTabletMenuOpen(false)} className="w-full border-r-0" />
        </DialogContent>
      </Dialog>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border/70 bg-background/70 px-4 backdrop-blur-xl supports-[backdrop-filter]:bg-background/55 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {/* Tablet sidebar trigger */}
            <Button
              variant="outline"
              size="icon"
              onClick={() => setTabletMenuOpen(true)}
              aria-label="Open navigation menu"
              className="hidden md:inline-flex lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </Button>

            {/* Mobile brand mark */}
            <div className="flex items-center gap-2 md:hidden">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand text-primary-foreground shadow-glow ring-1 ring-inset ring-white/20">
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>

            <div className="min-w-0">
              <p className="truncate font-display text-[15px] font-bold tracking-tight sm:text-base">
                {currentNav.label}
              </p>
              <p className="hidden truncate text-xs text-muted-foreground sm:block">
                {currentNav.description}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              size="sm"
              onClick={() => setQuickAddOpen(true)}
              className="hidden md:inline-flex min-h-10 rounded-xl px-3.5 text-[13px]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Quick Add</span>
            </Button>
            <ThemeToggle />
          </div>
        </header>

        {/* Main View */}
        <main
          id="main-content"
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 pb-[calc(6.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-6 md:pb-10"
        >
          <PwaUpdateBanner />
          <SyncStatusBanner />
          <div key={location.pathname} className="animate-fade-in-up">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile Bottom Bar + Thumb Add CTA (<768px) */}
      <MobileNav onOpenQuickAdd={() => setQuickAddOpen(true)} />

      {/* Shared Quick Add Dialog */}
      <QuickAddDialog open={quickAddOpen} onOpenChange={setQuickAddOpen} />
    </div>
  );
}
