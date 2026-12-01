import { useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CalendarClock,
  CheckCircle2,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/feedback/page-shell";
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
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/features/auth/use-auth";
import { ScheduleSlotDialog } from "@/features/schedule/schedule-slot-dialog";
import { useScheduleMutations, useScheduleSlots } from "@/features/schedule/use-schedule";
import {
  COMMON_TIMEZONES,
  DEFAULT_TIMEZONE,
  computeDurationMinutes,
  formatMinutesLabel,
  formatTime12h,
} from "@/lib/date/local-date";
import type { ScheduleSlotFormValues } from "@/lib/validation/schedule";
import type { ActivityType, ScheduleSlotRow } from "@/types/database";

const ACTIVITY_TYPE_LABEL: Record<ActivityType, string> = {
  study: "Study",
  wellness: "Wellness",
  break: "Break",
  other: "Other",
};

export default function SchedulePage() {
  const { profile } = useAuth();
  const slotsQuery = useScheduleSlots();
  const { createSlot, updateSlot, removeSlot, reorderSlots, restoreDefaults, saveTimezone } =
    useScheduleMutations();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<ScheduleSlotRow | null>(null);
  const [slotToDelete, setSlotToDelete] = useState<ScheduleSlotRow | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [timezoneStatus, setTimezoneStatus] = useState<string | null>(null);

  const slots = slotsQuery.data ?? [];
  const activeStudyMinutes = slots
    .filter((s) => s.is_active && (s.activity_type === "study" || s.activity_type === "other"))
    .reduce((sum, s) => sum + computeDurationMinutes(s.start_time, s.end_time), 0);

  const currentTimezone = profile?.timezone || DEFAULT_TIMEZONE;
  const timezoneChoices = COMMON_TIMEZONES.includes(currentTimezone)
    ? COMMON_TIMEZONES
    : [currentTimezone, ...COMMON_TIMEZONES];

  function openCreateDialog() {
    setActionError(null);
    setEditingSlot(null);
    setDialogOpen(true);
  }

  function openEditDialog(slot: ScheduleSlotRow) {
    setActionError(null);
    setEditingSlot(slot);
    setDialogOpen(true);
  }

  async function handleSaveSlot(values: ScheduleSlotFormValues) {
    setActionError(null);
    try {
      if (editingSlot) {
        await updateSlot.mutateAsync({ id: editingSlot.id, updates: values });
      } else {
        const nextSortOrder =
          slots.length > 0 ? Math.max(...slots.map((s) => s.sort_order)) + 1 : 1;
        await createSlot.mutateAsync({ ...values, sort_order: nextSortOrder });
      }
      setDialogOpen(false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to save schedule slot.");
    }
  }

  async function handleToggleActive(slot: ScheduleSlotRow) {
    setActionError(null);
    try {
      await updateSlot.mutateAsync({
        id: slot.id,
        updates: { is_active: !slot.is_active },
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to update slot visibility.");
    }
  }

  async function handleMove(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= slots.length) return;
    setActionError(null);
    try {
      await reorderSlots.mutateAsync({ first: slots[index], second: slots[targetIndex] });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to reorder schedule slots.");
    }
  }

  async function handleConfirmDelete() {
    if (!slotToDelete) return;
    setActionError(null);
    try {
      await removeSlot.mutateAsync(slotToDelete.id);
      setSlotToDelete(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to delete schedule slot.");
    }
  }

  async function handleRestoreDefaults(replaceExisting: boolean) {
    setActionError(null);
    try {
      await restoreDefaults.mutateAsync(replaceExisting);
      setConfirmResetOpen(false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to restore default timetable.");
    }
  }

  async function handleTimezoneChange(nextTimezone: string) {
    setTimezoneStatus(null);
    setActionError(null);
    try {
      await saveTimezone.mutateAsync(nextTimezone);
      setTimezoneStatus(`Timezone saved (${nextTimezone}).`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to save timezone.");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Schedule"
        description="Customize your daily timetable slots, activity types, active blocks, and local timezone."
        badgeText={
          slots.length > 0 ? `${formatMinutesLabel(activeStudyMinutes)} study/day` : undefined
        }
        actions={
          <>
            {slots.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmResetOpen(true)}
                disabled={restoreDefaults.isPending}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Restore Defaults</span>
              </Button>
            )}
            <Button size="sm" onClick={openCreateDialog}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Slot</span>
            </Button>
          </>
        }
      />

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Timezone preference card */}
      <section className="rounded-xl border border-border bg-card p-4 shadow-2xs sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <Label htmlFor="schedule-timezone">Local Timezone (IANA)</Label>
            <p className="text-xs text-muted-foreground">
              Used to resolve Today&apos;s Study date and streak boundaries accurately.
            </p>
          </div>
          <div className="w-full sm:w-64">
            <Select
              id="schedule-timezone"
              value={currentTimezone}
              onChange={(e) => void handleTimezoneChange(e.target.value)}
              disabled={saveTimezone.isPending}
            >
              {timezoneChoices.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </Select>
          </div>
        </div>
        {timezoneStatus && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-primary">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{timezoneStatus}</span>
          </p>
        )}
      </section>

      {/* Schedule slot list */}
      {slotsQuery.isLoading ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading schedule slots">
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
        </div>
      ) : slotsQuery.isError ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-card p-6 text-center shadow-2xs"
        >
          <p className="text-sm font-medium text-destructive">
            {slotsQuery.error instanceof Error
              ? slotsQuery.error.message
              : "Could not load your schedule."}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => void slotsQuery.refetch()}
          >
            Retry
          </Button>
        </div>
      ) : slots.length === 0 ? (
        <section className="rounded-xl border border-dashed border-border bg-card p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <CalendarClock className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-semibold tracking-tight">No schedule slots yet</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            Load the default 6-block study timetable (including wellness and breaks) or add your own
            custom blocks.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button
              onClick={() => void handleRestoreDefaults(false)}
              disabled={restoreDefaults.isPending}
            >
              Load Default Timetable
            </Button>
            <Button variant="outline" onClick={openCreateDialog}>
              Add Custom Slot
            </Button>
          </div>
        </section>
      ) : (
        <ul className="space-y-3" aria-label="Configured timetable slots">
          {slots.map((slot, index) => {
            const minutes = computeDurationMinutes(slot.start_time, slot.end_time);
            const isStudy = slot.activity_type === "study" || slot.activity_type === "other";

            return (
              <li
                key={slot.id}
                className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">
                      {formatTime12h(slot.start_time)} – {formatTime12h(slot.end_time)}
                    </span>
                    <Badge variant={isStudy ? "default" : "secondary"}>
                      {ACTIVITY_TYPE_LABEL[slot.activity_type]}
                    </Badge>
                    <Badge variant="outline">{formatMinutesLabel(minutes)}</Badge>
                    {!slot.is_active && <Badge variant="violet">Paused</Badge>}
                  </div>
                  <p
                    className={
                      slot.is_active
                        ? "text-sm text-foreground"
                        : "text-sm text-muted-foreground line-through"
                    }
                  >
                    {slot.activity}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => void handleMove(index, -1)}
                    disabled={index === 0 || reorderSlots.isPending}
                    aria-label={`Move ${slot.activity} up`}
                    title="Move up"
                    className="h-10 w-10"
                  >
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => void handleMove(index, 1)}
                    disabled={index === slots.length - 1 || reorderSlots.isPending}
                    aria-label={`Move ${slot.activity} down`}
                    title="Move down"
                    className="h-10 w-10"
                  >
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => void handleToggleActive(slot)}
                    disabled={updateSlot.isPending}
                    aria-label={
                      slot.is_active ? `Disable ${slot.activity}` : `Enable ${slot.activity}`
                    }
                    title={slot.is_active ? "Disable slot" : "Enable slot"}
                    className="h-10 w-10"
                  >
                    {slot.is_active ? (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => openEditDialog(slot)}
                    aria-label={`Edit ${slot.activity}`}
                    title="Edit slot"
                    className="h-10 w-10"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setSlotToDelete(slot)}
                    aria-label={`Delete ${slot.activity}`}
                    title="Delete slot"
                    className="h-10 w-10 text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ScheduleSlotDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initialSlot={editingSlot}
        isSaving={createSlot.isPending || updateSlot.isPending}
        errorMessage={actionError}
        onSave={handleSaveSlot}
      />

      {/* Delete confirmation dialog */}
      <Dialog open={Boolean(slotToDelete)} onOpenChange={(open) => !open && setSlotToDelete(null)}>
        <DialogContent position="center" className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Schedule Slot</DialogTitle>
            <DialogDescription>
              Remove &ldquo;{slotToDelete?.activity}&rdquo; from your daily timetable? Previously
              logged study sessions are kept.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setSlotToDelete(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleConfirmDelete()}
              disabled={removeSlot.isPending}
            >
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Restore defaults confirmation dialog */}
      <Dialog open={confirmResetOpen} onOpenChange={setConfirmResetOpen}>
        <DialogContent position="center" className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Restore Default Timetable</DialogTitle>
            <DialogDescription>
              Replace your current schedule slots with the default 11-slot LearnFlow timetable?
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmResetOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => void handleRestoreDefaults(true)}
              disabled={restoreDefaults.isPending}
            >
              Restore Defaults
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
