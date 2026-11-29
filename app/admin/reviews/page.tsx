import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminReviewActions } from "@/components/admin/admin-review-actions";
import { Pagination } from "@/components/games/pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listAdminReviews } from "@/lib/services/admin/reviews";

export const metadata: Metadata = { title: "Reviews" };
export const dynamic = "force-dynamic";

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminReviewsPage({ searchParams }: PageProps<"/admin/reviews">) {
  const params = await searchParams;
  const q = first(params.q)?.trim().slice(0, 100) ?? "";
  const page = Math.max(1, Number(first(params.page)) || 1);
  const hidden = first(params.hidden) === "1" ? true : undefined;
  const result = await listAdminReviews({ q: q || undefined, page, hidden });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        kicker="Moderation"
        title="Reviews"
        description="Hide or delete content with a reason. Authors keep visibility of their own hidden review."
        actions={
          <>
            <Button asChild size="sm" variant={hidden ? "secondary" : "outline"}>
              <Link href="/admin/reviews?hidden=1">Hidden only</Link>
            </Button>
            <Button asChild size="sm" variant={hidden ? "outline" : "secondary"}>
              <Link href="/admin/reviews">All reviews</Link>
            </Button>
          </>
        }
      />

      <form action="/admin/reviews" method="get" className="flex flex-col gap-2 sm:flex-row">
        {hidden ? <input type="hidden" name="hidden" value="1" /> : null}
        <div className="relative flex-1">
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            name="q"
            defaultValue={q}
            placeholder="Search review, author, or game…"
            className="bg-background/60 h-9 pl-9"
          />
        </div>
        <Button type="submit" variant="outline" className="h-9">
          Search
        </Button>
      </form>

      <div className="space-y-3">
        {result.items.map((review) => (
          <article key={review.id} className="border-border/70 bg-card/40 rounded-xl border p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium">
                    {review.user.name}{" "}
                    <span className="text-muted-foreground">@{review.user.username}</span>
                  </p>
                  {review.isHidden ? (
                    <Badge variant="secondary">Hidden</Badge>
                  ) : (
                    <Badge variant="outline">Public</Badge>
                  )}
                </div>
                <p className="text-muted-foreground mt-1 text-xs">
                  on{" "}
                  <Link
                    href={`/games/${review.game.slug}`}
                    className="hover:text-foreground underline underline-offset-4"
                  >
                    {review.game.name}
                  </Link>{" "}
                  · {new Date(review.createdAt).toLocaleDateString()}
                </p>
                {review.title ? (
                  <h3 className="font-heading mt-3 text-base font-semibold">{review.title}</h3>
                ) : null}
                <p className="text-muted-foreground mt-2 line-clamp-3 text-sm leading-6 whitespace-pre-line">
                  {review.body}
                </p>
                {review.moderationReason ? (
                  <p className="text-muted-foreground mt-2 text-xs">
                    Reason: {review.moderationReason}
                  </p>
                ) : null}
              </div>

              <AdminReviewActions
                review={{
                  id: review.id,
                  isHidden: review.isHidden,
                  author: review.user.username,
                }}
              />
            </div>
          </article>
        ))}
      </div>

      {result.items.length === 0 ? (
        <div className="border-border/70 bg-card/30 text-muted-foreground rounded-xl border p-8 text-center text-sm">
          No reviews matched this view.
        </div>
      ) : null}

      <Pagination
        page={result.page}
        totalPages={result.totalPages}
        basePath="/admin/reviews"
        params={{ q, hidden: hidden ? "1" : undefined }}
      />
    </div>
  );
}
