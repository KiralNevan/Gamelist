import Image from "next/image";
import Link from "next/link";
import { Clock3, Gamepad2, Heart, Star } from "lucide-react";
import type { PublicLibraryResult } from "@/lib/services/profiles";
import { gameStatusClass, gameStatusLabel } from "@/lib/game-status";

export function PublicLibraryGrid({ library }: { library: PublicLibraryResult }) {
  if (library.items.length === 0) {
    return (
      <div className="border-border/70 bg-card/30 rounded-2xl border px-6 py-12 text-center">
        <Gamepad2 className="text-muted-foreground mx-auto size-6" />
        <p className="mt-3 text-sm font-medium">No public games yet.</p>
        <p className="text-muted-foreground mt-1 text-xs">
          This library is still waiting for its first entry.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {library.items.map((entry) => (
        <Link
          key={`${entry.game.slug}-${entry.status}`}
          href={`/games/${entry.game.slug}`}
          className="group border-border/70 bg-card/40 hover:border-primary/40 overflow-hidden rounded-xl border transition-colors"
        >
          <div className="bg-muted relative aspect-[3/4] overflow-hidden">
            {entry.game.coverUrl ? (
              <Image
                src={entry.game.coverUrl}
                alt={`${entry.game.name} cover`}
                fill
                sizes="(max-width: 640px) 50vw, 20vw"
                className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            ) : (
              <div className="grid h-full place-items-center">
                <Gamepad2 className="text-muted-foreground size-6" />
              </div>
            )}
            {entry.isFavorite ? (
              <Heart className="fill-primary text-primary absolute top-2 right-2 size-4 drop-shadow" />
            ) : null}
          </div>
          <div className="space-y-1.5 p-3">
            <p className="group-hover:text-primary line-clamp-2 text-sm leading-5 font-medium transition-colors">
              {entry.game.name}
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex rounded-full border px-2 py-0.5 text-[0.62rem] font-medium ${gameStatusClass(entry.status)}`}
              >
                {gameStatusLabel(entry.status)}
              </span>
              {entry.rating ? (
                <span className="text-muted-foreground inline-flex items-center gap-1 text-[0.62rem]">
                  <Star className="fill-primary text-primary size-2.5" />
                  {entry.rating}/10
                </span>
              ) : null}
              {entry.hoursPlayed !== null ? (
                <span className="text-muted-foreground inline-flex items-center gap-1 text-[0.62rem]">
                  <Clock3 className="size-2.5" />
                  {entry.hoursPlayed}h
                </span>
              ) : null}
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
