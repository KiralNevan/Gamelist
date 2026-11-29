import type { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";
import type { createReviewSchema, updateReviewSchema } from "@/lib/validations/reviews";

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type UpdateReviewInput = z.infer<typeof updateReviewSchema>;

const reviewSelect = {
  id: true,
  gameId: true,
  title: true,
  body: true,
  containsSpoilers: true,
  isHidden: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: {
      id: true,
      username: true,
      name: true,
      image: true,
    },
  },
  game: {
    select: {
      slug: true,
      name: true,
      coverUrl: true,
    },
  },
} satisfies Prisma.ReviewSelect;

type ReviewRow = Prisma.ReviewGetPayload<{ select: typeof reviewSelect }>;

function toPlainReview(row: ReviewRow, rating: number | null) {
  return {
    id: row.id,
    gameId: row.gameId,
    title: row.title,
    body: row.body,
    containsSpoilers: row.containsSpoilers,
    isHidden: row.isHidden,
    rating,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    user: {
      username: row.user.username,
      name: row.user.name,
      image: row.user.image,
    },
    game: row.game,
  };
}

export type ReviewView = ReturnType<typeof toPlainReview>;

export type ReviewListOptions = {
  page?: number;
  pageSize?: number;
};

export type ReviewListResult = {
  items: ReviewView[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

function pagination(options: ReviewListOptions) {
  const page = Math.max(1, Math.trunc(options.page ?? 1));
  const pageSize = Math.min(50, Math.max(1, Math.trunc(options.pageSize ?? 10)));

  return {
    page,
    pageSize,
    skip: (page - 1) * pageSize,
  };
}

export async function getGameReviews(
  gameId: string,
  options: ReviewListOptions = {},
): Promise<ReviewListResult> {
  const { page, pageSize, skip } = pagination(options);
  const where: Prisma.ReviewWhereInput = {
    gameId,
    isHidden: false,
  };

  const [rows, total] = await prisma.$transaction([
    prisma.review.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: pageSize,
      select: reviewSelect,
    }),
    prisma.review.count({ where }),
  ]);

  const userIds = [...new Set(rows.map((row) => row.user.id))];
  const ratings =
    userIds.length > 0
      ? await prisma.libraryEntry.findMany({
          where: {
            gameId,
            userId: { in: userIds },
          },
          select: { userId: true, rating: true },
        })
      : [];
  const ratingByUser = new Map(ratings.map((entry) => [entry.userId, entry.rating]));

  return {
    items: rows.map((row) => toPlainReview(row, ratingByUser.get(row.user.id) ?? null)),
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getUserReviews(
  userId: string,
  viewerId: string | null,
  options: ReviewListOptions = {},
): Promise<ReviewListResult> {
  const { page, pageSize, skip } = pagination(options);
  const where: Prisma.ReviewWhereInput = {
    userId,
    game: { is: { isHidden: false } },
  };

  if (viewerId !== userId) {
    where.isHidden = false;
  }

  const [rows, total] = await prisma.$transaction([
    prisma.review.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: pageSize,
      select: reviewSelect,
    }),
    prisma.review.count({ where }),
  ]);

  const gameIds = [...new Set(rows.map((row) => row.gameId))];
  const ratings =
    gameIds.length > 0
      ? await prisma.libraryEntry.findMany({
          where: {
            userId,
            gameId: { in: gameIds },
          },
          select: { gameId: true, rating: true },
        })
      : [];
  const ratingByGame = new Map(ratings.map((entry) => [entry.gameId, entry.rating]));

  return {
    items: rows.map((row) => toPlainReview(row, ratingByGame.get(row.gameId) ?? null)),
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getReviewForGame(userId: string, gameId: string) {
  const review = await prisma.review.findUnique({
    where: {
      userId_gameId: { userId, gameId },
    },
    select: reviewSelect,
  });

  return review ? toPlainReview(review, null) : null;
}

export async function createReview(userId: string, input: CreateReviewInput) {
  const [game, existing] = await Promise.all([
    prisma.game.findUnique({
      where: { id: input.gameId },
      select: { id: true, isHidden: true },
    }),
    prisma.review.findUnique({
      where: {
        userId_gameId: { userId, gameId: input.gameId },
      },
      select: { id: true },
    }),
  ]);

  if (!game || game.isHidden) {
    throw new AppError("NOT_FOUND", "Game not found.");
  }

  if (existing) {
    throw new AppError("CONFLICT", "You have already reviewed this game.");
  }

  try {
    const review = await prisma.review.create({
      data: {
        userId,
        gameId: input.gameId,
        title: input.title ?? null,
        body: input.body,
        containsSpoilers: input.containsSpoilers ?? false,
      },
      select: reviewSelect,
    });

    return toPlainReview(review, null);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new AppError("CONFLICT", "You have already reviewed this game.");
    }

    throw error;
  }
}

export async function updateReview(userId: string, reviewId: string, input: UpdateReviewInput) {
  const updated = await prisma.review.updateMany({
    where: {
      id: reviewId,
      userId,
    },
    data: {
      title: input.title ?? null,
      body: input.body,
      containsSpoilers: input.containsSpoilers ?? false,
    },
  });

  if (updated.count === 0) {
    throw new AppError("NOT_FOUND", "Review not found.");
  }

  const review = await prisma.review.findUnique({
    where: { id: reviewId },
    select: reviewSelect,
  });

  if (!review) {
    throw new AppError("NOT_FOUND", "Review not found.");
  }

  return toPlainReview(review, null);
}

export async function deleteReview(userId: string, reviewId: string) {
  const review = await prisma.review.findFirst({
    where: { id: reviewId, userId },
    select: {
      id: true,
      game: { select: { slug: true } },
    },
  });

  if (!review) {
    throw new AppError("NOT_FOUND", "Review not found.");
  }

  const deleted = await prisma.review.deleteMany({
    where: { id: reviewId, userId },
  });

  if (deleted.count === 0) {
    throw new AppError("NOT_FOUND", "Review not found.");
  }

  return { gameSlug: review.game.slug };
}
