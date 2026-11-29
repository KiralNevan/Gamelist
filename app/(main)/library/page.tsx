import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Clock3, LibraryBig, SearchX, Star } from "lucide-react";
import { LibraryEntryCard } from "@/components/library/library-entry-card";
import { LibraryToolbar } from "@/components/library/library-toolbar";
import { Pagination } from "@/components/games/pagination";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth-guard";
import { GAME_STATUS_OPTIONS, type GameStatusValue } from "@/lib/game-status";
import { getUserLibrary, type LibrarySort } from "@/lib/services/library";
import { getUserStats } from "@/lib/services/stats";
import { libraryStatusSchema } from "@/lib/validations/library";

export const metadata: Metadata = {
  title: "My library",
  description: "Your tracked games, ratings, hours, and private notes.",
};

export const dynamic = "force-dynamic";

const sortValues: LibrarySort[] = ["recent", "name", "rating", "hours"];

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function libraryHref({ status, q, sort }: { status?: string; q?: string; sort?: string }) {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (q) params.set("q", q);
  if (sort && sort !== "recent") params.set("sort", sort);
  const query = params.toString();
  return query ? `/library?${query}` : "/library";
}

export default async function LibraryPage({ searchParams }: PageProps<"/library">) {
  const user = await requireUser();
  const params = await searchParams;
  const rawStatus = first(params.status);
  const parsedStatus = libraryStatusSchema.safeParse(rawStatus);
  const status = parsedStatus.success ? parsedStatus.data : undefined;
  const q = first(params.q)?.trim().slice(0, 100) ?? "";
  const rawSort = first(params.sort);
  const sort: LibrarySort = sortValues.includes(rawSort as LibrarySort)
    ? (rawSort as LibrarySort)
    : "recent";
  const page = Math.max(1, Number(first(params.page)) || 1);

  const [library, stats] = await Promise.all([
    getUserLibrary(user.id, {
      status,
      q: q || undefined,
      sort,
      page,
      pageSize: 24,
    }),
    getUserStats(user.id),
  ]);

  const hasFilters = Boolean(q || status);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-muted-foreground text-[0.68rem] font-medium tracking-[0.2em] uppercase">
            Your collection
          </p>
          <h1 className="font-heading mt-3 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
            My library
          </h1>
          <p className="text-muted-foreground mt-3 text-sm leading-6">
            {stats.totalGames} {stats.totalGames === 1 ? "game" : "games"} tracked
            {stats.totalGames > 0 ? " · private notes stay here" : ""}.
          </p>
        </div>
        <Button asChild variant="outline" size="sm" className="w-fit">
          <Link href="/games">Browse catalog</Link>
        </Button>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="border-border/70 bg-card/40 rounded-xl border p-4">
          <LibraryBig className="text-primary size-4" />
          <p className="mt-3 text-2xl font-semibold tracking-tight">{stats.totalGames}</p>
          <p className="text-muted-foreground text-xs">Games tracked</p>
        </div>
        <div className="border-border/70 bg-card/40 rounded-xl border p-4">
          <Clock3 className="text-primary size-4" />
          <p className="mt-3 text-2xl font-semibold tracking-tight">
            {stats.totalHours.toLocaleString()}
          </p>
          <p className="text-muted-foreground text-xs">Hours played</p>
        </div>
        <div className="border-border/70 bg-card/40 rounded-xl border p-4">
          <Star className="text-primary size-4" />
          <p className="mt-3 text-2xl font-semibold tracking-tight">
            {stats.averageRating !== null ? `${stats.averageRating.toFixed(1)}/10` : "—"}
          </p>
          <p className="text-muted-foreground text-xs">Average rating · {stats.ratedCount} rated</p>
        </div>
        <div className="border-border/70 bg-card/40 rounded-xl border p-4">
          <CheckCircle2 className="text-primary size-4" />
          <p className="mt-3 text-2xl font-semibold tracking-tight">{stats.completedThisYear}</p>
          <p className="text-muted-foreground text-xs">Completed this year</p>
        </div>
      </div>

      <div className="mt-8">
        <LibraryToolbar q={q} sort={sort} status={status ?? ""} />
      </div>

      <div className="mt-4 flex gap-1 overflow-x-auto pb-1">
        <Link
          href={libraryHref({ q, sort })}
          className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
            !status
              ? "border-primary/30 bg-primary/10 text-primary"
              : "border-border/70 text-muted-foreground hover:border-border hover:text-foreground"
          }`}
        >
          All · {stats.totalGames}
        </Link>
        {GAME_STATUS_OPTIONS.map((option) => {
          const count = stats.byStatus[option.value as GameStatusValue] ?? 0;

          return (
            <Link
              key={option.value}
              href={libraryHref({
                status: option.value,
                q,
                sort,
              })}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                status === option.value
                  ? "border-primary/30 bg-primary/10 text-primary"
                  : "border-border/70 text-muted-foreground hover:border-border hover:text-foreground"
              }`}
            >
              {option.label} · {count}
            </Link>
          );
        })}
      </div>

      {library.items.length > 0 ? (
        <>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {library.items.map((entry) => (
              <LibraryEntryCard key={entry.id} entry={entry} />
            ))}
          </div>
          <Pagination
            page={library.page}
            totalPages={library.totalPages}
            basePath="/library"
            params={{
              q,
              sort: sort === "recent" ? undefined : sort,
              status,
            }}
          />
        </>
      ) : stats.totalGames === 0 ? (
        <div className="border-border/70 bg-card/40 mt-6 flex flex-col items-center rounded-2xl border px-6 py-16 text-center">
          <div className="bg-muted text-muted-foreground grid size-12 place-items-center rounded-full">
            <LibraryBig className="size-5" />
          </div>
          <h2 className="font-heading mt-5 text-xl font-semibold">Your library is empty.</h2>
          <p className="text-muted-foreground mt-2 max-w-sm text-sm leading-6">
            Start with a game you are already playing. Status is enough; the rest can wait.
          </p>
          <Button asChild className="mt-5">
            <Link href="/games">Find your first game</Link>
          </Button>
        </div>
      ) : (
        <div className="border-border/70 bg-card/40 mt-6 flex flex-col items-center rounded-2xl border px-6 py-16 text-center">
          <div className="bg-muted text-muted-foreground grid size-12 place-items-center rounded-full">
            <SearchX className="size-5" />
          </div>
          <h2 className="font-heading mt-5 text-xl font-semibold">Nothing matched this view.</h2>
          <p className="text-muted-foreground mt-2 max-w-sm text-sm leading-6">
            Try a different status or clear the search.
          </p>
          {hasFilters ? (
            <Button asChild className="mt-5" variant="outline">
              <Link href="/library">Clear filters</Link>
            </Button>
          ) : null}
        </div>
      )}
    </div>
  );
}
