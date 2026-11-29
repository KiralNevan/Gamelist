import Image from "next/image";
import Link from "next/link";
import { Gamepad2, Star } from "lucide-react";
import type { GameCard as GameCardData } from "@/lib/services/games";

function yearOf(value: string | null) {
  if (!value) return null;
  const year = new Date(value).getFullYear();
  return Number.isNaN(year) ? null : year;
}

export function GameCard({ game, priority = false }: { game: GameCardData; priority?: boolean }) {
  const year = yearOf(game.releasedAt);

  return (
    <article className="group min-w-0">
      <Link
        href={`/games/${game.slug}`}
        className="border-border/70 bg-card/50 hover:border-primary/40 hover:bg-card block overflow-hidden rounded-xl border transition-all duration-300 hover:-translate-y-1"
      >
        <div className="bg-muted relative aspect-[3/4] overflow-hidden">
          {game.coverUrl ? (
            <Image
              src={game.coverUrl}
              alt={`${game.name} cover`}
              fill
              priority={priority}
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            />
          ) : (
            <div className="grid h-full place-items-center bg-[radial-gradient(circle_at_30%_20%,color-mix(in_oklch,var(--primary)_25%,transparent),transparent_70%)]">
              <Gamepad2 className="text-muted-foreground size-8" />
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 to-transparent" />
          {game.rawgRating !== null ? (
            <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/65 px-2 py-1 text-[0.65rem] font-medium text-white backdrop-blur">
              <Star className="fill-primary text-primary size-3" />
              {game.rawgRating.toFixed(1)}
            </span>
          ) : null}
        </div>

        <div className="space-y-1.5 p-3">
          <h3 className="text-foreground group-hover:text-primary line-clamp-2 text-sm leading-5 font-medium transition-colors">
            {game.name}
          </h3>
          <p className="text-muted-foreground truncate text-xs">
            {[year, game.genres[0]?.name].filter(Boolean).join(" · ") || "Unknown release"}
          </p>
        </div>
      </Link>
    </article>
  );
}
