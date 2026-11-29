import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import {
  getUserReviews,
  type ReviewListOptions,
  type ReviewListResult,
} from "@/lib/services/reviews";

const publicProfileSelect = {
  id: true,
  username: true,
  name: true,
  bio: true,
  image: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

export async function getPublicProfile(username: string) {
  const user = await prisma.user.findUnique({
    where: { username },
    select: publicProfileSelect,
  });

  if (!user) {
    return null;
  }

  return {
    ...user,
    createdAt: user.createdAt.toISOString(),
  };
}

export type PublicProfile = NonNullable<Awaited<ReturnType<typeof getPublicProfile>>>;

export type PublicLibraryOptions = {
  page?: number;
  pageSize?: number;
};

export type PublicLibraryResult = {
  items: Array<{
    status: string;
    rating: number | null;
    hoursPlayed: number | null;
    isFavorite: boolean;
    game: {
      slug: string;
      name: string;
      coverUrl: string | null;
    };
  }>;
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

const publicLibrarySelect = {
  status: true,
  rating: true,
  hoursPlayed: true,
  isFavorite: true,
  game: {
    select: {
      slug: true,
      name: true,
      coverUrl: true,
    },
  },
} satisfies Prisma.LibraryEntrySelect;

export async function getPublicLibrary(
  userId: string,
  options: PublicLibraryOptions = {},
): Promise<PublicLibraryResult> {
  const page = Math.max(1, Math.trunc(options.page ?? 1));
  const pageSize = Math.min(50, Math.max(1, Math.trunc(options.pageSize ?? 24)));
  const where: Prisma.LibraryEntryWhereInput = {
    userId,
    game: { is: { isHidden: false } },
  };

  const [items, total] = await prisma.$transaction([
    prisma.libraryEntry.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: publicLibrarySelect,
    }),
    prisma.libraryEntry.count({ where }),
  ]);

  return {
    items: items.map((item) => ({
      status: item.status,
      rating: item.rating,
      hoursPlayed: item.hoursPlayed === null ? null : Number(item.hoursPlayed),
      isFavorite: item.isFavorite,
      game: item.game,
    })),
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getPublicReviews(
  userId: string,
  viewerId: string | null,
  options: ReviewListOptions = {},
): Promise<ReviewListResult> {
  return getUserReviews(userId, viewerId, options);
}
