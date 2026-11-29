import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import {
  deleteLibraryEntry,
  getLibraryEntry,
  getUserLibrary,
  toggleFavorite,
  upsertLibraryEntry,
} from "@/lib/services/library";

const run = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
const gameSlug = `test-library-${run}-game`;
const hiddenSlug = `test-library-${run}-hidden`;

let userA: { id: string };
let userB: { id: string };
let game: { id: string; slug: string; name: string };
let hiddenGame: { id: string; slug: string; name: string };

async function cleanup() {
  await prisma.game.deleteMany({
    where: { slug: { startsWith: "test-library-" } },
  });
  await prisma.user.deleteMany({
    where: { email: { startsWith: "test-library-" } },
  });
}

beforeAll(async () => {
  await cleanup();

  userA = await prisma.user.create({
    data: {
      id: crypto.randomUUID(),
      name: "Library User A",
      email: `test-library-${run}-a@example.com`,
      username: `test_library_${run}_a`,
      emailVerified: false,
      role: "user",
      banned: false,
    },
    select: { id: true },
  });
  userB = await prisma.user.create({
    data: {
      id: crypto.randomUUID(),
      name: "Library User B",
      email: `test-library-${run}-b@example.com`,
      username: `test_library_${run}_b`,
      emailVerified: false,
      role: "user",
      banned: false,
    },
    select: { id: true },
  });

  game = await prisma.game.create({
    data: {
      rawgId: 910_000_001,
      slug: gameSlug,
      name: "Test Library Game",
      description: "A test game.",
      screenshots: [],
      releasedAt: new Date("2020-01-01T00:00:00.000Z"),
      metacritic: 80,
      rawgRating: 4.2,
      rawgRatingsCount: 10,
      rawgAdded: 100,
    },
    select: { id: true, slug: true, name: true },
  });
  hiddenGame = await prisma.game.create({
    data: {
      rawgId: 910_000_002,
      slug: hiddenSlug,
      name: "Test Hidden Game",
      screenshots: [],
      isHidden: true,
    },
    select: { id: true, slug: true, name: true },
  });
});

beforeEach(async () => {
  await prisma.libraryEntry.deleteMany({
    where: { userId: { in: [userA.id, userB.id] } },
  });
});

afterAll(async () => {
  await cleanup();
  await prisma.$disconnect();
});

describe("library service", () => {
  const now = new Date("2026-01-15T00:00:00.000Z");

  it("creates an entry and serializes Decimal/Date values", async () => {
    const entry = await upsertLibraryEntry(
      userA.id,
      {
        gameId: game.id,
        status: "PLAYING",
        rating: 8,
        hoursPlayed: 12.5,
        notes: "Private note",
        isFavorite: true,
      },
      { now },
    );

    expect(entry).toMatchObject({
      status: "PLAYING",
      rating: 8,
      hoursPlayed: 12.5,
      notes: "Private note",
      isFavorite: true,
      startedAt: "2026-01-15",
      finishedAt: null,
      game: { slug: gameSlug },
    });

    await expect(getLibraryEntry(userA.id, game.id)).resolves.toEqual(entry);
  });

  it("sets finish date on completion and preserves existing fields", async () => {
    await upsertLibraryEntry(
      userA.id,
      {
        gameId: game.id,
        status: "PLAYING",
        rating: 8,
        notes: "Private note",
        isFavorite: true,
      },
      { now },
    );

    const completed = await upsertLibraryEntry(
      userA.id,
      { gameId: game.id, status: "COMPLETED" },
      { now },
    );

    expect(completed.startedAt).toBe("2026-01-15");
    expect(completed.finishedAt).toBe("2026-01-15");
    expect(completed.rating).toBe(8);
    expect(completed.notes).toBe("Private note");
    expect(completed.isFavorite).toBe(true);
  });

  it("updates explicit fields and clears nullable fields", async () => {
    await upsertLibraryEntry(
      userA.id,
      {
        gameId: game.id,
        status: "PLAYING",
        rating: 8,
        notes: "Private note",
        isFavorite: true,
      },
      { now },
    );

    const updated = await upsertLibraryEntry(
      userA.id,
      {
        gameId: game.id,
        status: "ON_HOLD",
        rating: 9,
        notes: null,
        isFavorite: false,
      },
      { now },
    );

    expect(updated.rating).toBe(9);
    expect(updated.notes).toBeNull();
    expect(updated.isFavorite).toBe(false);
    expect(updated.startedAt).toBe("2026-01-15");
  });

  it("rejects adding a hidden game", async () => {
    await expect(
      upsertLibraryEntry(userA.id, {
        gameId: hiddenGame.id,
        status: "PLAN_TO_PLAY",
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("rejects a finish date before the start date", async () => {
    await expect(
      upsertLibraryEntry(
        userA.id,
        {
          gameId: game.id,
          status: "COMPLETED",
          startedAt: new Date("2026-02-01T00:00:00.000Z"),
          finishedAt: new Date("2026-01-01T00:00:00.000Z"),
        },
        { now },
      ),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("prevents IDOR on delete, toggle, and update", async () => {
    const entry = await upsertLibraryEntry(
      userA.id,
      { gameId: game.id, status: "PLAYING" },
      { now },
    );

    await expect(deleteLibraryEntry(userB.id, entry.id)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(toggleFavorite(userB.id, entry.id)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });

    await upsertLibraryEntry(userB.id, { gameId: game.id, status: "DROPPED" }, { now });

    const userAEntry = await getLibraryEntry(userA.id, game.id);
    expect(userAEntry?.status).toBe("PLAYING");
    expect(userAEntry?.id).toBe(entry.id);
  });

  it("filters and searches the owner library", async () => {
    await upsertLibraryEntry(userA.id, { gameId: game.id, status: "PLAYING" }, { now });

    const playing = await getUserLibrary(userA.id, { status: "PLAYING" });
    const completed = await getUserLibrary(userA.id, { status: "COMPLETED" });
    const search = await getUserLibrary(userA.id, { q: "library game" });

    expect(playing.total).toBe(1);
    expect(completed.total).toBe(0);
    expect(search.items[0]?.game.slug).toBe(gameSlug);
  });

  it("toggles favorite and deletes only the owner entry", async () => {
    const entry = await upsertLibraryEntry(
      userA.id,
      {
        gameId: game.id,
        status: "PLAYING",
        isFavorite: false,
      },
      { now },
    );

    const favorite = await toggleFavorite(userA.id, entry.id);
    expect(favorite.isFavorite).toBe(true);

    const unfavorite = await toggleFavorite(userA.id, entry.id);
    expect(unfavorite.isFavorite).toBe(false);

    await expect(deleteLibraryEntry(userA.id, entry.id)).resolves.toEqual({ gameSlug });
    await expect(getLibraryEntry(userA.id, game.id)).resolves.toBeNull();
    await expect(deleteLibraryEntry(userA.id, entry.id)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });
});
