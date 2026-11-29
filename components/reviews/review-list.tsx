import Link from "next/link";
import { MessageSquareText, Star } from "lucide-react";
import type { ReviewView } from "@/lib/services/reviews";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

function initials(name: string, username: string | null) {
  const source = (name || username || "GL").trim();
  return source.slice(0, 2).toUpperCase() || "GL";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(value));
}

export function ReviewList({ reviews }: { reviews: ReviewView[] }) {
  if (reviews.length === 0) {
    return (
      <div className="border-border/70 bg-card/30 rounded-2xl border px-6 py-12 text-center">
        <MessageSquareText className="text-muted-foreground mx-auto size-6" />
        <p className="mt-3 text-sm font-medium">No public reviews yet.</p>
        <p className="text-muted-foreground mt-1 text-xs">Be the first to write one.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {reviews.map((review) => {
        const username = review.user.username;

        return (
          <article key={review.id} className="border-border/70 bg-card/40 rounded-2xl border p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <Avatar className="border-border/70 size-9 border">
                  {review.user.image ? <AvatarImage src={review.user.image} alt="" /> : null}
                  <AvatarFallback className="bg-muted text-[0.62rem] font-semibold">
                    {initials(review.user.name, username)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  {username ? (
                    <Link
                      href={`/users/${username}`}
                      className="hover:text-primary text-sm font-medium transition-colors"
                    >
                      {review.user.name}
                    </Link>
                  ) : (
                    <p className="text-sm font-medium">{review.user.name}</p>
                  )}
                  <p className="text-muted-foreground text-xs">
                    @{username ?? "player"} · {formatDate(review.createdAt)} ·{" "}
                    <Link
                      href={`/games/${review.game.slug}#reviews`}
                      className="hover:text-foreground transition-colors"
                    >
                      {review.game.name}
                    </Link>
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {review.rating ? (
                  <span className="border-border/70 bg-background/60 inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs font-medium">
                    <Star className="fill-primary text-primary size-3" />
                    {review.rating}/10
                  </span>
                ) : null}
                {review.isHidden ? <Badge variant="secondary">Hidden</Badge> : null}
              </div>
            </div>

            {review.title ? (
              <h3 className="font-heading mt-4 text-lg font-semibold tracking-[-0.02em]">
                {review.title}
              </h3>
            ) : null}

            {review.containsSpoilers ? (
              <details className="group mt-2">
                <summary className="text-muted-foreground hover:text-foreground cursor-pointer text-sm transition-colors">
                  Contains spoilers — click to reveal
                </summary>
                <p className="text-muted-foreground mt-3 text-sm leading-7 whitespace-pre-line">
                  {review.body}
                </p>
              </details>
            ) : (
              <p className="text-muted-foreground mt-3 text-sm leading-7 whitespace-pre-line">
                {review.body}
              </p>
            )}
          </article>
        );
      })}
    </div>
  );
}
