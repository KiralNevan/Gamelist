"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle, MessageSquareText, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createReview, deleteReview, updateReview } from "@/lib/actions/reviews";
import type { ReviewView } from "@/lib/services/reviews";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type FieldErrors = Record<string, string[] | undefined>;

export function ReviewForm({
  gameId,
  gameSlug,
  initialReview,
  isAuthenticated,
}: {
  gameId: string;
  gameSlug: string;
  initialReview: ReviewView | null;
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const [review, setReview] = useState<ReviewView | null>(initialReview);
  const [title, setTitle] = useState(initialReview?.title ?? "");
  const [body, setBody] = useState(initialReview?.body ?? "");
  const [containsSpoilers, setContainsSpoilers] = useState(
    initialReview?.containsSpoilers ?? false,
  );
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setSaving(true);

    const input = {
      title: title.trim() || null,
      body,
      containsSpoilers,
    };

    const result = review
      ? await updateReview(review.id, input)
      : await createReview({ gameId, ...input });

    if (!result.ok) {
      setFieldErrors(result.error.fieldErrors ?? {});
      toast.error(result.error.message);
      setSaving(false);
      return;
    }

    setReview(result.data);
    setTitle(result.data.title ?? "");
    setBody(result.data.body);
    setContainsSpoilers(result.data.containsSpoilers);
    setSaving(false);
    toast.success(review ? "Review updated." : "Review published.");
    router.refresh();
  }

  async function handleDelete() {
    if (!review) return;
    if (!window.confirm("Delete this review permanently?")) return;

    setRemoving(true);
    const result = await deleteReview(review.id);

    if (!result.ok) {
      toast.error(result.error.message);
      setRemoving(false);
      return;
    }

    setReview(null);
    setTitle("");
    setBody("");
    setContainsSpoilers(false);
    setRemoving(false);
    toast.success("Review deleted.");
    router.refresh();
  }

  if (!isAuthenticated) {
    return (
      <Card className="border-border/70 bg-card/60">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquareText className="text-primary size-4" />
            Write a review
          </CardTitle>
          <CardDescription>
            Share what worked, what did not, and who should play it.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline" className="w-full">
            <Link href={`/login?next=${encodeURIComponent(`/games/${gameSlug}`)}`}>
              Sign in to review
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/70 bg-card/60">
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <MessageSquareText className="text-primary size-4" />
              {review ? "Your review" : "Write a review"}
            </CardTitle>
            <CardDescription>Reviews are public. Library notes stay private.</CardDescription>
          </div>
          {review?.isHidden ? <Badge variant="secondary">Hidden by moderator</Badge> : null}
        </div>
      </CardHeader>

      <CardContent>
        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <div className="space-y-2">
            <label htmlFor="review-title" className="text-sm font-medium">
              Title <span className="text-muted-foreground">(optional)</span>
            </label>
            <Input
              id="review-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="A short verdict"
              maxLength={120}
              className="h-10"
            />
            {fieldErrors.title?.[0] ? (
              <p className="text-destructive text-xs">{fieldErrors.title[0]}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label htmlFor="review-body" className="text-sm font-medium">
              Review
            </label>
            <Textarea
              id="review-body"
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder="What did you think? At least 20 characters."
              className="min-h-32 resize-y"
              maxLength={5000}
            />
            <div className="flex items-center justify-between gap-2">
              {fieldErrors.body?.[0] ? (
                <p className="text-destructive text-xs">{fieldErrors.body[0]}</p>
              ) : (
                <span />
              )}
              <span className="text-muted-foreground text-xs">{body.length}/5000</span>
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm">
            <Checkbox
              checked={containsSpoilers}
              onCheckedChange={(checked) => setContainsSpoilers(checked === true)}
            />
            Contains spoilers
          </label>

          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={saving}>
              {saving ? <LoaderCircle className="animate-spin" /> : null}
              {review ? "Update review" : "Publish review"}
            </Button>
            {review ? (
              <Button
                type="button"
                variant="ghost"
                className="text-muted-foreground"
                onClick={() => void handleDelete()}
                disabled={removing}
              >
                {removing ? <LoaderCircle className="animate-spin" /> : <Trash2 />}
                Delete
              </Button>
            ) : null}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
