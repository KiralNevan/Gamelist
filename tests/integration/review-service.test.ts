import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import * as reviewService from "@/lib/services/reviews";

const run = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
const gameSlug = `test-review-${run}-game`;
const hiddenSlug = `test-review-${run}-hidden`;
const body = "This is a test review body with enough characters.";

let userA: { id: string; username: string };
let userB: { id: string; username: string };
let game: { id: string; slug: string };
let hiddenGame: { id: string; slug: string };

async function cleanup() {
  await prisma.game.deleteMany({
    where: { slug: { startsWith: "test-review-" } },
  });
  await prisma.user.deleteMany({
    where: { email: { startsWith: "test-review-" } },
  });
}

beforeAll(async () => {
  await cleanup();

  userA = await prisma.user.create({
    data: {
      id: crypto.randomUUID(),
      name: "Review User A",
      email: `test-review-${run}-a@example.com`,
      username: `test_review_${run}_a`,
      emailVerified: false,
      role: "user",
      banned: false,
    },
    select: { id: true, username: true },
  });
  userB = await prisma.user.create({
    data: {
      id: crypto.randomUUID(),
      name: "Review User B",
      email: `test-review-${run}-b@example.com`,
      username: `test_review_${run}_b`,
      emailVerified: false,
      role: "user",
      banned: false,
    },
    select: { id: true, username: true },
  });

  game = await prisma.game.create({
    data: {
      rawgId: 920_000_001,
      slug: gameSlug,
      name: "Test Review Game",
      screenshots: [],
      rawgRating: 4.4,
      rawgAdded: 100,
    },
    select: { id: true, slug: true },
  });
  hiddenGame = await prisma.game.create({
    data: {
      rawgId: 920_000_002,
      slug: hiddenSlug,
      name: "Test Hidden Review Game",
      screenshots: [],
      isHidden: true,
    },
    select: { id: true, slug: true },
  });

  await prisma.libraryEntry.create({
    data: {
      userId: userA.id,
      gameId: game.id,
      status: "COMPLETED",
      rating: 8,
    },
  });
  await prisma.libraryEntry.create({
    data: {
      userId: userB.id,
      gameId: game.id,
      status: "PLAYING",
      rating: 6,
    },
  });
});

beforeEach(async () => {
  await prisma.review.deleteMany({
    where: { userId: { in: [userA.id, userB.id] } },
  });
});

afterAll(async () => {
  await cleanup();
  await prisma.$disconnect();
});

describe("review service", () => {
  it("creates a review and lists it publicly with the author's rating", async () => {
    const review = await reviewService.createReview(userA.id, {
      gameId: game.id,
      title: "A good game",
      body,
      containsSpoilers: true,
    });

    expect(review).toMatchObject({
      title: "A good game",
      body,
      containsSpoilers: true,
      isHidden: false,
      rating: null,
      user: { username: userA.username },
      game: { slug: gameSlug },
    });

    const list = await reviewService.getGameReviews(game.id);

    expect(list.total).toBe(1);
    expect(list.items[0]).toMatchObject({
      rating: 8,
      user: { username: userA.username },
    });

    await expect(reviewService.getReviewForGame(userA.id, game.id)).resolves.toMatchObject({
      id: review.id,
    });
  });

  it("rejects a second review for the same game", async () => {
    await reviewService.createReview(userA.id, {
      gameId: game.id,
      body,
    });

    await expect(
      reviewService.createReview(userA.id, {
        gameId: game.id,
        body: `${body} Again.`,
      }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("allows only the owner to update a review", async () => {
    const review = await reviewService.createReview(userA.id, {
      gameId: game.id,
      body,
    });

    await expect(
      reviewService.updateReview(userB.id, review.id, {
        body: "Unauthorized update attempt.",
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });

    const updated = await reviewService.updateReview(userA.id, review.id, {
      title: "Updated",
      body: "This is the updated review body.",
      containsSpoilers: false,
    });

    expect(updated.title).toBe("Updated");
    expect(updated.body).toBe("This is the updated review body.");

    const list = await reviewService.getGameReviews(game.id);
    expect(list.items[0]?.body).toBe("This is the updated review body.");
  });

  it("allows only the owner to delete a review", async () => {
    const review = await reviewService.createReview(userA.id, {
      gameId: game.id,
      body,
    });

    await expect(reviewService.deleteReview(userB.id, review.id)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });

    await expect(reviewService.deleteReview(userA.id, review.id)).resolves.toEqual({ gameSlug });
    await expect(reviewService.getGameReviews(game.id)).resolves.toMatchObject({
      total: 0,
    });
  });

  it("hides moderated reviews from the public but not from the author", async () => {
    const review = await reviewService.createReview(userA.id, {
      gameId: game.id,
      body,
    });

    await prisma.review.update({
      where: { id: review.id },
      data: { isHidden: true },
    });

    const publicList = await reviewService.getGameReviews(game.id);
    const ownerList = await reviewService.getUserReviews(userA.id, userA.id);
    const otherList = await reviewService.getUserReviews(userA.id, userB.id);

    expect(publicList.total).toBe(0);
    expect(ownerList.total).toBe(1);
    expect(ownerList.items[0]?.isHidden).toBe(true);
    expect(otherList.total).toBe(0);

    await expect(reviewService.getReviewForGame(userA.id, game.id)).resolves.toMatchObject({
      isHidden: true,
    });
  });

  it("rejects a review for a hidden game", async () => {
    await expect(
      reviewService.createReview(userA.id, {
        gameId: hiddenGame.id,
        body,
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("maps ratings for multiple reviewers", async () => {
    await reviewService.createReview(userA.id, {
      gameId: game.id,
      body,
    });
    await reviewService.createReview(userB.id, {
      gameId: game.id,
      body,
    });

    const list = await reviewService.getGameReviews(game.id);
    const ratings = list.items.map((item) => item.rating).sort();

    expect(ratings).toEqual([6, 8]);
  });
});
