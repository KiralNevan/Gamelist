import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Gamepad2, MessageSquareText, Star } from "lucide-react";
import { LibraryPanel } from "@/components/library/library-panel";
import { Pagination } from "@/components/games/pagination";
import { ReviewForm } from "@/components/reviews/review-form";
import { ReviewList } from "@/components/reviews/review-list";
import { Badge } from "@/components/ui/badge";
import { getCurrentUser } from "@/lib/auth-guard";
import { getGameBySlug } from "@/lib/services/games";
import { getLibraryEntry } from "@/lib/services/library";
import { getGameReviews, getReviewForGame } from "@/lib/services/reviews";

export const dynamic = "force-dynamic";

function releasedLabel(value: string | null) {
  if (!value) return "Release date unknown";
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(value));
}

export async function generateMetadata({ params }: PageProps<"/games/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const game = await getGameBySlug(slug);

  if (!game) {
    return { title: "Game not found" };
  }

  return {
    title: game.name,
    description:
      game.description?.slice(0, 155) ??
      `Track ${game.name}, rate it, and read community reviews on GameList.`,
  };
}

export default async function GameDetailPage({ params, searchParams }: PageProps<"/games/[slug]">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const user = await getCurrentUser();
  const game = await getGameBySlug(slug);

  if (!game) {
    notFound();
  }

  const rawReviewPage = Array.isArray(query.reviewPage) ? query.reviewPage[0] : query.reviewPage;
  const reviewPage = Math.max(1, Number(rawReviewPage) || 1);

  const [entry, ownReview, reviews] = await Promise.all([
    user ? getLibraryEntry(user.id, game.id) : Promise.resolve(null),
    user ? getReviewForGame(user.id, game.id) : Promise.resolve(null),
    getGameReviews(game.id, { page: reviewPage }),
  ]);

  return (
    <div className="pb-16">
      <section className="border-border/60 relative isolate overflow-hidden border-b">
        {game.backgroundUrl || game.coverUrl ? (
          <Image
            src={game.backgroundUrl ?? game.coverUrl!}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover opacity-25"
          />
        ) : null}
        <div className="from-background via-background/85 to-background/40 absolute inset-0 bg-gradient-to-r" />
        <div className="from-background via-background/20 absolute inset-0 bg-gradient-to-t to-transparent" />

        <div className="relative mx-auto max-w-7xl px-4 pt-8 pb-12 sm:px-6 lg:px-8">
          <Link
            href="/games"
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            Back to catalog
          </Link>

          <div className="mt-6 grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)_330px] lg:items-start">
            <div className="mx-auto w-full max-w-[220px] lg:mx-0">
              <div className="bg-muted relative aspect-[3/4] overflow-hidden rounded-xl border border-white/10 shadow-2xl shadow-black/50">
                {game.coverUrl ? (
                  <Image
                    src={game.coverUrl}
                    alt={`${game.name} cover`}
                    fill
                    priority
                    sizes="220px"
                    className="object-cover"
                  />
                ) : (
                  <div className="grid h-full place-items-center">
                    <Gamepad2 className="text-muted-foreground size-8" />
                  </div>
                )}
              </div>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap gap-1.5">
                {game.genres.map((genre) => (
                  <Badge key={genre.slug} variant="secondary">
                    {genre.name}
                  </Badge>
                ))}
              </div>

              <h1 className="font-heading mt-4 text-4xl font-semibold tracking-[-0.045em] text-balance sm:text-5xl">
                {game.name}
              </h1>

              <div className="text-muted-foreground mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="size-3.5" />
                  {releasedLabel(game.releasedAt)}
                </span>
                {game.platforms.length > 0 ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Gamepad2 className="size-3.5" />
                    {game.platforms
                      .slice(0, 4)
                      .map((platform) => platform.name)
                      .join(", ")}
                  </span>
                ) : null}
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <div className="border-border/70 bg-card/60 min-w-28 rounded-xl border px-4 py-3">
                  <p className="text-muted-foreground text-[0.62rem] tracking-[0.16em] uppercase">
                    RAWG rating
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-lg font-semibold">
                    {game.rawgRating !== null ? (
                      <>
                        <Star className="fill-primary text-primary size-4" />
                        {game.rawgRating.toFixed(1)}
                      </>
                    ) : (
                      "—"
                    )}
                  </p>
                </div>
                <div className="border-border/70 bg-card/60 min-w-28 rounded-xl border px-4 py-3">
                  <p className="text-muted-foreground text-[0.62rem] tracking-[0.16em] uppercase">
                    Community
                  </p>
                  <p className="mt-1 text-lg font-semibold">
                    {game.communityRating !== null ? `${game.communityRating.toFixed(1)}/10` : "—"}
                  </p>
                  <p className="text-muted-foreground text-[0.62rem]">
                    {game.communityRatingCount}{" "}
                    {game.communityRatingCount === 1 ? "rating" : "ratings"}
                  </p>
                </div>
                <div className="border-border/70 bg-card/60 min-w-28 rounded-xl border px-4 py-3">
                  <p className="text-muted-foreground text-[0.62rem] tracking-[0.16em] uppercase">
                    Reviews
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-lg font-semibold">
                    <MessageSquareText className="text-muted-foreground size-4" />
                    {game.reviewCount}
                  </p>
                </div>
              </div>
            </div>

            <LibraryPanel
              gameId={game.id}
              gameSlug={game.slug}
              initialEntry={entry}
              isAuthenticated={Boolean(user)}
            />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {game.description ? (
          <section className="border-border/60 border-b py-10">
            <h2 className="font-heading text-xl font-semibold tracking-[-0.025em]">
              About this game
            </h2>
            <p className="text-muted-foreground mt-4 max-w-4xl text-sm leading-7 whitespace-pre-line">
              {game.description}
            </p>
          </section>
        ) : null}

        {game.screenshots.length > 0 ? (
          <section className="border-border/60 border-b py-10">
            <h2 className="font-heading text-xl font-semibold tracking-[-0.025em]">Screenshots</h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {game.screenshots.slice(0, 6).map((screenshot, index) => (
                <div
                  key={`${screenshot}-${index}`}
                  className="border-border/70 bg-muted relative aspect-video overflow-hidden rounded-xl border"
                >
                  <Image
                    src={screenshot}
                    alt={`${game.name} screenshot ${index + 1}`}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover transition-transform duration-500 hover:scale-[1.03]"
                  />
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <section id="reviews" className="py-10">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-muted-foreground text-[0.68rem] font-medium tracking-[0.2em] uppercase">
                Community
              </p>
              <h2 className="font-heading mt-2 text-2xl font-semibold tracking-[-0.03em]">
                Reviews
              </h2>
            </div>
            <p className="text-muted-foreground text-xs">
              {reviews.total} public review{reviews.total === 1 ? "" : "s"}
            </p>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <ReviewList reviews={reviews.items} />
            <div className="space-y-4">
              <ReviewForm
                gameId={game.id}
                gameSlug={game.slug}
                initialReview={ownReview}
                isAuthenticated={Boolean(user)}
              />
              <Pagination
                page={reviews.page}
                totalPages={reviews.totalPages}
                basePath={`/games/${game.slug}`}
                params={{}}
                pageParam="reviewPage"
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
