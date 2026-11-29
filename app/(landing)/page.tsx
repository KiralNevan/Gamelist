import type { Metadata } from "next";
import { EditorialLanding, type LandingGame } from "@/components/ui/daytake-photo-landing";
import { listGames } from "@/lib/services/games";
import { parseGameListQuery } from "@/lib/validations/games";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "GameList — Good games. Better backlog.",
  description:
    "A calmer home for the games you care about. Track your backlog, rate what you finish, and find your next favorite world.",
  openGraph: {
    title: "GameList — Good games. Better backlog.",
    description: "Track every game. Rate every run. Find your next favorite world.",
  },
};

export default async function LandingPage() {
  const [popular, recent] = await Promise.all([
    listGames(parseGameListQuery({ sort: "popular", page: "1" })),
    listGames(parseGameListQuery({ sort: "newest", page: "1" })),
  ]);

  const byId = new Map<string, LandingGame>();

  for (const game of [...popular.items, ...recent.items]) {
    byId.set(game.id, game);
  }

  const games = [...byId.values()];

  return <EditorialLanding games={games} totalGames={popular.total} />;
}
