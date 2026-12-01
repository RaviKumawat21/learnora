import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import type { NoteLinkOption } from "@/features/doubts/doubts-api";
import type { RevisionTaskWithNote } from "@/features/revisions/revisions-api";
import {
  type RevisionTaskFormInput,
  type RevisionTaskFormValues,
  revisionTaskSchema,
} from "@/lib/validation/revision";

interface RevisionTaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialTask: RevisionTaskWithNote | null;
  defaultNoteId?: string;
  defaultTopic?: string;
  defaultDueDate: string;
  noteOptions: readonly NoteLinkOption[];
  isSaving: boolean;
  errorMessage: string | null;
  onSave: (values: RevisionTaskFormValues) => Promise<void>;
}

/**
 * Accessible modal form for creating, editing, or rescheduling a revision task.
 */
export function RevisionTaskDialog({
  open,
  onOpenChange,
  initialTask,
  defaultNoteId = "",
  defaultTopic = "",
  defaultDueDate,
  noteOptions,
  isSaving,
  errorMessage,
  onSave,
}: RevisionTaskDialogProps) {
  const isEditing = Boolean(initialTask);

  const form = useForm<RevisionTaskFormInput, unknown, RevisionTaskFormValues>({
    resolver: zodResolver(revisionTaskSchema),
    defaultValues: {
      topic: defaultTopic,
      learning_note_id: defaultNoteId,
      due_date: defaultDueDate,
      priority: "medium",
      status: "pending",
    },
  });

  useEffect(() => {
    if (!open) return;
    if (initialTask) {
      form.reset({
        topic: initialTask.topic,
        learning_note_id: initialTask.learning_note_id ?? "",
        due_date: initialTask.due_date,
        priority: initialTask.priority,
        status: initialTask.status,
      });
    } else {
      form.reset({
        topic: defaultTopic,
        learning_note_id: defaultNoteId,
        due_date: defaultDueDate,
        priority: "medium",
        status: "pending",
      });
    }
  }, [open, initialTask, defaultNoteId, defaultTopic, defaultDueDate, form]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent position="center" className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Revision Task" : "Schedule Revision"}</DialogTitle>
          <DialogDescription>
            Choose the topic, due date, priority, and optional linked learning note.
          </DialogDescription>
        </DialogHeader>

        {errorMessage && (
          <p
            role="alert"
            className="mt-3 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {errorMessage}
          </p>
        )}

        <form onSubmit={form.handleSubmit(onSave)} noValidate className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="revision-topic">Revision Topic</Label>
            <Input
              id="revision-topic"
              placeholder="e.g., Review PostgreSQL RLS policies"
              aria-invalid={Boolean(form.formState.errors.topic)}
              {...form.register("topic")}
            />
            {form.formState.errors.topic && (
              <p className="text-xs text-destructive">{form.formState.errors.topic.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="revision-note">Linked Learning Note (optional)</Label>
            <Select id="revision-note" {...form.register("learning_note_id")}>
              <option value="">No linked note</option>
              {noteOptions.map((note) => (
                <option key={note.id} value={note.id}>
                  {note.title}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="revision-due-date">Due Date</Label>
              <Input
                id="revision-due-date"
                type="date"
                aria-invalid={Boolean(form.formState.errors.due_date)}
                {...form.register("due_date")}
              />
              {form.formState.errors.due_date && (
                <p className="text-xs text-destructive">{form.formState.errors.due_date.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="revision-priority">Priority</Label>
              <Select id="revision-priority" {...form.register("priority")}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="revision-status">Status</Label>
            <Select id="revision-status" {...form.register("status")}>
              <option value="pending">Pending</option>
              <option value="in_progress">In progress</option>
              <option value="completed">Completed</option>
            </Select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>{isEditing ? "Save Changes" : "Create Task"}</span>
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
