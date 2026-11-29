import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { ADMIN_ACTIONS, recordAdminAction } from "@/lib/services/audit";

const adminReviewSelect = {
  id: true,
  title: true,
  body: true,
  containsSpoilers: true,
  isHidden: true,
  hiddenAt: true,
  hiddenById: true,
  moderationReason: true,
  createdAt: true,
  user: {
    select: {
      id: true,
      username: true,
      name: true,
    },
  },
  game: {
    select: {
      id: true,
      slug: true,
      name: true,
    },
  },
} satisfies Prisma.ReviewSelect;

type AdminReviewRow = Prisma.ReviewGetPayload<{
  select: typeof adminReviewSelect;
}>;

export type AdminReviewListOptions = {
  page?: number;
  pageSize?: number;
  q?: string;
  hidden?: boolean;
};

function toAdminReview(row: AdminReviewRow) {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    hiddenAt: row.hiddenAt?.toISOString() ?? null,
  };
}

export async function listAdminReviews(options: AdminReviewListOptions = {}) {
  const page = Math.max(1, Math.trunc(options.page ?? 1));
  const pageSize = Math.min(50, Math.max(1, Math.trunc(options.pageSize ?? 25)));
  const where: Prisma.ReviewWhereInput = {};

  if (options.q?.trim()) {
    const query = options.q.trim();
    where.OR = [
      { title: { contains: query, mode: "insensitive" } },
      { body: { contains: query, mode: "insensitive" } },
      { user: { is: { username: { contains: query, mode: "insensitive" } } } },
      { game: { is: { name: { contains: query, mode: "insensitive" } } } },
    ];
  }

  if (options.hidden !== undefined) {
    where.isHidden = options.hidden;
  }

  const [items, total] = await prisma.$transaction([
    prisma.review.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: adminReviewSelect,
    }),
    prisma.review.count({ where }),
  ]);

  return {
    items: items.map(toAdminReview),
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function hideAdminReview(adminId: string, reviewId: string, reason: string) {
  let gameSlug = "";
  let authorUsername = "";

  await prisma.$transaction(async (tx) => {
    const review = await tx.review.findUnique({
      where: { id: reviewId },
      select: {
        id: true,
        user: { select: { username: true } },
        game: { select: { slug: true } },
      },
    });

    if (!review) {
      throw new AppError("NOT_FOUND", "Review not found.");
    }

    gameSlug = review.game.slug;
    authorUsername = review.user.username;

    await tx.review.update({
      where: { id: reviewId },
      data: {
        isHidden: true,
        hiddenAt: new Date(),
        hiddenById: adminId,
        moderationReason: reason,
      },
    });

    await recordAdminAction(
      {
        adminId,
        action: ADMIN_ACTIONS.REVIEW_HIDE,
        targetType: "review",
        targetId: reviewId,
        metadata: {
          reason,
          gameSlug: review.game.slug,
          authorUsername: review.user.username,
        },
      },
      tx,
    );
  });

  return { gameSlug, authorUsername };
}

export async function unhideAdminReview(adminId: string, reviewId: string) {
  let gameSlug = "";
  let authorUsername = "";

  await prisma.$transaction(async (tx) => {
    const review = await tx.review.findUnique({
      where: { id: reviewId },
      select: {
        id: true,
        user: { select: { username: true } },
        game: { select: { slug: true } },
      },
    });

    if (!review) {
      throw new AppError("NOT_FOUND", "Review not found.");
    }

    gameSlug = review.game.slug;
    authorUsername = review.user.username;

    await tx.review.update({
      where: { id: reviewId },
      data: {
        isHidden: false,
        hiddenAt: null,
        hiddenById: null,
        moderationReason: null,
      },
    });

    await recordAdminAction(
      {
        adminId,
        action: ADMIN_ACTIONS.REVIEW_UNHIDE,
        targetType: "review",
        targetId: reviewId,
        metadata: {
          gameSlug: review.game.slug,
          authorUsername: review.user.username,
        },
      },
      tx,
    );
  });

  return { gameSlug, authorUsername };
}

export async function deleteAdminReview(adminId: string, reviewId: string) {
  let gameSlug = "";
  let authorUsername = "";

  await prisma.$transaction(async (tx) => {
    const review = await tx.review.findUnique({
      where: { id: reviewId },
      select: {
        id: true,
        user: { select: { username: true } },
        game: { select: { slug: true } },
      },
    });

    if (!review) {
      throw new AppError("NOT_FOUND", "Review not found.");
    }

    gameSlug = review.game.slug;
    authorUsername = review.user.username;

    await tx.review.delete({ where: { id: reviewId } });

    await recordAdminAction(
      {
        adminId,
        action: ADMIN_ACTIONS.REVIEW_DELETE,
        targetType: "review",
        targetId: reviewId,
        metadata: {
          gameSlug: review.game.slug,
          authorUsername: review.user.username,
        },
      },
      tx,
    );
  });

  return { gameSlug, authorUsername };
}
