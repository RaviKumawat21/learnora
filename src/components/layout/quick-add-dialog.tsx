import { useNavigate } from "react-router-dom";
import { BookOpen, CheckSquare, Clock, HelpCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface QuickAddDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const QUICK_ACTIONS = [
  {
    id: "session",
    title: "Log Study Session",
    description: "Start or record a focused study block from your schedule.",
    to: "/today",
    icon: Clock,
  },
  {
    id: "note",
    title: "Add Learning Note",
    description: "Capture a concept explanation, key takeaway, and example.",
    to: "/journal",
    icon: BookOpen,
  },
  {
    id: "doubt",
    title: "Record a Doubt",
    description: "Save an unclear question to revisit and resolve later.",
    to: "/doubts",
    icon: HelpCircle,
  },
  {
    id: "revision",
    title: "Schedule Revision",
    description: "Create a revision task with due date and priority.",
    to: "/revision",
    icon: CheckSquare,
  },
] as const;

/**
 * Thumb-friendly quick capture menu accessible from desktop header and mobile Add action.
 */
export function QuickAddDialog({ open, onOpenChange }: QuickAddDialogProps) {
  const navigate = useNavigate();

  function handleSelect(path: string) {
    onOpenChange(false);
    navigate(path);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent position="center" className="max-w-md">
        <DialogHeader>
          <DialogTitle>Quick Add</DialogTitle>
          <DialogDescription>
            Choose what you want to capture. Interactive forms will connect to Supabase in upcoming
            phases.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 grid gap-2">
          {QUICK_ACTIONS.map(({ id, title, description, to, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => handleSelect(to)}
              className="flex min-h-14 w-full items-start gap-3 rounded-xl border border-border bg-background/60 p-3 text-left transition-colors hover:bg-secondary cursor-pointer"
            >
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-foreground">{title}</span>
                <span className="block text-xs text-muted-foreground">{description}</span>
              </span>
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
