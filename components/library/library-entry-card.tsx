"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Clock3, Gamepad2, Heart, LoaderCircle, Lock, Pencil, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteLibraryEntry, toggleFavorite } from "@/lib/actions/library";
import type { LibraryEntry } from "@/lib/services/library";
import { gameStatusClass, gameStatusLabel } from "@/lib/game-status";
import { LibraryEntryDialog } from "@/components/library/library-entry-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

export function LibraryEntryCard({ entry: initialEntry }: { entry: LibraryEntry }) {
  const router = useRouter();
  const [entry, setEntry] = useState(initialEntry);
  const [open, setOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [favoritePending, setFavoritePending] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [removed, setRemoved] = useState(false);

  if (removed) return null;

  async function handleFavorite() {
    if (favoritePending) return;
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

  async function handleRemove() {
    setRemoving(true);
    const result = await deleteLibraryEntry(entry.id);

    if (!result.ok) {
      toast.error(result.error.message);
      setRemoving(false);
      return;
    }

    setConfirmOpen(false);
    setRemoving(false);
    setRemoved(true);
    toast.success("Removed from your library.");
    router.refresh();
  }

  return (
    <article className="border-border/70 bg-card/40 overflow-hidden rounded-xl border">
      <div className="flex gap-3 p-3">
        <Link
          href={`/games/${entry.game.slug}`}
          className="bg-muted relative aspect-[3/4] w-20 shrink-0 overflow-hidden rounded-lg sm:w-24"
        >
          {entry.game.coverUrl ? (
            <Image
              src={entry.game.coverUrl}
              alt={`${entry.game.name} cover`}
              fill
              sizes="96px"
              className="object-cover"
            />
          ) : (
            <div className="grid h-full place-items-center">
              <Gamepad2 className="text-muted-foreground size-6" />
            </div>
          )}
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <Link
                href={`/games/${entry.game.slug}`}
                className="hover:text-primary line-clamp-1 text-sm font-medium transition-colors"
              >
                {entry.game.name}
              </Link>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex rounded-full border px-2 py-0.5 text-[0.65rem] font-medium ${gameStatusClass(entry.status)}`}
                >
                  {gameStatusLabel(entry.status)}
                </span>
                {entry.rating ? (
                  <span className="border-border/70 bg-background/60 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.65rem] font-medium">
                    <Star className="fill-primary text-primary size-2.5" />
                    {entry.rating}/10
                  </span>
                ) : null}
                {entry.hoursPlayed !== null ? (
                  <span className="text-muted-foreground inline-flex items-center gap-1 text-[0.65rem]">
                    <Clock3 className="size-2.5" />
                    {entry.hoursPlayed}h
                  </span>
                ) : null}
              </div>
            </div>

            <Button
              variant="ghost"
              size="icon-sm"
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
          </div>

          {entry.notes ? (
            <p className="text-muted-foreground mt-2 line-clamp-2 text-xs leading-5">
              <Lock className="mr-1 inline size-2.5 align-[-1px]" />
              {entry.notes}
            </p>
          ) : null}

          <div className="mt-3 flex flex-wrap gap-1.5">
            <Button variant="outline" size="xs" onClick={() => setOpen(true)}>
              <Pencil />
              Edit
            </Button>
            <Button
              variant="ghost"
              size="xs"
              className="text-muted-foreground"
              onClick={() => setConfirmOpen(true)}
            >
              <Trash2 />
              Remove
            </Button>
          </div>
        </div>
      </div>

      {open ? (
        <LibraryEntryDialog
          key={`${entry.id}-${entry.updatedAt}`}
          gameId={entry.gameId}
          entry={entry}
          open={open}
          onOpenChange={setOpen}
          onSaved={setEntry}
        />
      ) : null}

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this game?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the entry, rating, hours, and private notes for {entry.game.name}. It
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={removing}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                void handleRemove();
              }}
              disabled={removing}
              className="bg-destructive hover:bg-destructive/90 text-white"
            >
              {removing ? <LoaderCircle className="animate-spin" /> : null}
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </article>
  );
}
