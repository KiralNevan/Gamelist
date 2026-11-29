import type { Prisma } from "@/generated/prisma/client";
import { GameStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";

export type UserStats = {
  totalGames: number;
  totalHours: number;
  averageRating: number | null;
  ratedCount: number;
  favorites: number;
  completedThisYear: number;
  byStatus: Record<GameStatus, number>;
  ratingDistribution: Array<{ rating: number; count: number }>;
  topGenres: Array<{ name: string; count: number }>;
};

export async function getUserStats(
  userId: string,
  options: { now?: Date } = {},
): Promise<UserStats> {
  const now = options.now ?? new Date();
  const yearStart = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
  const nextYearStart = new Date(Date.UTC(now.getUTCFullYear() + 1, 0, 1));

  const entryWhere: Prisma.LibraryEntryWhereInput = {
    userId,
    game: { is: { isHidden: false } },
  };
  const ratedWhere: Prisma.LibraryEntryWhereInput = {
    ...entryWhere,
    rating: { not: null },
  };

  const [
    statusRows,
    totalGames,
    hoursAggregate,
    ratingAggregate,
    ratingRows,
    entries,
    completedThisYear,
    favorites,
  ] = await Promise.all([
    prisma.libraryEntry.groupBy({
      by: ["status"],
      where: entryWhere,
      _count: { _all: true },
    }),
    prisma.libraryEntry.count({ where: entryWhere }),
    prisma.libraryEntry.aggregate({
      where: entryWhere,
      _sum: { hoursPlayed: true },
    }),
    prisma.libraryEntry.aggregate({
      where: ratedWhere,
      _avg: { rating: true },
      _count: { _all: true },
    }),
    prisma.libraryEntry.groupBy({
      by: ["rating"],
      where: ratedWhere,
      _count: { _all: true },
    }),
    prisma.libraryEntry.findMany({
      where: entryWhere,
      select: {
        game: {
          select: {
            genres: { select: { name: true } },
          },
        },
      },
    }),
    prisma.libraryEntry.count({
      where: {
        ...entryWhere,
        status: GameStatus.COMPLETED,
        finishedAt: { gte: yearStart, lt: nextYearStart },
      },
    }),
    prisma.libraryEntry.count({
      where: {
        ...entryWhere,
        isFavorite: true,
      },
    }),
  ]);

  const byStatus = Object.fromEntries(
    Object.values(GameStatus).map((status) => [status, 0]),
  ) as Record<GameStatus, number>;

  for (const row of statusRows) {
    byStatus[row.status] = row._count._all;
  }

  const ratingCounts = new Map<number, number>();
  for (const row of ratingRows) {
    if (row.rating !== null) {
      ratingCounts.set(row.rating, row._count._all);
    }
  }

  const ratingDistribution = Array.from({ length: 10 }, (_, index) => ({
    rating: index + 1,
    count: ratingCounts.get(index + 1) ?? 0,
  }));

  const genreCounts = new Map<string, number>();
  for (const entry of entries) {
    for (const genre of entry.game.genres) {
      genreCounts.set(genre.name, (genreCounts.get(genre.name) ?? 0) + 1);
    }
  }

  const topGenres = [...genreCounts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 5);

  return {
    totalGames,
    totalHours: hoursAggregate._sum.hoursPlayed ? Number(hoursAggregate._sum.hoursPlayed) : 0,
    averageRating: ratingAggregate._avg.rating ?? null,
    ratedCount: ratingAggregate._count._all,
    favorites,
    completedThisYear,
    byStatus,
    ratingDistribution,
    topGenres,
  };
}
