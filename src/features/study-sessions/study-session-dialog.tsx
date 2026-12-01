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
import { computeDurationMinutes, normalizeTimeHHMM } from "@/lib/date/local-date";
import {
  type StudySessionFormInput,
  type StudySessionFormValues,
  studySessionSchema,
} from "@/lib/validation/study-session";

export interface SessionDialogDraft {
  sessionId: string | null;
  start_time: string;
  end_time: string;
  subject: string;
  topic: string;
  learning_target: string;
  learning_resources: string;
  planned_minutes: number;
  actual_minutes: number;
  focus_score: number | null;
  status: StudySessionFormValues["status"];
}

interface StudySessionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  draft: SessionDialogDraft | null;
  isSaving: boolean;
  errorMessage: string | null;
  onSave: (values: StudySessionFormValues) => Promise<void>;
}

/**
 * Modal form for creating or manually editing a study session's times, subject, topic, focus, and status.
 */
export function StudySessionDialog({
  open,
  onOpenChange,
  draft,
  isSaving,
  errorMessage,
  onSave,
}: StudySessionDialogProps) {
  const form = useForm<StudySessionFormInput, unknown, StudySessionFormValues>({
    resolver: zodResolver(studySessionSchema),
    defaultValues: {
      start_time: "09:00",
      end_time: "10:00",
      subject: "",
      topic: "",
      learning_target: "",
      learning_resources: "",
      planned_minutes: 60,
      actual_minutes: 0,
      focus_score: "",
      status: "not_started",
    },
  });

  useEffect(() => {
    if (!open || !draft) return;
    form.reset({
      start_time: normalizeTimeHHMM(draft.start_time),
      end_time: normalizeTimeHHMM(draft.end_time),
      subject: draft.subject,
      topic: draft.topic,
      learning_target: draft.learning_target,
      learning_resources: draft.learning_resources,
      planned_minutes: draft.planned_minutes,
      actual_minutes: draft.actual_minutes,
      focus_score: draft.focus_score ?? "",
      status: draft.status,
    });
  }, [open, draft, form]);

  function handleSyncPlannedFromTimes() {
    const start = form.getValues("start_time");
    const end = form.getValues("end_time");
    const mins = computeDurationMinutes(start, end);
    if (mins > 0) {
      form.setValue("planned_minutes", mins, { shouldValidate: true });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent position="center" className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{draft?.sessionId ? "Edit Study Session" : "Log Study Session"}</DialogTitle>
          <DialogDescription>
            Record what you studied, actual minutes spent, focus rating, and session status.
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
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="session-start-time">Start Time</Label>
              <Input
                id="session-start-time"
                type="time"
                aria-invalid={Boolean(form.formState.errors.start_time)}
                {...form.register("start_time", { onBlur: handleSyncPlannedFromTimes })}
              />
              {form.formState.errors.start_time && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.start_time.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="session-end-time">End Time</Label>
              <Input
                id="session-end-time"
                type="time"
                aria-invalid={Boolean(form.formState.errors.end_time)}
                {...form.register("end_time", { onBlur: handleSyncPlannedFromTimes })}
              />
              {form.formState.errors.end_time && (
                <p className="text-xs text-destructive">{form.formState.errors.end_time.message}</p>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="session-subject">Subject</Label>
              <Input
                id="session-subject"
                placeholder="e.g., Data Structures"
                aria-invalid={Boolean(form.formState.errors.subject)}
                {...form.register("subject")}
              />
              {form.formState.errors.subject && (
                <p className="text-xs text-destructive">{form.formState.errors.subject.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="session-topic">Topic</Label>
              <Input
                id="session-topic"
                placeholder="e.g., Binary Trees & Traversals"
                aria-invalid={Boolean(form.formState.errors.topic)}
                {...form.register("topic")}
              />
              {form.formState.errors.topic && (
                <p className="text-xs text-destructive">{form.formState.errors.topic.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="session-target">Target to Learn</Label>
            <Input
              id="session-target"
              placeholder="e.g., Finish chapter 4 + solve 5 problems"
              aria-invalid={Boolean(form.formState.errors.learning_target)}
              {...form.register("learning_target")}
            />
            {form.formState.errors.learning_target && (
              <p className="text-xs text-destructive">
                {form.formState.errors.learning_target.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="session-resources">Learning Resources</Label>
            <Input
              id="session-resources"
              placeholder="e.g., Official docs URL, textbook ch.4, YouTube lecture"
              aria-invalid={Boolean(form.formState.errors.learning_resources)}
              {...form.register("learning_resources")}
            />
            {form.formState.errors.learning_resources && (
              <p className="text-xs text-destructive">
                {form.formState.errors.learning_resources.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="session-planned-minutes">Planned (min)</Label>
              <Input
                id="session-planned-minutes"
                type="number"
                min={0}
                max={1440}
                aria-invalid={Boolean(form.formState.errors.planned_minutes)}
                {...form.register("planned_minutes")}
              />
              {form.formState.errors.planned_minutes && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.planned_minutes.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="session-actual-minutes">Actual (min)</Label>
              <Input
                id="session-actual-minutes"
                type="number"
                min={0}
                max={1440}
                aria-invalid={Boolean(form.formState.errors.actual_minutes)}
                {...form.register("actual_minutes")}
              />
              {form.formState.errors.actual_minutes && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.actual_minutes.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="session-status">Status</Label>
              <Select id="session-status" {...form.register("status")}>
                <option value="not_started">Not started</option>
                <option value="in_progress">In progress</option>
                <option value="done">Done</option>
                <option value="partial">Partial</option>
                <option value="skipped">Skipped</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="session-focus">Focus Rating (1–5)</Label>
              <Select id="session-focus" {...form.register("focus_score")}>
                <option value="">Not rated</option>
                <option value="5">5 — Deep focus</option>
                <option value="4">4 — Good focus</option>
                <option value="3">3 — Moderate</option>
                <option value="2">2 — Distracted</option>
                <option value="1">1 — Very low</option>
              </Select>
            </div>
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
              <span>Save Session</span>
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
