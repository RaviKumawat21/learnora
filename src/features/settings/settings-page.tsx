import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Clock,
  Globe,
  LogOut,
  Monitor,
  Moon,
  Palette,
  Settings as SettingsIcon,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { PageHeader } from "@/components/feedback/page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/use-auth";
import { type ThemePreference, useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";

const THEME_MODES: readonly {
  value: ThemePreference;
  label: string;
  description: string;
  icon: typeof Sun;
  swatchClass: string;
}[] = [
  {
    value: "light",
    label: "Light",
    description: "Clean high-contrast daytime palette",
    icon: Sun,
    swatchClass: "bg-slate-100 text-slate-900 border-slate-300",
  },
  {
    value: "dark",
    label: "Dark",
    description: "Deep-navy low-glare palette for study",
    icon: Moon,
    swatchClass: "bg-[#070b17] text-indigo-300 border-indigo-500/40",
  },
  {
    value: "system",
    label: "System",
    description: "Follows your OS appearance setting",
    icon: Monitor,
    swatchClass:
      "bg-gradient-to-br from-slate-100 via-slate-400 to-[#070b17] text-white border-border",
  },
];

export default function SettingsPage() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const { user, profile, signOut } = useAuth();
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const displayName = profile?.full_name?.trim() || "LearnFlow Member";
  const initial = displayName.charAt(0).toUpperCase();
  const activeTimezone = profile?.timezone ?? "Asia/Kolkata";

  async function handleSignOut() {
    setSignOutError(null);
    setIsSigningOut(true);
    const result = await signOut();
    if (result.error) {
      setSignOutError(result.error);
      setIsSigningOut(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        icon={SettingsIcon}
        title="Settings"
        description="Manage appearance, timezone summary, and account session security."
      />

      {/* Profile Overview */}
      <section
        aria-labelledby="profile-heading"
        className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-base font-semibold text-primary ring-1 ring-primary/25">
              {initial}
            </span>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="profile-heading"
                  className="truncate text-base font-semibold tracking-tight"
                >
                  {displayName}
                </h2>
                <Badge variant="violet">Active Workspace</Badge>
              </div>
              {user?.email && (
                <p className="truncate text-xs text-muted-foreground">{user.email}</p>
              )}
              <div className="flex flex-wrap items-center gap-3 pt-0.5 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                  <span>
                    Timezone: <span className="font-medium text-foreground">{activeTimezone}</span>
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>Synced with daily timetable</span>
                </span>
              </div>
            </div>
          </div>

          <Button asChild variant="outline" size="sm" className="self-start sm:self-center">
            <Link to="/schedule">
              <span>Edit Timezone in Schedule</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Appearance */}
      <section
        aria-labelledby="appearance-heading"
        className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6"
      >
        <div className="mb-4 flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <Palette className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 id="appearance-heading" className="text-base font-semibold tracking-tight">
              Appearance
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Current active theme:{" "}
              <span className="font-medium capitalize text-foreground">{resolvedTheme}</span> (
              {theme} mode)
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Theme preference">
          {THEME_MODES.map(({ value, label, description, icon: Icon, swatchClass }) => {
            const selected = theme === value;
            return (
              <Button
                key={value}
                type="button"
                variant={selected ? "default" : "outline"}
                onClick={() => setTheme(value)}
                role="radio"
                aria-checked={selected}
                className={cn(
                  "h-auto flex-col items-start gap-2.5 rounded-xl p-4 text-left whitespace-normal transition-all",
                  selected && "ring-2 ring-primary/40",
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{label}</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn("h-4 w-7 rounded-md border", swatchClass)}
                  />
                </div>
                <span
                  className={
                    selected
                      ? "text-xs text-primary-foreground/85"
                      : "text-xs text-muted-foreground"
                  }
                >
                  {description}
                </span>
              </Button>
            );
          })}
        </div>
      </section>

      {/* Account & Security */}
      <section
        aria-labelledby="account-heading"
        className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2 id="account-heading" className="text-base font-semibold tracking-tight">
                Account &amp; Session
              </h2>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Your sessions, learning notes, doubts, and revisions are protected by per-user
                Row-Level Security and backed up offline while drafting.
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            onClick={() => void handleSignOut()}
            disabled={isSigningOut}
            className="self-start shrink-0 border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>{isSigningOut ? "Signing out..." : "Sign Out"}</span>
          </Button>
        </div>

        {signOutError && (
          <p role="alert" className="mt-3 text-xs text-destructive">
            {signOutError}
          </p>
        )}
      </section>
    </div>
  );
}
