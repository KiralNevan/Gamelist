import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, LibraryBig, MessageSquareText, UserRound } from "lucide-react";
import { Pagination } from "@/components/games/pagination";
import { PublicLibraryGrid } from "@/components/profile/public-library-grid";
import { ProfileShareButton } from "@/components/profile/profile-share-button";
import { ProfileStats } from "@/components/profile/profile-stats";
import { ReviewList } from "@/components/reviews/review-list";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth-guard";
import { getPublicLibrary, getPublicProfile, getPublicReviews } from "@/lib/services/profiles";
import { getUserStats } from "@/lib/services/stats";

export const dynamic = "force-dynamic";

type ProfileTab = "library" | "reviews";

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function initials(name: string, username: string) {
  return (name || username).trim().slice(0, 2).toUpperCase() || "GL";
}

function pageHref(username: string, tab: ProfileTab, page: number) {
  const params = new URLSearchParams();
  if (tab !== "library") params.set("tab", tab);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/users/${username}?${query}` : `/users/${username}`;
}

export async function generateMetadata({
  params,
}: PageProps<"/users/[username]">): Promise<Metadata> {
  const { username } = await params;
  const profile = await getPublicProfile(username);

  if (!profile) {
    return { title: "Profile not found" };
  }

  const description =
    profile.bio ??
    `${profile.name} (@${profile.username}) tracks games, ratings, and reviews on GameList.`;

  return {
    title: `${profile.name} (@${profile.username})`,
    description,
    openGraph: {
      title: `${profile.name} on GameList`,
      description,
      type: "profile",
      url: `/users/${profile.username}`,
      images: profile.image ? [profile.image] : undefined,
    },
  };
}

export default async function PublicProfilePage({
  params,
  searchParams,
}: PageProps<"/users/[username]">) {
  const [{ username }, query] = await Promise.all([params, searchParams]);
  const profile = await getPublicProfile(username);

  if (!profile) {
    notFound();
  }

  const viewer = await getCurrentUser();
  const isOwner = viewer?.id === profile.id;
  const tab: ProfileTab = first(query.tab) === "reviews" ? "reviews" : "library";
  const page = Math.max(1, Number(first(query.page)) || 1);

  const [stats, library, reviews] = await Promise.all([
    getUserStats(profile.id),
    getPublicLibrary(profile.id, {
      page: tab === "library" ? page : 1,
      pageSize: tab === "library" ? 24 : 1,
    }),
    getPublicReviews(profile.id, viewer?.id ?? null, {
      page: tab === "reviews" ? page : 1,
      pageSize: tab === "reviews" ? 10 : 1,
    }),
  ]);

  const joinedAt = new Intl.DateTimeFormat("en", {
    month: "long",
    year: "numeric",
  }).format(new Date(profile.createdAt));

  return (
    <div>
      <section className="border-border/60 relative isolate overflow-hidden border-b">
        <div className="hero-grid pointer-events-none absolute inset-0 -z-20 opacity-40" />
        <div className="hero-glow pointer-events-none absolute inset-0 -z-10" />

        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <Avatar className="border-border/70 size-20 border shadow-2xl shadow-black/40 sm:size-24">
                {profile.image ? <AvatarImage src={profile.image} alt="" /> : null}
                <AvatarFallback className="bg-primary text-primary-foreground text-xl font-semibold">
                  {initials(profile.name, profile.username)}
                </AvatarFallback>
              </Avatar>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-heading text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
                    {profile.name}
                  </h1>
                  <Badge variant="secondary">
                    <UserRound className="size-3" />
                    Public profile
                  </Badge>
                </div>
                <p className="text-muted-foreground mt-1 text-sm">@{profile.username}</p>
                {profile.bio ? (
                  <p className="text-muted-foreground mt-3 max-w-xl text-sm leading-6">
                    {profile.bio}
                  </p>
                ) : (
                  <p className="text-muted-foreground mt-3 max-w-xl text-sm leading-6">
                    No bio yet.
                  </p>
                )}
                <p className="text-muted-foreground mt-3 inline-flex items-center gap-1.5 text-xs">
                  <CalendarDays className="size-3.5" />
                  Joined {joinedAt}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <ProfileShareButton username={profile.username} />
              {isOwner ? (
                <Button asChild size="sm" variant="ghost">
                  <Link href="/settings">Edit profile</Link>
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <ProfileStats stats={stats} />

        <div className="border-border/60 mt-8 flex items-center gap-1 border-b">
          <Link
            href={pageHref(profile.username, "library", 1)}
            className={`inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors ${
              tab === "library"
                ? "border-primary text-foreground"
                : "text-muted-foreground hover:text-foreground border-transparent"
            }`}
          >
            <LibraryBig className="size-4" />
            Library
            <span className="text-muted-foreground text-xs">{library.total}</span>
          </Link>
          <Link
            href={pageHref(profile.username, "reviews", 1)}
            className={`inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors ${
              tab === "reviews"
                ? "border-primary text-foreground"
                : "text-muted-foreground hover:text-foreground border-transparent"
            }`}
          >
            <MessageSquareText className="size-4" />
            Reviews
            <span className="text-muted-foreground text-xs">{reviews.total}</span>
          </Link>
        </div>

        <div className="mt-6">
          {tab === "library" ? (
            <PublicLibraryGrid library={library} />
          ) : (
            <ReviewList reviews={reviews.items} />
          )}
        </div>

        <Pagination
          page={tab === "library" ? library.page : reviews.page}
          totalPages={tab === "library" ? library.totalPages : reviews.totalPages}
          basePath={`/users/${profile.username}`}
          params={{ tab: tab === "library" ? undefined : "reviews" }}
        />
      </div>
    </div>
  );
}
