import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Globe,
  Loader2,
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
import {
  fetchUserExportData,
  formatStudySessionsCsv,
  triggerTextDownload,
} from "@/features/settings/export-api";
import { type ThemePreference, useTheme } from "@/hooks/use-theme";
import { getLocalDateString } from "@/lib/date/local-date";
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
    swatchClass: "bg-[#f5f6fb] border-slate-200 [--sw-card:#ffffff] [--sw-line:#e3e6ef]",
  },
  {
    value: "dark",
    label: "Dark",
    description: "Deep-navy low-glare palette for study",
    icon: Moon,
    swatchClass: "bg-[#060913] border-slate-700 [--sw-card:#0c1222] [--sw-line:#1a2338]",
  },
  {
    value: "system",
    label: "System",
    description: "Follows your OS appearance setting",
    icon: Monitor,
    swatchClass:
      "bg-[linear-gradient(135deg,#f5f6fb_50%,#060913_50%)] border-slate-400/50 [--sw-card:#8b93a7] [--sw-line:#6b7387]",
  },
];

export default function SettingsPage() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const { user, profile, signOut } = useAuth();
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [exportFormat, setExportFormat] = useState<"json" | "csv" | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);

  const displayName = profile?.full_name?.trim() || "LearnFlow Member";
  const initial = displayName.charAt(0).toUpperCase();
  const activeTimezone = profile?.timezone ?? "Asia/Kolkata";

  async function handleExport(format: "json" | "csv") {
    if (!user?.id) return;
    setExportError(null);
    setExportSuccess(null);
    setExportFormat(format);
    try {
      const payload = await fetchUserExportData(user.id);
      const stamp = getLocalDateString(activeTimezone);
      if (format === "json") {
        triggerTextDownload(
          `learnora-backup-${stamp}.json`,
          JSON.stringify(payload, null, 2),
          "application/json",
        );
        setExportSuccess(
          `Downloaded full backup (${payload.study_sessions.length} sessions, ${payload.learning_notes.length} notes, ${payload.doubts.length} doubts, ${payload.revision_tasks.length} revisions).`,
        );
      } else {
        triggerTextDownload(
          `learnora-study-sessions-${stamp}.csv`,
          formatStudySessionsCsv(payload.study_sessions),
          "text/csv;charset=utf-8",
        );
        setExportSuccess(
          `Downloaded CSV with ${payload.study_sessions.length} study ${payload.study_sessions.length === 1 ? "session" : "sessions"}.`,
        );
      }
    } catch (err) {
      setExportError(err instanceof Error ? err.message : "Failed to export study records.");
    } finally {
      setExportFormat(null);
    }
  }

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
      <section aria-labelledby="profile-heading" className="surface p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand font-display text-xl font-bold text-primary-foreground shadow-glow ring-4 ring-primary/15">
              {initial}
            </span>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="profile-heading" className="truncate text-base font-bold tracking-tight">
                  {displayName}
                </h2>
                <Badge variant="violet">Active Workspace</Badge>
              </div>
              {user?.email && (
                <p className="truncate text-xs text-muted-foreground">{user.email}</p>
              )}
              <div className="flex flex-wrap items-center gap-3 pt-0.5 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Globe
                    className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400"
                    aria-hidden="true"
                  />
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
      <section aria-labelledby="appearance-heading" className="surface p-5 sm:p-6">
        <div className="mb-4 flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary ring-1 ring-inset ring-current/15">
            <Palette className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 id="appearance-heading" className="text-base font-bold tracking-tight">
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
                  "h-auto flex-col items-stretch gap-3 rounded-2xl p-3 text-left whitespace-normal transition-all",
                  selected && "ring-2 ring-primary/40 ring-offset-2 ring-offset-card",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "relative flex h-20 w-full gap-1.5 overflow-hidden rounded-xl border p-2",
                    swatchClass,
                  )}
                >
                  <span className="h-full w-1/4 rounded-md bg-[var(--sw-card)]" />
                  <span className="flex flex-1 flex-col gap-1.5">
                    <span className="h-3 w-3/4 rounded-sm bg-[linear-gradient(90deg,#6366f1,#8b5cf6)]" />
                    <span className="flex flex-1 gap-1.5">
                      <span className="flex-1 rounded-md border border-[var(--sw-line)] bg-[var(--sw-card)]" />
                      <span className="flex-1 rounded-md border border-[var(--sw-line)] bg-[var(--sw-card)]" />
                    </span>
                  </span>
                </span>
                <span className="flex w-full items-center justify-between gap-2 px-1">
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{label}</span>
                  </span>
                </span>
                <span
                  className={cn(
                    "-mt-1 px-1 text-xs",
                    selected ? "text-primary-foreground/85" : "text-muted-foreground",
                  )}
                >
                  {description}
                </span>
              </Button>
            );
          })}
        </div>
      </section>

      {/* Export & Backup */}
      <section aria-labelledby="export-heading" className="surface p-5 sm:p-6 space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400 ring-1 ring-inset ring-current/15">
              <Download className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h2 id="export-heading" className="text-base font-bold tracking-tight">
                Data Export &amp; Backup
              </h2>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Download a portable copy of your schedule slots, study sessions, learning notes,
                doubts, and revision tasks anytime.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleExport("csv")}
              disabled={exportFormat !== null || !user?.id}
            >
              {exportFormat === "csv" ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Export Sessions CSV</span>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => void handleExport("json")}
              disabled={exportFormat !== null || !user?.id}
            >
              {exportFormat === "json" ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Download JSON Backup</span>
            </Button>
          </div>
        </div>

        {exportSuccess && (
          <p
            role="status"
            className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{exportSuccess}</span>
          </p>
        )}

        {exportError && (
          <p role="alert" className="text-xs text-destructive">
            {exportError}
          </p>
        )}
      </section>

      {/* Account & Security */}
      <section aria-labelledby="account-heading" className="surface p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 ring-1 ring-inset ring-current/15">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2 id="account-heading" className="text-base font-bold tracking-tight">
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
