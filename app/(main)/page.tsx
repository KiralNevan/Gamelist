import Link from "next/link";
import { ArrowRight, LibraryBig, Star, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GameCard } from "@/components/games/game-card";
import { listGames } from "@/lib/services/games";
import { parseGameListQuery } from "@/lib/validations/games";

export const dynamic = "force-dynamic";

const previewEntries = [
  {
    title: "Elden Ring",
    meta: "Action RPG · 2022",
    status: "Playing",
    cover: "bg-[linear-gradient(145deg,#d9a441_0%,#a95624_45%,#331b2d_100%)]",
    statusClass: "bg-primary/10 text-primary",
    dotClass: "bg-primary",
  },
  {
    title: "Hades",
    meta: "Roguelike · 2020",
    status: "9/10",
    cover: "bg-[linear-gradient(145deg,#e95b4c_0%,#9d2f52_48%,#241b3d_100%)]",
    statusClass: "bg-white/5 text-foreground",
    dotClass: "bg-transparent",
  },
  {
    title: "Hollow Knight",
    meta: "Metroidvania · 2017",
    status: "Backlog",
    cover: "bg-[linear-gradient(145deg,#8eb7cf_0%,#43647a_45%,#151c2b_100%)]",
    statusClass: "bg-white/5 text-muted-foreground",
    dotClass: "bg-transparent",
  },
] as const;

const features = [
  {
    icon: LibraryBig,
    title: "One backlog, every platform",
    body: "PC, PlayStation, Xbox, Switch, and handhelds in the same library — not five different wishlists.",
  },
  {
    icon: Star,
    title: "Rate the run, not the hype",
    body: "A 1–10 score, hours played, and private notes. Status tells the story; the rating is yours.",
  },
  {
    icon: UserRound,
    title: "A profile worth sharing",
    body: "Public stats, reviews, and a library link you can send anywhere. Your taste, without the noise.",
  },
] as const;

type HomeGame = Awaited<ReturnType<typeof listGames>>["items"][number];

function HomeShelf({
  kicker,
  title,
  href,
  games,
}: {
  kicker: string;
  title: string;
  href: string;
  games: HomeGame[];
}) {
  if (games.length === 0) return null;

  return (
    <section className="border-border/60 border-b">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-muted-foreground text-[0.68rem] font-medium tracking-[0.2em] uppercase">
              {kicker}
            </p>
            <h2 className="font-heading mt-2 text-2xl font-semibold tracking-[-0.03em] text-balance sm:text-3xl">
              {title}
            </h2>
          </div>
          <Link
            href={href}
            className="text-muted-foreground hover:text-primary inline-flex shrink-0 items-center gap-1.5 text-sm transition-colors"
          >
            View all
            <ArrowRight className="size-3.5" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {games.map((game, index) => (
            <GameCard key={game.id} game={game} priority={index < 3} />
          ))}
        </div>
      </div>
    </section>
  );
}

