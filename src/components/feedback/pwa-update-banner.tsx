import { Download, X } from "lucide-react";
import { useRegisterSW } from "virtual:pwa-register/react";
import { Button } from "@/components/ui/button";

/**
 * Prompts the user safely when a new service worker version is ready without interrupting active edits.
 */
export function PwaUpdateBanner() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) {
    return null;
  }

  return (
    <div
      role="status"
      className="mb-4 flex flex-col gap-2 rounded-2xl border border-primary/25 bg-accent px-4 py-3 shadow-2xs text-sm text-accent-foreground sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-center gap-2">
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>A new version of LearnFlow is ready. Reload when convenient to update.</span>
      </div>
      <div className="flex items-center gap-2">
        <Button size="sm" onClick={() => void updateServiceWorker(true)}>
          Reload to Update
        </Button>
        <Button
          size="icon"
          variant="ghost"
          onClick={() => setNeedRefresh(false)}
          aria-label="Dismiss update notification"
          className="h-9 w-9"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
