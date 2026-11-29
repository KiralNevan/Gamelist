"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LoaderCircle, Pencil } from "lucide-react";
import { toast } from "sonner";
import { hideAdminGame, unhideAdminGame } from "@/lib/actions/admin/games";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

export function AdminGameRowActions({
  game,
}: {
  game: { id: string; slug: string; name: string; isHidden: boolean };
}) {
  const router = useRouter();
  const [hideOpen, setHideOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);

  async function handleHide(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const result = await hideAdminGame({ gameId: game.id, reason });

    if (!result.ok) {
      toast.error(result.error.message);
      setPending(false);
      return;
    }

    toast.success("Game hidden.");
    setHideOpen(false);
    setReason("");
    setPending(false);
    router.refresh();
  }

  async function handleUnhide() {
    setPending(true);
    const result = await unhideAdminGame({ gameId: game.id });

    if (!result.ok) {
      toast.error(result.error.message);
      setPending(false);
      return;
    }

    toast.success("Game is public again.");
    setPending(false);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap justify-end gap-1">
      <Button asChild variant="ghost" size="xs">
        <Link href={`/admin/games/${game.id}`}>
          <Pencil />
          Edit
        </Link>
      </Button>

      {game.isHidden ? (
        <Button variant="ghost" size="xs" onClick={() => void handleUnhide()} disabled={pending}>
          {pending ? <LoaderCircle className="animate-spin" /> : <Eye />}
          Unhide
        </Button>
      ) : (
        <Button variant="ghost" size="xs" onClick={() => setHideOpen(true)} disabled={pending}>
          <EyeOff />
          Hide
        </Button>
      )}

      <Dialog open={hideOpen} onOpenChange={setHideOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Hide {game.name}?</DialogTitle>
            <DialogDescription>
              The game and its public reviews disappear from the catalog. This is audited.
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={handleHide}>
            <Textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Reason (required, at least 3 characters)"
              minLength={3}
              maxLength={500}
              required
            />
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setHideOpen(false)}
                disabled={pending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={pending || reason.trim().length < 3}
              >
                {pending ? <LoaderCircle className="animate-spin" /> : null}
                Hide game
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
