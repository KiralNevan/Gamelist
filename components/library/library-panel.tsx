"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, LoaderCircle, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteLibraryEntry, saveLibraryEntry, toggleFavorite } from "@/lib/actions/library";
import type { LibraryEntry } from "@/lib/services/library";
import {
  GAME_STATUS_OPTIONS,
  gameStatusClass,
  gameStatusLabel,
  type GameStatusValue,
} from "@/lib/game-status";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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

export function LibraryPanel({
  gameId,
  gameSlug,
  initialEntry,
  isAuthenticated,
}: {
  gameId: string;
  gameSlug: string;
  initialEntry: LibraryEntry | null;
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const [entry, setEntry] = useState<LibraryEntry | null>(initialEntry);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<GameStatusValue>(
    (initialEntry?.status as GameStatusValue | undefined) ?? "PLAN_TO_PLAY",
  );
  const [rating, setRating] = useState(initialEntry?.rating?.toString() ?? "none");
  const [hours, setHours] = useState(initialEntry?.hoursPlayed?.toString() ?? "");
  const [notes, setNotes] = useState(initialEntry?.notes ?? "");
  const [startedAt, setStartedAt] = useState(initialEntry?.startedAt ?? "");
  const [finishedAt, setFinishedAt] = useState(initialEntry?.finishedAt ?? "");
  const [isFavorite, setIsFavorite] = useState(initialEntry?.isFavorite ?? false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [favoritePending, setFavoritePending] = useState(false);

  function openEditor() {
    const current = entry;
    setStatus((current?.status as GameStatusValue | undefined) ?? "PLAN_TO_PLAY");
    setRating(current?.rating?.toString() ?? "none");
    setHours(current?.hoursPlayed?.toString() ?? "");
    setNotes(current?.notes ?? "");
    setStartedAt(current?.startedAt ?? "");
    setFinishedAt(current?.finishedAt ?? "");
    setIsFavorite(current?.isFavorite ?? false);
    setFieldErrors({});
    setOpen(true);
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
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

    setEntry(result.data);
    setOpen(false);
    setSaving(false);
    toast.success(initialEntry ? "Library entry updated." : "Added to your library.");
    router.refresh();
  }

  async function handleRemove() {
    if (!entry) return;
    if (!window.confirm("Remove this game from your library?")) return;

    setRemoving(true);
    const result = await deleteLibraryEntry(entry.id);

    if (!result.ok) {
      toast.error(result.error.message);
      setRemoving(false);
      return;
    }

    setEntry(null);
    setRemoving(false);
    toast.success("Removed from your library.");
    router.refresh();
  }

  async function handleFavorite() {
    if (!entry || favoritePending) return;
    setFavoritePending(true);
    const result = await toggleFavorite(entry.id);

    if (!result.ok) {
      toast.error(result.error.message);
      setFavoritePending(false);
      return;
    }

    setEntry(result.data);
    setFavoritePending(false);
    router.refresh();
  }

  if (!isAuthenticated) {
    return (
      <Card className="border-border/70 bg-card/60">
        <CardHeader>
          <CardTitle>Track this game</CardTitle>
          <CardDescription>Add a status, rating, hours, and private notes.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild className="w-full">
            <Link href={`/login?next=${encodeURIComponent(`/games/${gameSlug}`)}`}>
              Sign in to add to library
            </Link>
          </Button>
          <p className="text-muted-foreground mt-3 text-center text-xs leading-5">
            Free to browse. An account keeps your backlog in sync.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/70 bg-card/60">
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
        <div>
          <CardTitle>Your library</CardTitle>
          <CardDescription>
            {entry ? "This game is in your backlog." : "Not in your library yet."}
          </CardDescription>
        </div>
        {entry ? (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => void handleFavorite()}
            disabled={favoritePending}
            aria-label={entry.isFavorite ? "Remove from favorites" : "Add to favorites"}
            aria-pressed={entry.isFavorite}
          >
            {favoritePending ? (
              <LoaderCircle className="animate-spin" />
            ) : (
              <Heart className={entry.isFavorite ? "fill-primary text-primary" : ""} />
            )}
          </Button>
        ) : null}
      </CardHeader>

      <CardContent className="space-y-4">
        {entry ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium ${gameStatusClass(entry.status)}`}
              >
                {gameStatusLabel(entry.status)}
              </span>
              {entry.rating ? (
                <span className="border-border/70 bg-background/60 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium">
                  <Star className="fill-primary text-primary size-3" />
                  {entry.rating}/10
                </span>
              ) : null}
              {entry.hoursPlayed !== null ? (
                <span className="text-muted-foreground text-xs">{entry.hoursPlayed} hours</span>
              ) : null}
            </div>

            {entry.notes ? (
              <p className="text-muted-foreground line-clamp-3 text-sm leading-6 whitespace-pre-line">
                {entry.notes}
              </p>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={openEditor}>
                <Pencil />
                Edit entry
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground"
                onClick={() => void handleRemove()}
                disabled={removing}
              >
                {removing ? <LoaderCircle className="animate-spin" /> : <Trash2 />}
                Remove
              </Button>
            </div>
          </>
        ) : (
          <Button className="w-full" onClick={openEditor}>
            <Plus />
            Add to library
          </Button>
        )}
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{entry ? "Edit library entry" : "Add to library"}</DialogTitle>
            <DialogDescription>
              Status is enough to start. Everything else is optional.
            </DialogDescription>
          </DialogHeader>

          <form className="space-y-4" onSubmit={handleSave}>
            <div className="space-y-2">
              <label htmlFor="entry-status" className="text-sm font-medium">
                Status
              </label>
              <Select value={status} onValueChange={(value) => setStatus(value as GameStatusValue)}>
                <SelectTrigger id="entry-status" className="w-full">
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
                <label htmlFor="entry-rating" className="text-sm font-medium">
                  Rating
                </label>
                <Select value={rating} onValueChange={setRating}>
                  <SelectTrigger id="entry-rating" className="w-full">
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
                <label htmlFor="entry-hours" className="text-sm font-medium">
                  Hours played
                </label>
                <Input
                  id="entry-hours"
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
                <label htmlFor="entry-started" className="text-sm font-medium">
                  Started
                </label>
                <Input
                  id="entry-started"
                  type="date"
                  value={startedAt}
                  onChange={(event) => setStartedAt(event.target.value)}
                  className="h-9"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="entry-finished" className="text-sm font-medium">
                  Finished
                </label>
                <Input
                  id="entry-finished"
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
              <label htmlFor="entry-notes" className="text-sm font-medium">
                Private notes
              </label>
              <Textarea
                id="entry-notes"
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
                onClick={() => setOpen(false)}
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
    </Card>
  );
}
