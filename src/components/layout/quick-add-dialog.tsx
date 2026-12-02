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
    tone: "bg-indigo-500/12 text-indigo-600 ring-indigo-500/20 dark:text-indigo-300",
  },
  {
    id: "note",
    title: "Add Learning Note",
    description: "Capture a concept explanation, key takeaway, and example.",
    to: "/journal",
    icon: BookOpen,
    tone: "bg-sky-500/12 text-sky-600 ring-sky-500/20 dark:text-sky-400",
  },
  {
    id: "doubt",
    title: "Record a Doubt",
    description: "Save an unclear question to revisit and resolve later.",
    to: "/doubts",
    icon: HelpCircle,
    tone: "bg-amber-500/12 text-amber-600 ring-amber-500/20 dark:text-amber-400",
  },
  {
    id: "revision",
    title: "Schedule Revision",
    description: "Create a revision task with due date and priority.",
    to: "/revision",
    icon: CheckSquare,
    tone: "bg-emerald-500/12 text-emerald-600 ring-emerald-500/20 dark:text-emerald-400",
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
      <DialogContent position="center" className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Quick Add</DialogTitle>
          <DialogDescription>Choose what you want to capture right now.</DialogDescription>
        </DialogHeader>

        <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
          {QUICK_ACTIONS.map(({ id, title, description, to, icon: Icon, tone }) => (
            <button
              key={id}
              type="button"
              onClick={() => handleSelect(to)}
              className="surface surface-hover group flex min-h-14 w-full flex-row items-center gap-3 rounded-2xl p-3.5 text-left shadow-2xs cursor-pointer sm:flex-col sm:items-start sm:p-4"
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset transition-transform duration-200 group-hover:scale-110 ${tone}`}
              >
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground">{title}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                  {description}
                </span>
              </span>
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
