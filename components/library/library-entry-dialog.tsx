"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { saveLibraryEntry } from "@/lib/actions/library";
import type { LibraryEntry } from "@/lib/services/library";
import { GAME_STATUS_OPTIONS, type GameStatusValue } from "@/lib/game-status";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type FieldErrors = Record<string, string[] | undefined>;

export function LibraryEntryDialog({
  gameId,
  entry,
  open,
  onOpenChange,
  onSaved,
}: {
  gameId: string;
  entry: LibraryEntry | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: (entry: LibraryEntry) => void;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<GameStatusValue>(
    (entry?.status as GameStatusValue | undefined) ?? "PLAN_TO_PLAY",
  );
  const [rating, setRating] = useState(entry?.rating?.toString() ?? "none");
  const [hours, setHours] = useState(entry?.hoursPlayed?.toString() ?? "");
  const [notes, setNotes] = useState(entry?.notes ?? "");
  const [startedAt, setStartedAt] = useState(entry?.startedAt ?? "");
  const [finishedAt, setFinishedAt] = useState(entry?.finishedAt ?? "");
  const [isFavorite, setIsFavorite] = useState(entry?.isFavorite ?? false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setSaving(true);

    const hoursValue = hours.trim() === "" ? null : Number(hours);

    if (hoursValue !== null && (!Number.isFinite(hoursValue) || hoursValue < 0)) {
      setFieldErrors({ hoursPlayed: ["Enter a valid number of hours."] });
      setSaving(false);
      return;
    }

    const result = await saveLibraryEntry({
      gameId,
      status,
      rating: rating === "none" ? null : Number(rating),
      hoursPlayed: hoursValue,
      notes: notes.trim() || null,
      isFavorite,
      startedAt: startedAt || null,
      finishedAt: finishedAt || null,
    });

    if (!result.ok) {
      setFieldErrors(result.error.fieldErrors ?? {});
      toast.error(result.error.message);
      setSaving(false);
      return;
    }

    onSaved?.(result.data);
    onOpenChange(false);
    setSaving(false);
    toast.success(entry ? "Library entry updated." : "Added to your library.");
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{entry ? "Edit library entry" : "Add to library"}</DialogTitle>
          <DialogDescription>
            Status is enough to start. Everything else is optional.
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <label htmlFor="library-status" className="text-sm font-medium">
              Status
            </label>
            <Select value={status} onValueChange={(value) => setStatus(value as GameStatusValue)}>
              <SelectTrigger id="library-status" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {GAME_STATUS_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fieldErrors.status?.[0] ? (
              <p className="text-destructive text-xs">{fieldErrors.status[0]}</p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="library-rating" className="text-sm font-medium">
                Rating
              </label>
              <Select value={rating} onValueChange={setRating}>
                <SelectTrigger id="library-rating" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No rating</SelectItem>
                  {Array.from({ length: 10 }, (_, index) => 10 - index).map((value) => (
                    <SelectItem key={value} value={String(value)}>
                      {value}/10
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label htmlFor="library-hours" className="text-sm font-medium">
                Hours played
              </label>
              <Input
                id="library-hours"
                type="number"
                min="0"
                max="9999.9"
                step="0.1"
                value={hours}
                onChange={(event) => setHours(event.target.value)}
                placeholder="12.5"
                className="h-9"
              />
              {fieldErrors.hoursPlayed?.[0] ? (
                <p className="text-destructive text-xs">{fieldErrors.hoursPlayed[0]}</p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="library-started" className="text-sm font-medium">
                Started
              </label>
              <Input
                id="library-started"
                type="date"
                value={startedAt}
                onChange={(event) => setStartedAt(event.target.value)}
                className="h-9"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="library-finished" className="text-sm font-medium">
                Finished
              </label>
              <Input
                id="library-finished"
                type="date"
                value={finishedAt}
                onChange={(event) => setFinishedAt(event.target.value)}
                className="h-9"
              />
              {fieldErrors.finishedAt?.[0] ? (
                <p className="text-destructive text-xs">{fieldErrors.finishedAt[0]}</p>
              ) : null}
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="library-notes" className="text-sm font-medium">
              Private notes
            </label>
            <Textarea
              id="library-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Only you can see this."
              className="min-h-24 resize-y"
              maxLength={2000}
            />
            <p className="text-muted-foreground text-xs">
              Private · never shown on your public profile.
            </p>
          </div>

          <label className="flex items-center gap-2.5 text-sm">
            <Checkbox
              checked={isFavorite}
              onCheckedChange={(checked) => setIsFavorite(checked === true)}
            />
            Mark as favorite
          </label>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? <LoaderCircle className="animate-spin" /> : null}
              Save entry
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