export default async function HomePage() {
  const [popular, recent] = await Promise.all([
    listGames(parseGameListQuery({ sort: "popular", page: "1" })),
    listGames(parseGameListQuery({ sort: "newest", page: "1" })),
  ]);

  const popularGames = popular.items.slice(0, 6);
  const recentGames = recent.items.slice(0, 6);

  return (
    <>
      <section className="border-border/60 relative isolate overflow-hidden border-b">
        <div className="hero-grid pointer-events-none absolute inset-0 -z-20 opacity-60" />
        <div className="hero-glow pointer-events-none absolute inset-0 -z-10" />

        <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 pt-16 pb-20 sm:px-6 sm:pt-24 lg:grid-cols-[1.08fr_0.92fr] lg:px-8 lg:pb-28">
          <div>
            <div className="text-muted-foreground mb-6 flex items-center gap-2 text-[0.68rem] font-medium tracking-[0.2em] uppercase">
              <span className="bg-primary size-1.5 rounded-full shadow-[0_0_12px_var(--primary)]" />
              One library · every platform
            </div>

            <h1 className="font-heading text-foreground max-w-3xl text-5xl leading-[0.98] font-semibold tracking-[-0.055em] text-balance sm:text-6xl lg:text-7xl">
              Track every game.
              <br />
              Remember every <span className="text-primary">run.</span>
            </h1>

            <p className="text-muted-foreground mt-6 max-w-xl text-base leading-7 sm:text-lg">
              Your backlog, ratings, and reviews — finally in one calm place. Built for PC, console,
              and handheld players who care about the games they finish.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button asChild size="lg" className="h-10 px-4">
                <Link href="/games">
                  Browse games
                  <ArrowRight />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-10 px-4">
                <Link href="/register">Create free account</Link>
              </Button>
            </div>

            <p className="text-muted-foreground mt-5 text-xs">
              Free to browse · Google or email sign-in · No credit card
            </p>
          </div>

          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="bg-primary/10 absolute -inset-10 -z-10 rounded-full blur-3xl" />

            <div className="border-border/80 bg-card/80 overflow-hidden rounded-2xl border shadow-2xl shadow-black/50 backdrop-blur">
              <div className="border-border/70 flex items-start justify-between gap-4 border-b px-5 py-4">
                <div>
                  <p className="text-muted-foreground text-[0.68rem] font-medium tracking-[0.18em] uppercase">
                    Your library
                  </p>
                  <p className="text-foreground mt-1 text-sm font-medium">
                    A snapshot of the backlog
                  </p>
                </div>
                <Badge variant="secondary" className="rounded-full">
                  Preview
                </Badge>
              </div>

              <div className="space-y-2.5 p-4">
                {previewEntries.map((entry) => (
                  <div
                    key={entry.title}
                    className="border-border/60 bg-background/45 flex items-center gap-3 rounded-xl border p-3"
                  >
                    <div className={`h-12 w-9 shrink-0 rounded-md ${entry.cover} shadow-inner`} />
                    <div className="min-w-0 flex-1">
                      <p className="text-foreground truncate text-sm font-medium">{entry.title}</p>
                      <p className="text-muted-foreground truncate text-xs">{entry.meta}</p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-1 text-[0.68rem] font-medium ${entry.statusClass}`}
                    >
                      <span className={`size-1.5 rounded-full ${entry.dotClass}`} />
                      {entry.status}
                    </span>
                  </div>
                ))}
              </div>

              <div className="divide-border/70 border-border/70 bg-background/30 grid grid-cols-2 divide-x border-t">
                <div className="px-4 py-3">
                  <p className="text-foreground text-lg font-semibold tracking-tight">500+</p>
                  <p className="text-muted-foreground text-[0.68rem] tracking-[0.14em] uppercase">
                    games at launch
                  </p>
                </div>
                <div className="px-4 py-3">
                  <p className="text-foreground text-lg font-semibold tracking-tight">RAWG</p>
                  <p className="text-muted-foreground text-[0.68rem] tracking-[0.14em] uppercase">
                    metadata source
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-border/60 bg-card/15 border-b">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
          <div className="max-w-2xl">
            <p className="text-muted-foreground text-[0.68rem] font-medium tracking-[0.2em] uppercase">
              Built for the way you play
            </p>
            <h2 className="font-heading mt-3 text-3xl font-semibold tracking-[-0.035em] text-balance sm:text-4xl">
              Less tab-hopping. More finishing.
            </h2>
          </div>

          <div className="mt-8 grid gap-3 md:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <div
                  key={feature.title}
                  className="border-border/70 bg-background/40 hover:border-primary/30 hover:bg-card/60 rounded-2xl border p-5 transition-colors"
                >
                  <div className="border-border/70 bg-card text-primary mb-5 grid size-9 place-items-center rounded-lg border">
                    <Icon className="size-4" />
                  </div>
                  <h3 className="text-foreground text-sm font-semibold tracking-tight">
                    {feature.title}
                  </h3>
                  <p className="text-muted-foreground mt-2 text-sm leading-6">{feature.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <HomeShelf
        kicker="Popular right now"
        title="What players are adding"
        href="/games?sort=popular"
        games={popularGames}
      />

      <HomeShelf
        kicker="Fresh in the catalog"
        title="Recently imported"
        href="/games?sort=newest"
        games={recentGames}
      />

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="border-border/70 bg-card/60 flex flex-col items-start justify-between gap-6 rounded-2xl border p-6 sm:p-8 lg:flex-row lg:items-center">
          <div>
            <p className="text-muted-foreground text-[0.68rem] font-medium tracking-[0.2em] uppercase">
              The first entry is the hardest
            </p>
            <h2 className="font-heading mt-2 text-2xl font-semibold tracking-[-0.03em] text-balance sm:text-3xl">
              Start with the games you already own.
            </h2>
            <p className="text-muted-foreground mt-2 max-w-xl text-sm leading-6">
              Pick a status, leave the optional fields empty, and come back later. Your backlog does
              not need to be perfect to be useful.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/games">Find a game</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/register">Make it yours</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
