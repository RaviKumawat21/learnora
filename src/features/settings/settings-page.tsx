import { Monitor, Moon, ShieldCheck, Sun } from "lucide-react";
import { PageHeader } from "@/components/feedback/page-shell";
import { Button } from "@/components/ui/button";
import { type ThemePreference, useTheme } from "@/hooks/use-theme";

const THEME_MODES: readonly {
  value: ThemePreference;
  label: string;
  description: string;
  icon: typeof Sun;
}[] = [
  {
    value: "light",
    label: "Light",
    description: "Clean high-contrast daytime palette",
    icon: Sun,
  },
  {
    value: "dark",
    label: "Dark",
    description: "Low-glare palette for evening study",
    icon: Moon,
  },
  {
    value: "system",
    label: "System",
    description: "Follows your OS appearance setting",
    icon: Monitor,
  },
];

export default function SettingsPage() {
  const { theme, resolvedTheme, setTheme } = useTheme();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Manage appearance, timezone, account security, and data export preferences."
        badgeText="Phase 1 Active"
      />

      <section
        aria-labelledby="appearance-heading"
        className="rounded-xl border border-border bg-card p-5 shadow-2xs"
      >
        <div className="mb-4">
          <h2 id="appearance-heading" className="text-base font-semibold tracking-tight">
            Appearance
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Current active theme:{" "}
            <span className="font-medium text-foreground">{resolvedTheme}</span> ({theme} mode)
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Theme preference">
          {THEME_MODES.map(({ value, label, description, icon: Icon }) => {
            const selected = theme === value;
            return (
              <Button
                key={value}
                type="button"
                variant={selected ? "default" : "outline"}
                onClick={() => setTheme(value)}
                role="radio"
                aria-checked={selected}
                className="h-auto flex-col items-start gap-1.5 p-4 text-left whitespace-normal"
              >
                <span className="flex items-center gap-2 text-sm font-medium">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{label}</span>
                </span>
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

      <section className="rounded-xl border border-border bg-card p-5 shadow-2xs">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold tracking-tight">
              Account, Timezone &amp; Data Export
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Profile timezone configuration (`Asia/Kolkata` or any IANA zone), Supabase Auth
              session management, and JSON/CSV data export will be connected in Phases 2 and 7.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
