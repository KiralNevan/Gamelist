import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { GAMES_PAGE_SIZE, type GameListQuery, type GameSort } from "@/lib/validations/games";

const gameCardSelect = {
  id: true,
  slug: true,
  name: true,
  coverUrl: true,
  releasedAt: true,
  rawgRating: true,
  metacritic: true,
  rawgAdded: true,
  genres: {
    select: {
      name: true,
      slug: true,
    },
  },
} satisfies Prisma.GameSelect;

const gameDetailSelect = {
  id: true,
  slug: true,
  name: true,
  description: true,
  coverUrl: true,
  backgroundUrl: true,
  screenshots: true,
  releasedAt: true,
  metacritic: true,
  rawgRating: true,
  rawgRatingsCount: true,
  rawgAdded: true,
  genres: {
    select: {
      name: true,
      slug: true,
    },
  },
  platforms: {
    select: {
      name: true,
      slug: true,
    },
  },
} satisfies Prisma.GameSelect;

type GameCardRow = Prisma.GameGetPayload<{ select: typeof gameCardSelect }>;
type GameDetailRow = Prisma.GameGetPayload<{ select: typeof gameDetailSelect }>;

function sortGenreNames<T extends { name: string }>(items: T[]) {
  return [...items].sort((a, b) => a.name.localeCompare(b.name));
}

function toPlainCard(game: GameCardRow) {
  return {
    id: game.id,
    slug: game.slug,
    name: game.name,
    coverUrl: game.coverUrl,
    releasedAt: game.releasedAt?.toISOString() ?? null,
    rawgRating: game.rawgRating === null ? null : Number(game.rawgRating),
    metacritic: game.metacritic,
    rawgAdded: game.rawgAdded,
    genres: sortGenreNames(game.genres),
  };
}

function toPlainDetail(game: GameDetailRow) {
  return {
    id: game.id,
    slug: game.slug,
    name: game.name,
    description: game.description,
    coverUrl: game.coverUrl,
    backgroundUrl: game.backgroundUrl,
    screenshots: game.screenshots,
    releasedAt: game.releasedAt?.toISOString() ?? null,
    metacritic: game.metacritic,
    rawgRating: game.rawgRating === null ? null : Number(game.rawgRating),
    rawgRatingsCount: game.rawgRatingsCount,
    rawgAdded: game.rawgAdded,
    genres: sortGenreNames(game.genres),
    platforms: sortGenreNames(game.platforms),
  };
}

function orderByFor(sort: GameSort): Prisma.GameOrderByWithRelationInput[] {
  switch (sort) {
    case "rawg_rating":
      return [{ rawgRating: { sort: "desc", nulls: "last" } }, { name: "asc" }];
    case "newest":
      return [{ releasedAt: { sort: "desc", nulls: "last" } }, { name: "asc" }];
    case "name":
      return [{ name: "asc" }];
    case "popular":
    default:
      return [{ rawgAdded: "desc" }, { name: "asc" }];
  }
}

export type GameCard = ReturnType<typeof toPlainCard>;
export type GameDetail = ReturnType<typeof toPlainDetail>;

export type GameListResult = {
  items: GameCard[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export async function listGames(query: GameListQuery): Promise<GameListResult> {
  const where: Prisma.GameWhereInput = {
    isHidden: false,
  };

  if (query.q) {
    where.name = {
      contains: query.q,
      mode: "insensitive",
    };
  }

  if (query.genre) {
    where.genres = {
      some: { slug: query.genre },
    };
  }

  if (query.platform) {
    where.platforms = {
      some: { slug: query.platform },
    };
  }

  const [items, total] = await prisma.$transaction([
    prisma.game.findMany({
      where,
      orderBy: orderByFor(query.sort),
      skip: (query.page - 1) * GAMES_PAGE_SIZE,
      take: GAMES_PAGE_SIZE,
      select: gameCardSelect,
    }),
    prisma.game.count({ where }),
  ]);

  return {
    items: items.map(toPlainCard),
    page: query.page,
    pageSize: GAMES_PAGE_SIZE,
    total,
    totalPages: Math.ceil(total / GAMES_PAGE_SIZE),
  };
}

export async function getGameBySlug(slug: string) {
  const game = await prisma.game.findFirst({
    where: {
      slug,
      isHidden: false,
    },
    select: gameDetailSelect,
  });

  if (!game) {
    return null;
  }

  const [ratingAggregate, reviewCount] = await Promise.all([
    prisma.libraryEntry.aggregate({
      where: {
        gameId: game.id,
        rating: { not: null },
      },
      _avg: { rating: true },
      _count: { _all: true },
    }),
    prisma.review.count({
      where: {
        gameId: game.id,
        isHidden: false,
      },
    }),
  ]);

  return {
    ...toPlainDetail(game),
    communityRating: ratingAggregate._avg.rating ?? null,
    communityRatingCount: ratingAggregate._count._all,
    reviewCount,
  };
}

export async function listFilterOptions() {
  const [genres, platforms] = await Promise.all([
    prisma.genre.findMany({
      orderBy: { name: "asc" },
      select: { name: true, slug: true },
    }),
    prisma.platform.findMany({
      orderBy: { name: "asc" },
      select: { name: true, slug: true },
    }),
  ]);

  return { genres, platforms };
}
