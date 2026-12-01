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
import { normalizeTimeHHMM } from "@/lib/date/local-date";
import { type ScheduleSlotFormValues, scheduleSlotSchema } from "@/lib/validation/schedule";
import type { ScheduleSlotRow } from "@/types/database";

interface ScheduleSlotDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialSlot: ScheduleSlotRow | null;
  isSaving: boolean;
  errorMessage: string | null;
  onSave: (values: ScheduleSlotFormValues) => Promise<void>;
}

/**
 * Accessible modal form for creating or editing a daily timetable slot.
 */
export function ScheduleSlotDialog({
  open,
  onOpenChange,
  initialSlot,
  isSaving,
  errorMessage,
  onSave,
}: ScheduleSlotDialogProps) {
  const isEditing = Boolean(initialSlot);

  const form = useForm<ScheduleSlotFormValues>({
    resolver: zodResolver(scheduleSlotSchema),
    defaultValues: {
      start_time: "09:00",
      end_time: "10:00",
      activity: "",
      activity_type: "study",
      is_active: true,
    },
  });

  useEffect(() => {
    if (!open) return;
    if (initialSlot) {
      form.reset({
        start_time: normalizeTimeHHMM(initialSlot.start_time),
        end_time: normalizeTimeHHMM(initialSlot.end_time),
        activity: initialSlot.activity,
        activity_type: initialSlot.activity_type,
        is_active: initialSlot.is_active,
      });
    } else {
      form.reset({
        start_time: "09:00",
        end_time: "10:00",
        activity: "",
        activity_type: "study",
        is_active: true,
      });
    }
  }, [open, initialSlot, form]);

  async function handleSubmit(values: ScheduleSlotFormValues) {
    await onSave(values);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent position="center" className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Schedule Slot" : "Add Schedule Slot"}</DialogTitle>
          <DialogDescription>
            Configure wall-clock start/end times and whether this block counts as focused study.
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

        <form onSubmit={form.handleSubmit(handleSubmit)} noValidate className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="slot-start-time">Start Time</Label>
              <Input
                id="slot-start-time"
                type="time"
                aria-invalid={Boolean(form.formState.errors.start_time)}
                {...form.register("start_time")}
              />
              {form.formState.errors.start_time && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.start_time.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="slot-end-time">End Time</Label>
              <Input
                id="slot-end-time"
                type="time"
                aria-invalid={Boolean(form.formState.errors.end_time)}
                {...form.register("end_time")}
              />
              {form.formState.errors.end_time && (
                <p className="text-xs text-destructive">{form.formState.errors.end_time.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="slot-activity">Activity Label</Label>
            <Input
              id="slot-activity"
              placeholder="e.g., Study / System Design"
              aria-invalid={Boolean(form.formState.errors.activity)}
              {...form.register("activity")}
            />
            {form.formState.errors.activity && (
              <p className="text-xs text-destructive">{form.formState.errors.activity.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="slot-type">Activity Type</Label>
            <Select id="slot-type" {...form.register("activity_type")}>
              <option value="study">Study (counts toward study time)</option>
              <option value="wellness">Wellness (excluded from study totals)</option>
              <option value="break">Break (excluded from study totals)</option>
              <option value="other">Other</option>
            </Select>
          </div>

          <label className="flex min-h-11 items-center gap-2.5 rounded-lg border border-border px-3 py-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-input accent-primary"
              {...form.register("is_active")}
            />
            <span>Active in daily schedule</span>
          </label>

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
              <span>{isEditing ? "Save Changes" : "Add Slot"}</span>
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
