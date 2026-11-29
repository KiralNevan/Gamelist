import { CheckCircle2, Clock3, Heart, LibraryBig, Star } from "lucide-react";
import type { UserStats } from "@/lib/services/stats";

function BarRow({
  label,
  count,
  max,
  accent = "bg-primary",
}: {
  label: string;
  count: number;
  max: number;
  accent?: string;
}) {
  const width = max > 0 && count > 0 ? Math.max(4, Math.round((count / max) * 100)) : 0;

  return (
    <div className="grid grid-cols-[3.25rem_1fr_2rem] items-center gap-2 text-xs">
      <span className="text-muted-foreground truncate">{label}</span>
      <div className="bg-muted/70 h-1.5 overflow-hidden rounded-full">
        <div className={`h-full rounded-full ${accent}`} style={{ width: `${width}%` }} />
      </div>
      <span className="text-muted-foreground text-right">{count}</span>
    </div>
  );
}

export function ProfileStats({ stats }: { stats: UserStats }) {
  const ratingMax = Math.max(...stats.ratingDistribution.map((row) => row.count), 0);
  const genreMax = Math.max(...stats.topGenres.map((row) => row.count), 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="border-border/70 bg-card/40 rounded-xl border p-4">
          <LibraryBig className="text-primary size-4" />
          <p className="mt-3 text-2xl font-semibold tracking-tight">{stats.totalGames}</p>
          <p className="text-muted-foreground text-xs">Games</p>
        </div>
        <div className="border-border/70 bg-card/40 rounded-xl border p-4">
          <Clock3 className="text-primary size-4" />
          <p className="mt-3 text-2xl font-semibold tracking-tight">
            {stats.totalHours.toLocaleString()}
          </p>
          <p className="text-muted-foreground text-xs">Hours</p>
        </div>
        <div className="border-border/70 bg-card/40 rounded-xl border p-4">
          <Star className="text-primary size-4" />
          <p className="mt-3 text-2xl font-semibold tracking-tight">
            {stats.averageRating !== null ? `${stats.averageRating.toFixed(1)}/10` : "—"}
          </p>
          <p className="text-muted-foreground text-xs">Average rating</p>
        </div>
        <div className="border-border/70 bg-card/40 rounded-xl border p-4">
          <CheckCircle2 className="text-primary size-4" />
          <p className="mt-3 text-2xl font-semibold tracking-tight">{stats.completedThisYear}</p>
          <p className="text-muted-foreground text-xs">
            Completed in {new Date().getUTCFullYear()}
          </p>
        </div>
        <div className="border-border/70 bg-card/40 col-span-2 rounded-xl border p-4 lg:col-span-1">
          <Heart className="fill-primary text-primary size-4" />
          <p className="mt-3 text-2xl font-semibold tracking-tight">{stats.favorites}</p>
          <p className="text-muted-foreground text-xs">Favorites</p>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="border-border/70 bg-card/40 rounded-xl border p-4">
          <h3 className="text-sm font-medium">Rating distribution</h3>
          <p className="text-muted-foreground mt-1 text-xs">{stats.ratedCount} rated games</p>
          <div className="mt-4 space-y-2">
            {[...stats.ratingDistribution].reverse().map((row) => (
              <BarRow
                key={row.rating}
                label={`${row.rating}/10`}
                count={row.count}
                max={ratingMax}
              />
            ))}
          </div>
        </div>

        <div className="border-border/70 bg-card/40 rounded-xl border p-4">
          <h3 className="text-sm font-medium">Top genres</h3>
          <p className="text-muted-foreground mt-1 text-xs">Across the whole library</p>
          {stats.topGenres.length > 0 ? (
            <div className="mt-4 space-y-2">
              {stats.topGenres.map((row) => (
                <BarRow
                  key={row.name}
                  label={row.name}
                  count={row.count}
                  max={genreMax}
                  accent="bg-chart-2"
                />
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground mt-6 text-xs">Add a few games to see your taste.</p>
          )}
        </div>
      </div>
    </div>
  );
}
