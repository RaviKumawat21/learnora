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
import { Textarea } from "@/components/ui/textarea";
import type {
  LearningNoteWithSession,
  SessionSummaryOption,
} from "@/features/learning-notes/notes-api";
import { formatTime12h } from "@/lib/date/local-date";
import {
  type LearningNoteFormInput,
  type LearningNoteFormValues,
  learningNoteSchema,
} from "@/lib/validation/learning-note";

interface LearningNoteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialNote: LearningNoteWithSession | null;
  defaultSessionId?: string;
  sessionOptions: readonly SessionSummaryOption[];
  isSaving: boolean;
  errorMessage: string | null;
  onSave: (values: LearningNoteFormValues) => Promise<void>;
}

/**
 * Accessible modal form for creating or editing a structured learning journal entry.
 */
export function LearningNoteDialog({
  open,
  onOpenChange,
  initialNote,
  defaultSessionId = "",
  sessionOptions,
  isSaving,
  errorMessage,
  onSave,
}: LearningNoteDialogProps) {
  const isEditing = Boolean(initialNote);

  const form = useForm<LearningNoteFormInput, unknown, LearningNoteFormValues>({
    resolver: zodResolver(learningNoteSchema),
    defaultValues: {
      title: "",
      session_id: defaultSessionId,
      content: "",
      key_takeaway: "",
      example: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    if (initialNote) {
      form.reset({
        title: initialNote.title,
        session_id: initialNote.session_id ?? "",
        content: initialNote.content,
        key_takeaway: initialNote.key_takeaway,
        example: initialNote.example,
      });
    } else {
      form.reset({
        title: "",
        session_id: defaultSessionId,
        content: "",
        key_takeaway: "",
        example: "",
      });
    }
  }, [open, initialNote, defaultSessionId, form]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent position="center" className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Learning Note" : "Add Learning Note"}</DialogTitle>
          <DialogDescription>
            Record the core concept, key takeaway, and an example in plain text.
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
            <Label htmlFor="note-title">Title</Label>
            <Input
              id="note-title"
              placeholder="e.g., PostgreSQL B-Tree Index Column Order"
              aria-invalid={Boolean(form.formState.errors.title)}
              {...form.register("title")}
            />
            {form.formState.errors.title && (
              <p className="text-xs text-destructive">{form.formState.errors.title.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="note-session">Linked Study Session (optional)</Label>
            <Select id="note-session" {...form.register("session_id")}>
              <option value="">No linked session</option>
              {sessionOptions.map((session) => (
                <option key={session.id} value={session.id}>
                  {session.session_date} · {formatTime12h(session.start_time)} —{" "}
                  {session.subject || "Study"}
                  {session.topic ? ` (${session.topic})` : ""}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="note-content">Concept Explanation</Label>
            <Textarea
              id="note-content"
              rows={4}
              placeholder="Explain what you learned in your own words..."
              aria-invalid={Boolean(form.formState.errors.content)}
              {...form.register("content")}
            />
            {form.formState.errors.content && (
              <p className="text-xs text-destructive">{form.formState.errors.content.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="note-takeaway">Key Takeaway</Label>
            <Textarea
              id="note-takeaway"
              rows={2}
              placeholder="One-line summary you want to remember next week..."
              aria-invalid={Boolean(form.formState.errors.key_takeaway)}
              {...form.register("key_takeaway")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="note-example">Example</Label>
            <Textarea
              id="note-example"
              rows={2}
              placeholder="Concrete example, formula, or code snippet..."
              aria-invalid={Boolean(form.formState.errors.example)}
              {...form.register("example")}
            />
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
              <span>{isEditing ? "Save Changes" : "Save Note"}</span>
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
