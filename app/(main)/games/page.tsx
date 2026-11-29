import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";
import { GameCard } from "@/components/games/game-card";
import { GameFilters } from "@/components/games/game-filters";
import { Pagination } from "@/components/games/pagination";
import { Button } from "@/components/ui/button";
import { listFilterOptions, listGames } from "@/lib/services/games";
import { parseGameListQuery } from "@/lib/validations/games";

export const metadata: Metadata = {
  title: "Browse games",
  description: "Search the GameList catalog by title, genre, and platform. Track what you play.",
};

export const dynamic = "force-dynamic";

export default async function GamesPage({ searchParams }: PageProps<"/games">) {
  const params = await searchParams;
  const query = parseGameListQuery(params);
  const [result, filters] = await Promise.all([listGames(query), listFilterOptions()]);

  const paginationParams = {
    q: query.q,
    genre: query.genre,
    platform: query.platform,
    sort: query.sort === "popular" ? undefined : query.sort,
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <p className="text-muted-foreground text-[0.68rem] font-medium tracking-[0.2em] uppercase">
            The catalog
          </p>
          <h1 className="font-heading mt-3 text-3xl font-semibold tracking-[-0.04em] text-balance sm:text-4xl">
            Find your next game.
          </h1>
          <p className="text-muted-foreground mt-3 text-sm leading-6">
            {result.total.toLocaleString()} games, one backlog. Search by title or narrow it down by
            genre and platform.
          </p>
        </div>
        <Button asChild variant="outline" size="sm" className="w-fit">
          <Link href="/">Back to home</Link>
        </Button>
      </div>

      <div className="mt-8">
        <GameFilters genres={filters.genres} platforms={filters.platforms} />
      </div>

      {result.items.length > 0 ? (
        <>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {result.items.map((game, index) => (
              <GameCard key={game.id} game={game} priority={index < 6} />
            ))}
          </div>
          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            basePath="/games"
            params={paginationParams}
          />
        </>
      ) : (
        <div className="border-border/70 bg-card/40 mt-8 flex flex-col items-center rounded-2xl border px-6 py-16 text-center">
          <div className="bg-muted text-muted-foreground grid size-12 place-items-center rounded-full">
            <SearchX className="size-5" />
          </div>
          <h2 className="font-heading mt-5 text-xl font-semibold">No games matched that search.</h2>
          <p className="text-muted-foreground mt-2 max-w-sm text-sm leading-6">
            Try a shorter title, remove a filter, or browse the whole catalog.
          </p>
          <Button asChild className="mt-5" variant="outline">
            <Link href="/games">Clear filters</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
