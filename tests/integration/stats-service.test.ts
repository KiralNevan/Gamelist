import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { GameStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { getUserStats } from "@/lib/services/stats";

const run = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
let userId: string;
let emptyUserId: string;

const games: Array<{ id: string; genreId: string }> = [];

async function cleanup() {
  await prisma.game.deleteMany({
    where: { slug: { startsWith: "test-stats-" } },
  });
  await prisma.user.deleteMany({
    where: { email: { startsWith: "test-stats-" } },
  });
  await prisma.genre.deleteMany({
    where: { slug: { startsWith: "test-stats-" } },
  });
}

beforeAll(async () => {
  await cleanup();

  const user = await prisma.user.create({
    data: {
      id: crypto.randomUUID(),
      name: "Stats User",
      email: `test-stats-${run}-user@example.com`,
      username: `test_stats_${run}_user`,
      emailVerified: false,
      role: "user",
      banned: false,
    },
    select: { id: true },
  });
  const emptyUser = await prisma.user.create({
    data: {
      id: crypto.randomUUID(),
      name: "Empty Stats User",
      email: `test-stats-${run}-empty@example.com`,
      username: `test_stats_${run}_empty`,
      emailVerified: false,
      role: "user",
      banned: false,
    },
    select: { id: true },
  });
  userId = user.id;
  emptyUserId = emptyUser.id;

  const action = await prisma.genre.create({
    data: { name: "Stats Action", slug: `test-stats-action-${run}` },
  });
  const rpg = await prisma.genre.create({
    data: { name: "Stats RPG", slug: `test-stats-rpg-${run}` },
  });
  const puzzle = await prisma.genre.create({
    data: { name: "Stats Puzzle", slug: `test-stats-puzzle-${run}` },
  });

  const definitions: Array<{
    genreId: string;
    extraGenreId?: string;
    name: string;
  }> = [
    { genreId: action.id, extraGenreId: rpg.id, name: "Stats Game One" },
    { genreId: action.id, name: "Stats Game Two" },
    { genreId: rpg.id, name: "Stats Game Three" },
    { genreId: puzzle.id, name: "Stats Game Four" },
    { genreId: action.id, name: "Stats Game Five" },
  ];

  for (const [index, definition] of definitions.entries()) {
    const game = await prisma.game.create({
      data: {
        rawgId: 930_000_001 + index,
        slug: `test-stats-${run}-${index + 1}`,
        name: definition.name,
        screenshots: [],
        genres: {
          connect: [
            { id: definition.genreId },
            ...(definition.extraGenreId ? [{ id: definition.extraGenreId }] : []),
          ],
        },
      },
      select: { id: true },
    });
    games.push({ id: game.id, genreId: definition.genreId });
  }

  await prisma.libraryEntry.create({
    data: {
      userId,
      gameId: games[0].id,
      status: GameStatus.PLAYING,
      rating: 8,
      hoursPlayed: 10,
      isFavorite: true,
    },
  });
  await prisma.libraryEntry.create({
    data: {
      userId,
      gameId: games[1].id,
      status: GameStatus.COMPLETED,
      rating: 6,
      hoursPlayed: 20,
      finishedAt: new Date("2026-03-01T00:00:00.000Z"),
    },
  });
  await prisma.libraryEntry.create({
    data: {
      userId,
      gameId: games[2].id,
      status: GameStatus.COMPLETED,
      rating: 10,
      hoursPlayed: 5,
      finishedAt: new Date("2025-12-31T00:00:00.000Z"),
    },
  });
  await prisma.libraryEntry.create({
    data: {
      userId,
      gameId: games[3].id,
      status: GameStatus.ON_HOLD,
      isFavorite: true,
    },
  });
  await prisma.libraryEntry.create({
    data: {
      userId,
      gameId: games[4].id,
      status: GameStatus.DROPPED,
      rating: 4,
      hoursPlayed: 3,
    },
  });

  const hiddenGame = await prisma.game.create({
    data: {
      rawgId: 930_000_099,
      slug: `test-stats-${run}-hidden`,
      name: "Stats Hidden Game",
      screenshots: [],
      isHidden: true,
    },
    select: { id: true },
  });
  await prisma.libraryEntry.create({
    data: {
      userId: emptyUserId,
      gameId: hiddenGame.id,
      status: GameStatus.PLAYING,
      rating: 10,
      hoursPlayed: 99,
    },
  });
});

afterAll(async () => {
  await cleanup();
  await prisma.$disconnect();
});

describe("statistics service", () => {
  it("aggregates visible library stats", async () => {
    const stats = await getUserStats(userId, {
      now: new Date("2026-06-01T00:00:00.000Z"),
    });

    expect(stats.totalGames).toBe(5);
    expect(stats.totalHours).toBe(38);
    expect(stats.averageRating).toBe(7);
    expect(stats.ratedCount).toBe(4);
    expect(stats.favorites).toBe(2);
    expect(stats.completedThisYear).toBe(1);
    expect(stats.byStatus).toEqual({
      PLAYING: 1,
      COMPLETED: 2,
      ON_HOLD: 1,
      DROPPED: 1,
      PLAN_TO_PLAY: 0,
    });
    expect(stats.ratingDistribution).toHaveLength(10);
    expect(stats.ratingDistribution.filter((entry) => entry.count > 0)).toEqual([
      { rating: 4, count: 1 },
      { rating: 6, count: 1 },
      { rating: 8, count: 1 },
      { rating: 10, count: 1 },
    ]);
    expect(stats.topGenres).toEqual([
      { name: "Stats Action", count: 3 },
      { name: "Stats RPG", count: 2 },
      { name: "Stats Puzzle", count: 1 },
    ]);
  });

  it("returns zeros for an empty library", async () => {
    const stats = await getUserStats(emptyUserId, {
      now: new Date("2026-06-01T00:00:00.000Z"),
    });

    expect(stats.totalGames).toBe(0);
    expect(stats.totalHours).toBe(0);
    expect(stats.averageRating).toBeNull();
    expect(stats.ratedCount).toBe(0);
    expect(stats.favorites).toBe(0);
    expect(stats.completedThisYear).toBe(0);
    expect(stats.byStatus).toEqual({
      PLAYING: 0,
      COMPLETED: 0,
      ON_HOLD: 0,
      DROPPED: 0,
      PLAN_TO_PLAY: 0,
    });
    expect(stats.topGenres).toEqual([]);
  });
});
