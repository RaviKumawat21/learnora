import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { DoubtWithRelations, NoteLinkOption } from "@/features/doubts/doubts-api";
import type { SessionSummaryOption } from "@/features/learning-notes/notes-api";
import { formatTime12h } from "@/lib/date/local-date";
import { type DoubtFormInput, type DoubtFormValues, doubtSchema } from "@/lib/validation/doubt";
import { useLocalDraft } from "@/offline/use-local-draft";

interface DoubtDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialDoubt: DoubtWithRelations | null;
  defaultSessionId?: string;
  defaultNoteId?: string;
  sessionOptions: readonly SessionSummaryOption[];
  noteOptions: readonly NoteLinkOption[];
  isSaving: boolean;
  errorMessage: string | null;
  onSave: (values: DoubtFormValues) => Promise<boolean>;
}

/**
 * Modal form for capturing a new doubt or resolving an existing one while preserving the original question.
 */
export function DoubtDialog({
  open,
  onOpenChange,
  initialDoubt,
  defaultSessionId = "",
  defaultNoteId = "",
  sessionOptions,
  noteOptions,
  isSaving,
  errorMessage,
  onSave,
}: DoubtDialogProps) {
  const isEditing = Boolean(initialDoubt);

  const form = useForm<DoubtFormInput, unknown, DoubtFormValues>({
    resolver: zodResolver(doubtSchema),
    defaultValues: {
      question: "",
      session_id: defaultSessionId,
      learning_note_id: defaultNoteId,
      status: "open",
      explanation: "",
      solution: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    if (initialDoubt) {
      form.reset({
        question: initialDoubt.question,
        session_id: initialDoubt.session_id ?? "",
        learning_note_id: initialDoubt.learning_note_id ?? "",
        status: initialDoubt.status,
        explanation: initialDoubt.explanation,
        solution: initialDoubt.solution,
      });
    } else {
      form.reset({
        question: "",
        session_id: defaultSessionId,
        learning_note_id: defaultNoteId,
        status: "open",
        explanation: "",
        solution: "",
      });
    }
  }, [open, initialDoubt, defaultSessionId, defaultNoteId, form]);

  const { draftStatus, scheduleDraftSave, clearDraft } = useLocalDraft<DoubtFormInput>({
    entity: "doubt",
    recordId: initialDoubt?.id ?? null,
    open,
    hasContent: (values) =>
      Boolean(values.question?.trim() || values.explanation?.trim() || values.solution?.trim()),
    onRestore: (draft) => {
      form.reset({
        question: draft.question ?? "",
        session_id: draft.session_id ?? defaultSessionId,
        learning_note_id: draft.learning_note_id ?? defaultNoteId,
        status: draft.status ?? "open",
        explanation: draft.explanation ?? "",
        solution: draft.solution ?? "",
      });
    },
  });

  const watchedValues = useWatch({ control: form.control });

  useEffect(() => {
    if (!open || !form.formState.isDirty) return;
    scheduleDraftSave(watchedValues as DoubtFormInput);
  }, [form.formState.isDirty, open, scheduleDraftSave, watchedValues]);

  async function handleFormSubmit(values: DoubtFormValues) {
    const completed = await onSave(values);
    if (completed) {
      await clearDraft();
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent position="center" className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Update / Resolve Doubt" : "Record a Doubt"}</DialogTitle>
          <DialogDescription>
            Keep the original question intact and record your explanation or solution when resolved.
          </DialogDescription>
          {draftStatus !== "idle" && (
            <div className="pt-1">
              <Badge variant="outline">
                {draftStatus === "saving_local" && "Saving locally..."}
                {draftStatus === "saved_local" && "Draft saved locally (not on server)"}
                {draftStatus === "restored" && "Restored local draft (not on server)"}
              </Badge>
            </div>
          )}
        </DialogHeader>

        {errorMessage && (
          <p
            role="alert"
            className="mt-3 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {errorMessage}
          </p>
        )}

        <form onSubmit={form.handleSubmit(handleFormSubmit)} noValidate className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="doubt-question">Question / Unclear Concept</Label>
            <Textarea
              id="doubt-question"
              rows={3}
              placeholder="What is unclear right now?"
              aria-invalid={Boolean(form.formState.errors.question)}
              {...form.register("question")}
            />
            {form.formState.errors.question && (
              <p className="text-xs text-destructive">{form.formState.errors.question.message}</p>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="doubt-session">Study Session (optional)</Label>
              <Select id="doubt-session" {...form.register("session_id")}>
                <option value="">No linked session</option>
                {sessionOptions.map((session) => (
                  <option key={session.id} value={session.id}>
                    {session.session_date} · {formatTime12h(session.start_time)} —{" "}
                    {session.subject || "Study"}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="doubt-note">Learning Note (optional)</Label>
              <Select id="doubt-note" {...form.register("learning_note_id")}>
                <option value="">No linked note</option>
                {noteOptions.map((note) => (
                  <option key={note.id} value={note.id}>
                    {note.title}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="doubt-status">Status</Label>
            <Select id="doubt-status" {...form.register("status")}>
              <option value="open">Open</option>
              <option value="in_progress">In progress</option>
              <option value="resolved">Resolved</option>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="doubt-explanation">Context / Explanation (optional)</Label>
            <Textarea
              id="doubt-explanation"
              rows={2}
              placeholder="Why was this confusing or what did you already try?"
              {...form.register("explanation")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="doubt-solution">Solution / Answer (optional)</Label>
            <Textarea
              id="doubt-solution"
              rows={3}
              placeholder="Record the final answer or clarification..."
              {...form.register("solution")}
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
              <span>{isEditing ? "Save Changes" : "Save Doubt"}</span>
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
