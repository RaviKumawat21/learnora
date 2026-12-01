import { useState } from "react";
import { BookMarked, Check, ExternalLink, Loader2, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { DailyPlanItem } from "@/features/study-sessions/sessions-api";

interface SessionGoalInlineProps {
  item: DailyPlanItem;
  isSaving: boolean;
  onSave: (
    item: DailyPlanItem,
    values: { learning_target: string; learning_resources: string },
  ) => Promise<void>;
}

/**
 * Extracts a safe http(s) URL if the resources field begins with or is a web URL.
 */
function extractSafeHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate = trimmed.split(/\s+/)[0] ?? "";
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Inline target-to-learn and learning-resources inputs displayed right in front of each study session.
 */
export function SessionGoalInline({ item, isSaving, onSave }: SessionGoalInlineProps) {
  const savedTarget = item.session?.learning_target ?? "";
  const savedResources = item.session?.learning_resources ?? "";

  const [target, setTarget] = useState(savedTarget);
  const [resources, setResources] = useState(savedResources);
  const [localError, setLocalError] = useState<string | null>(null);
  const [savedFeedback, setSavedFeedback] = useState(false);

  const isDirty =
    target.trim() !== savedTarget.trim() || resources.trim() !== savedResources.trim();
  const safeUrl = extractSafeHttpUrl(resources);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLocalError(null);
    setSavedFeedback(false);
    try {
      await onSave(item, { learning_target: target, learning_resources: resources });
      setSavedFeedback(true);
      window.setTimeout(() => setSavedFeedback(false), 2000);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : "Could not save target and resources.");
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="mt-2 border-t border-border/70 pt-3">
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-center">
        <div className="relative">
          <Target
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="Target to learn..."
            aria-label={`Target to learn for ${item.title}`}
            maxLength={300}
            className="min-h-10 pl-8 text-xs sm:text-sm"
          />
        </div>

        <div className="relative flex items-center gap-1.5">
          <div className="relative flex-1">
            <BookMarked
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={resources}
              onChange={(e) => setResources(e.target.value)}
              placeholder="Learning resources (book, docs, link)..."
              aria-label={`Learning resources for ${item.title}`}
              maxLength={500}
              className="min-h-10 pl-8 text-xs sm:text-sm"
            />
          </div>

          {safeUrl && (
            <Button asChild variant="outline" size="icon" className="h-10 w-10 shrink-0">
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open resource link for ${item.title}`}
                title="Open resource link"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </Button>
          )}
        </div>

        <Button
          type="submit"
          size="sm"
          variant={isDirty ? "default" : "outline"}
          disabled={isSaving || (!isDirty && !savedFeedback)}
          className="min-h-10"
        >
          {isSaving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : savedFeedback && !isDirty ? (
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          ) : null}
          <span>{savedFeedback && !isDirty ? "Saved" : "Save Goal"}</span>
        </Button>
      </div>

      {localError && (
        <p role="alert" className="mt-1.5 text-xs text-destructive">
          {localError}
        </p>
      )}
    </form>
  );
}
