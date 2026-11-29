import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { GameStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { getGameBySlug, listFilterOptions, listGames } from "@/lib/services/games";
import { parseGameListQuery } from "@/lib/validations/games";

const run = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
const actionSlug = `test-genre-action-${run}`;
const rpgSlug = `test-genre-rpg-${run}`;
const pcSlug = `test-platform-pc-${run}`;
const switchSlug = `test-platform-switch-${run}`;

function gameSlug(index: number) {
  return `test-catalog-${run}-${String(index).padStart(2, "0")}`;
}

async function cleanup() {
  await prisma.game.deleteMany({
    where: { slug: { startsWith: "test-catalog-" } },
  });
  await prisma.user.deleteMany({
    where: { email: { startsWith: "test-games-" } },
  });
  await prisma.genre.deleteMany({
    where: { slug: { startsWith: "test-genre-" } },
  });
  await prisma.platform.deleteMany({
    where: { slug: { startsWith: "test-platform-" } },
  });
}

beforeAll(async () => {
  await cleanup();

  const action = await prisma.genre.create({
    data: { name: "Test Action", slug: actionSlug },
  });
  const rpg = await prisma.genre.create({
    data: { name: "Test RPG", slug: rpgSlug },
  });
  const pc = await prisma.platform.create({
    data: { name: "Test PC", slug: pcSlug },
  });
  const switchPlatform = await prisma.platform.create({
    data: { name: "Test Switch", slug: switchSlug },
  });

  for (let index = 1; index <= 26; index++) {
    await prisma.game.create({
      data: {
        rawgId: 900_000_000 + index,
        slug: gameSlug(index),
        name: `Test Catalog Game ${String(index).padStart(2, "0")}`,
        description: `Description for test game ${index}.`,
        screenshots: [],
        releasedAt: new Date(`2020-01-${String(index).padStart(2, "0")}T00:00:00.000Z`),
        metacritic: 50 + index,
        rawgRating: (index % 5) + 0.5,
        rawgRatingsCount: index,
        rawgAdded: index,
        isHidden: index === 26,
        genres: {
          connect: [{ id: index % 2 === 0 ? action.id : rpg.id }],
        },
        platforms: {
          connect: [{ id: index % 2 === 0 ? pc.id : switchPlatform.id }],
        },
      },
    });
  }

  const firstUser = await prisma.user.create({
    data: {
      id: crypto.randomUUID(),
      name: "Test Games User One",
      email: `test-games-${run}-1@example.com`,
      username: `test_games_${run}_1`,
      emailVerified: false,
      role: "user",
      banned: false,
    },
  });
  const secondUser = await prisma.user.create({
    data: {
      id: crypto.randomUUID(),
      name: "Test Games User Two",
      email: `test-games-${run}-2@example.com`,
      username: `test_games_${run}_2`,
      emailVerified: false,
      role: "user",
      banned: false,
    },
  });

  const firstGame = await prisma.game.findUniqueOrThrow({
    where: { slug: gameSlug(1) },
  });

  await prisma.libraryEntry.create({
    data: {
      userId: firstUser.id,
      gameId: firstGame.id,
      status: GameStatus.COMPLETED,
      rating: 8,
      hoursPlayed: 12.5,
    },
  });
  await prisma.libraryEntry.create({
    data: {
      userId: secondUser.id,
      gameId: firstGame.id,
      status: GameStatus.PLAYING,
      rating: 6,
    },
  });

  await prisma.review.create({
    data: {
      userId: firstUser.id,
      gameId: firstGame.id,
      body: "This is a public test review.",
    },
  });
  await prisma.review.create({
    data: {
      userId: secondUser.id,
      gameId: firstGame.id,
      body: "This is a hidden test review.",
      isHidden: true,
    },
  });
});

afterAll(async () => {
  await cleanup();
  await prisma.$disconnect();
});

describe("catalog query service", () => {
  it("paginates visible games", async () => {
    const firstPage = await listGames(parseGameListQuery({ q: "Test Catalog" }));
    const secondPage = await listGames(parseGameListQuery({ q: "Test Catalog", page: "2" }));

    expect(firstPage.total).toBe(25);
    expect(firstPage.pageSize).toBe(24);
    expect(firstPage.totalPages).toBe(2);
    expect(firstPage.items).toHaveLength(24);
    expect(secondPage.items).toHaveLength(1);
  });

  it("searches case-insensitively by name", async () => {
    const result = await listGames(parseGameListQuery({ q: "game 01" }));

    expect(result.total).toBe(1);
    expect(result.items[0]?.name).toBe("Test Catalog Game 01");
  });

  it("filters by genre and platform and excludes hidden games", async () => {
    const action = await listGames(parseGameListQuery({ q: "Test Catalog", genre: actionSlug }));
    const switchGames = await listGames(
      parseGameListQuery({ q: "Test Catalog", platform: switchSlug }),
    );

    expect(action.total).toBe(12);
    expect(switchGames.total).toBe(13);
  });

  it("sorts by every supported option", async () => {
    const popular = await listGames(parseGameListQuery({ q: "Test Catalog", sort: "popular" }));
    const rating = await listGames(parseGameListQuery({ q: "Test Catalog", sort: "rawg_rating" }));
    const newest = await listGames(parseGameListQuery({ q: "Test Catalog", sort: "newest" }));
    const name = await listGames(parseGameListQuery({ q: "Test Catalog", sort: "name" }));

    expect(popular.items[0]?.name).toBe("Test Catalog Game 25");
    expect(rating.items[0]?.name).toBe("Test Catalog Game 04");
    expect(newest.items[0]?.name).toBe("Test Catalog Game 25");
    expect(name.items[0]?.name).toBe("Test Catalog Game 01");
  });

  it("returns game detail with community rating and public review count", async () => {
    const detail = await getGameBySlug(gameSlug(1));

    expect(detail).not.toBeNull();
    expect(detail?.communityRating).toBe(7);
    expect(detail?.communityRatingCount).toBe(2);
    expect(detail?.reviewCount).toBe(1);
    expect(detail?.genres.map((genre) => genre.slug)).toContain(rpgSlug);
    expect(detail?.platforms.map((platform) => platform.slug)).toContain(switchSlug);
  });

  it("returns null for a hidden game", async () => {
    await expect(getGameBySlug(gameSlug(26))).resolves.toBeNull();
  });

  it("lists filter options", async () => {
    const options = await listFilterOptions();

    expect(options.genres.some((genre) => genre.slug === actionSlug)).toBe(true);
    expect(options.platforms.some((platform) => platform.slug === pcSlug)).toBe(true);
  });
});
