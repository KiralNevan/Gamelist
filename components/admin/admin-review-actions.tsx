"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LoaderCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteAdminReview, hideAdminReview, unhideAdminReview } from "@/lib/actions/admin/reviews";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

export function AdminReviewActions({
  review,
}: {
  review: { id: string; isHidden: boolean; author: string };
}) {
  const router = useRouter();
  const [hideOpen, setHideOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);

  async function handleHide(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const result = await hideAdminReview({ reviewId: review.id, reason });

    if (!result.ok) {
      toast.error(result.error.message);
      setPending(false);
      return;
    }

    toast.success("Review hidden.");
    setHideOpen(false);
    setPending(false);
    router.refresh();
  }

  async function handleUnhide() {
    setPending(true);
    const result = await unhideAdminReview({ reviewId: review.id });

    if (!result.ok) {
      toast.error(result.error.message);
      setPending(false);
      return;
    }

    toast.success("Review is public again.");
    setPending(false);
    router.refresh();
  }

  async function handleDelete() {
    setPending(true);
    const result = await deleteAdminReview({ reviewId: review.id });

    if (!result.ok) {
      toast.error(result.error.message);
      setPending(false);
      return;
    }

    toast.success("Review deleted.");
    setDeleteOpen(false);
    setPending(false);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap gap-2">
      {review.isHidden ? (
        <Button variant="outline" size="sm" onClick={() => void handleUnhide()} disabled={pending}>
          {pending ? <LoaderCircle className="animate-spin" /> : <Eye />}
          Unhide
        </Button>
      ) : (
        <Button variant="ghost" size="sm" onClick={() => setHideOpen(true)} disabled={pending}>
          <EyeOff />
          Hide
        </Button>
      )}

      <Button
        variant="ghost"
        size="sm"
        className="text-destructive"
        onClick={() => setDeleteOpen(true)}
        disabled={pending}
      >
        <Trash2 />
        Delete
      </Button>

      <Dialog open={hideOpen} onOpenChange={setHideOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Hide this review?</DialogTitle>
            <DialogDescription>
              It disappears from public pages. The author sees a moderator badge. This is audited.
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
                Hide review
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete permanently?</AlertDialogTitle>
            <AlertDialogDescription>
              This deletes {review.author}&apos;s review. It cannot be undone and will be recorded
              in the audit log.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                void handleDelete();
              }}
              disabled={pending}
              className="bg-destructive hover:bg-destructive/90 text-white"
            >
              {pending ? <LoaderCircle className="animate-spin" /> : null}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
