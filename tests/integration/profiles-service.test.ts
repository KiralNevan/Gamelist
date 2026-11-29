import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { getPublicLibrary, getPublicProfile, getPublicReviews } from "@/lib/services/profiles";

const run = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
let userA: { id: string; username: string };
let visibleGame: { id: string; slug: string };
let secondGame: { id: string; slug: string };
let hiddenGame: { id: string; slug: string };

async function cleanup() {
  await prisma.game.deleteMany({
    where: { slug: { startsWith: "test-profiles-" } },
  });
  await prisma.user.deleteMany({
    where: { email: { startsWith: "test-profiles-" } },
  });
}

beforeAll(async () => {
  await cleanup();

  userA = await prisma.user.create({
    data: {
      id: crypto.randomUUID(),
      name: "Profile User",
      email: `test-profiles-${run}@example.com`,
      username: `test_profiles_${run}`,
      emailVerified: false,
      role: "user",
      banned: false,
      bio: "A public bio",
      image: "https://lh3.googleusercontent.com/avatar",
    },
    select: { id: true, username: true },
  });

  visibleGame = await prisma.game.create({
    data: {
      rawgId: 940_000_001,
      slug: `test-profiles-${run}-one`,
      name: "Profile Game One",
      screenshots: [],
      rawgAdded: 20,
    },
    select: { id: true, slug: true },
  });
  secondGame = await prisma.game.create({
    data: {
      rawgId: 940_000_002,
      slug: `test-profiles-${run}-two`,
      name: "Profile Game Two",
      screenshots: [],
      rawgAdded: 10,
    },
    select: { id: true, slug: true },
  });
  hiddenGame = await prisma.game.create({
    data: {
      rawgId: 940_000_003,
      slug: `test-profiles-${run}-hidden`,
      name: "Profile Hidden Game",
      screenshots: [],
      isHidden: true,
    },
    select: { id: true, slug: true },
  });

  await prisma.libraryEntry.create({
    data: {
      userId: userA.id,
      gameId: visibleGame.id,
      status: "COMPLETED",
      rating: 8,
      hoursPlayed: 12.5,
      notes: "Private profile note",
      isFavorite: true,
    },
  });
  await prisma.libraryEntry.create({
    data: {
      userId: userA.id,
      gameId: hiddenGame.id,
      status: "PLAYING",
      rating: 10,
      notes: "Hidden game note",
    },
  });

  await prisma.review.create({
    data: {
      userId: userA.id,
      gameId: visibleGame.id,
      body: "This is a public profile review.",
    },
  });
  await prisma.review.create({
    data: {
      userId: userA.id,
      gameId: secondGame.id,
      body: "This is a hidden profile review.",
      isHidden: true,
    },
  });
  await prisma.review.create({
    data: {
      userId: userA.id,
      gameId: hiddenGame.id,
      body: "This is a review on a hidden game.",
    },
  });
});

afterAll(async () => {
  await cleanup();
  await prisma.$disconnect();
});

describe("public profile service", () => {
  it("returns only public profile fields", async () => {
    const profile = await getPublicProfile(userA.username);

    expect(profile).toMatchObject({
      username: userA.username,
      name: "Profile User",
      bio: "A public bio",
      image: "https://lh3.googleusercontent.com/avatar",
    });
    expect(profile).not.toHaveProperty("email");
    expect(profile).not.toHaveProperty("role");
    expect(profile).not.toHaveProperty("banned");
    expect(typeof profile?.createdAt).toBe("string");
  });

  it("returns null for an unknown username", async () => {
    await expect(getPublicProfile(`missing-${run}`)).resolves.toBeNull();
  });

  it("excludes hidden games and private notes from the public library", async () => {
    const library = await getPublicLibrary(userA.id);

    expect(library.total).toBe(1);
    expect(library.items[0]).toMatchObject({
      status: "COMPLETED",
      rating: 8,
      hoursPlayed: 12.5,
      isFavorite: true,
      game: { slug: visibleGame.slug },
    });
    expect(library.items[0]).not.toHaveProperty("notes");
  });

  it("shows public reviews only to other viewers", async () => {
    const publicReviews = await getPublicReviews(userA.id, null);

    expect(publicReviews.total).toBe(1);
    expect(publicReviews.items[0]).toMatchObject({
      body: "This is a public profile review.",
      rating: 8,
      user: { username: userA.username },
    });
    expect(publicReviews.items[0]?.user).not.toHaveProperty("email");
    expect(publicReviews.items[0]).not.toHaveProperty("notes");
  });

  it("shows hidden reviews to the owner but excludes hidden-game reviews", async () => {
    const ownerReviews = await getPublicReviews(userA.id, userA.id);

    expect(ownerReviews.total).toBe(2);
    expect(ownerReviews.items.some((review) => review.isHidden)).toBe(true);
    expect(ownerReviews.items.some((review) => review.game.slug === hiddenGame.slug)).toBe(false);
  });
});
