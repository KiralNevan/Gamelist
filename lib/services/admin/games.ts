import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { getRawgClient } from "@/lib/rawg/client";
import { RawgError } from "@/lib/rawg/client-core";
import { mapRawgGame } from "@/lib/rawg/mapper";
import type { MappedGame } from "@/lib/rawg/types";
import { ADMIN_ACTIONS, recordAdminAction } from "@/lib/services/audit";
import type { AdminGameUpdateInput } from "@/lib/validations/admin";

const adminGameListSelect = {
  id: true,
  rawgId: true,
  slug: true,
  name: true,
  coverUrl: true,
  releasedAt: true,
  isHidden: true,
  updatedAt: true,
  _count: {
    select: {
      libraryEntries: true,
      reviews: true,
    },
  },
} satisfies Prisma.GameSelect;

const adminGameDetailSelect = {
  id: true,
  rawgId: true,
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
  isHidden: true,
  hiddenAt: true,
  hiddenById: true,
  createdAt: true,
  updatedAt: true,
  genres: {
    select: { id: true, name: true, slug: true },
    orderBy: { name: "asc" },
  },
  platforms: {
    select: { id: true, name: true, slug: true },
    orderBy: { name: "asc" },
  },
  _count: {
    select: {
      libraryEntries: true,
      reviews: true,
    },
  },
} satisfies Prisma.GameSelect;

type AdminGameListRow = Prisma.GameGetPayload<{
  select: typeof adminGameListSelect;
}>;
type AdminGameDetailRow = Prisma.GameGetPayload<{
  select: typeof adminGameDetailSelect;
}>;

export type AdminGameListOptions = {
  page?: number;
  pageSize?: number;
  q?: string;
  hidden?: boolean;
};

function toAdminGameList(row: AdminGameListRow) {
  return {
    id: row.id,
    rawgId: row.rawgId,
    slug: row.slug,
    name: row.name,
    coverUrl: row.coverUrl,
    releasedAt: row.releasedAt?.toISOString().slice(0, 10) ?? null,
    isHidden: row.isHidden,
    updatedAt: row.updatedAt.toISOString(),
    counts: {
      libraryEntries: row._count.libraryEntries,
      reviews: row._count.reviews,
    },
  };
}

function toAdminGameDetail(row: AdminGameDetailRow) {
  return {
    id: row.id,
    rawgId: row.rawgId,
    slug: row.slug,
    name: row.name,
    description: row.description,
    coverUrl: row.coverUrl,
    backgroundUrl: row.backgroundUrl,
    screenshots: row.screenshots,
    releasedAt: row.releasedAt?.toISOString().slice(0, 10) ?? null,
    metacritic: row.metacritic,
    rawgRating: row.rawgRating === null ? null : Number(row.rawgRating),
    rawgRatingsCount: row.rawgRatingsCount,
    rawgAdded: row.rawgAdded,
    isHidden: row.isHidden,
    hiddenAt: row.hiddenAt?.toISOString() ?? null,
    hiddenById: row.hiddenById,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    genres: row.genres,
    platforms: row.platforms,
    counts: {
      libraryEntries: row._count.libraryEntries,
      reviews: row._count.reviews,
    },
  };
}

export async function listAdminGames(options: AdminGameListOptions = {}) {
  const page = Math.max(1, Math.trunc(options.page ?? 1));
  const pageSize = Math.min(50, Math.max(1, Math.trunc(options.pageSize ?? 25)));
  const where: Prisma.GameWhereInput = {};

  if (options.q?.trim()) {
    where.name = {
      contains: options.q.trim(),
      mode: "insensitive",
    };
  }

  if (options.hidden !== undefined) {
    where.isHidden = options.hidden;
  }

  const [items, total] = await prisma.$transaction([
    prisma.game.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: adminGameListSelect,
    }),
    prisma.game.count({ where }),
  ]);

  return {
    items: items.map(toAdminGameList),
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getAdminGame(gameId: string) {
  const game = await prisma.game.findUnique({
    where: { id: gameId },
    select: adminGameDetailSelect,
  });

  return game ? toAdminGameDetail(game) : null;
}

type TxClient = Prisma.TransactionClient;

async function upsertMappedGame(tx: TxClient, mapped: MappedGame, options: { slug?: string } = {}) {
  const genreIds: string[] = [];
  for (const genre of mapped.genres) {
    const row = await tx.genre.upsert({
      where: { slug: genre.slug },
      update: { rawgId: genre.rawgId, name: genre.name },
      create: {
        rawgId: genre.rawgId,
        name: genre.name,
        slug: genre.slug,
      },
      select: { id: true },
    });
    genreIds.push(row.id);
  }

  const platformIds: string[] = [];
  for (const platform of mapped.platforms) {
    const row = await tx.platform.upsert({
      where: { slug: platform.slug },
      update: { rawgId: platform.rawgId, name: platform.name },
      create: {
        rawgId: platform.rawgId,
        name: platform.name,
        slug: platform.slug,
      },
      select: { id: true },
    });
    platformIds.push(row.id);
  }

  const common = {
    slug: options.slug ?? mapped.slug,
    name: mapped.name,
    description: mapped.description,
    coverUrl: mapped.coverUrl,
    backgroundUrl: mapped.backgroundUrl,
    screenshots: mapped.screenshots,
    releasedAt: mapped.releasedAt,
    metacritic: mapped.metacritic,
    rawgRating: mapped.rawgRating,
    rawgRatingsCount: mapped.rawgRatingsCount,
    rawgAdded: mapped.rawgAdded,
  };

  return tx.game.upsert({
    where: { rawgId: mapped.rawgId },
    update: {
      ...common,
      genres: { set: genreIds.map((id) => ({ id })) },
      platforms: { set: platformIds.map((id) => ({ id })) },
    },
    create: {
      rawgId: mapped.rawgId,
      ...common,
      ...(genreIds.length ? { genres: { connect: genreIds.map((id) => ({ id })) } } : {}),
      ...(platformIds.length ? { platforms: { connect: platformIds.map((id) => ({ id })) } } : {}),
    },
    select: { id: true, slug: true, name: true },
  });
}

async function rawgCall<T>(operation: () => Promise<T>) {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof RawgError) {
      throw new AppError("EXTERNAL_SERVICE_ERROR", error.message, {
        cause: error,
      });
    }
    throw error;
  }
}

export async function searchRawgGames(query: string) {
  const results = await rawgCall(() => getRawgClient().searchGames(query, 5));

  return results.map((game) => ({
    rawgId: game.id,
    name: game.name,
    slug: game.slug,
    released: game.released,
    coverUrl: game.background_image,
    rating: game.rating,
    metacritic: game.metacritic,
  }));
}

export async function importRawgGame(adminId: string, rawgId: number) {
  const detail = await rawgCall(() => getRawgClient().fetchGameDetail(rawgId));
  const mapped = mapRawgGame(detail);

  const game = await prisma.$transaction(async (tx) => {
    const result = await upsertMappedGame(tx, mapped);

    await recordAdminAction(
      {
        adminId,
        action: ADMIN_ACTIONS.GAME_IMPORT,
        targetType: "game",
        targetId: result.id,
        metadata: { rawgId, name: mapped.name },
      },
      tx,
    );

    return result;
  });

  const adminGame = await getAdminGame(game.id);

  if (!adminGame) {
    throw new AppError("INTERNAL_ERROR", "Imported game could not be loaded.");
  }

  return adminGame;
}

function assertAllowedImageUrl(url: string | null | undefined, field: string) {
  if (!url) {
    return;
  }

  try {
    const parsed = new URL(url);

    if (parsed.protocol !== "https:" || parsed.hostname !== "media.rawg.io") {
      throw new Error("Invalid host");
    }
  } catch {
    throw new AppError("VALIDATION_ERROR", "Invalid image URL.", {
      fieldErrors: { [field]: ["Use an https://media.rawg.io URL."] },
    });
  }
}

export async function updateAdminGame(
  adminId: string,
  gameId: string,
  input: AdminGameUpdateInput,
) {
  const existing = await prisma.game.findUnique({
    where: { id: gameId },
    select: {
      id: true,
      name: true,
      slug: true,
    },
  });

  if (!existing) {
    throw new AppError("NOT_FOUND", "Game not found.");
  }

  assertAllowedImageUrl(input.coverUrl, "coverUrl");
  assertAllowedImageUrl(input.backgroundUrl, "backgroundUrl");

  const data: Prisma.GameUpdateInput = {};

  if (input.name !== undefined) data.name = input.name;
  if (input.description !== undefined) data.description = input.description;
  if (input.coverUrl !== undefined) data.coverUrl = input.coverUrl;
  if (input.backgroundUrl !== undefined) {
    data.backgroundUrl = input.backgroundUrl;
  }
  if (input.releasedAt !== undefined) data.releasedAt = input.releasedAt;
  if (input.metacritic !== undefined) data.metacritic = input.metacritic;

  if (Object.keys(data).length === 0) {
    const current = await getAdminGame(gameId);
    if (!current) throw new AppError("NOT_FOUND", "Game not found.");
    return current;
  }

  await prisma.$transaction(async (tx) => {
    await tx.game.update({
      where: { id: gameId },
      data,
      select: { id: true },
    });

    await recordAdminAction(
      {
        adminId,
        action: ADMIN_ACTIONS.GAME_UPDATE,
        targetType: "game",
        targetId: gameId,
        metadata: { fields: Object.keys(data) },
      },
      tx,
    );
  });

  const updated = await getAdminGame(gameId);
  if (!updated) throw new AppError("NOT_FOUND", "Game not found.");
  return updated;
}

export async function refreshGameFromRawg(adminId: string, gameId: string) {
  const existing = await prisma.game.findUnique({
    where: { id: gameId },
    select: { id: true, rawgId: true, slug: true },
  });

  if (!existing) {
    throw new AppError("NOT_FOUND", "Game not found.");
  }

  if (!existing.rawgId) {
    throw new AppError("VALIDATION_ERROR", "Game has no RAWG ID.");
  }

  const detail = await rawgCall(() => getRawgClient().fetchGameDetail(existing.rawgId!));
  const mapped = mapRawgGame(detail);

  await prisma.$transaction(async (tx) => {
    await upsertMappedGame(tx, mapped, { slug: existing.slug });
    await recordAdminAction(
      {
        adminId,
        action: ADMIN_ACTIONS.GAME_UPDATE,
        targetType: "game",
        targetId: gameId,
        metadata: { source: "rawg", rawgId: existing.rawgId },
      },
      tx,
    );
  });

  const updated = await getAdminGame(gameId);
  if (!updated) throw new AppError("NOT_FOUND", "Game not found.");
  return updated;
}

export async function setAdminGameHidden(
  adminId: string,
  gameId: string,
  hidden: boolean,
  reason?: string,
) {
  const existing = await prisma.game.findUnique({
    where: { id: gameId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError("NOT_FOUND", "Game not found.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.game.update({
      where: { id: gameId },
      data: hidden
        ? {
            isHidden: true,
            hiddenAt: new Date(),
            hiddenById: adminId,
          }
        : {
            isHidden: false,
            hiddenAt: null,
            hiddenById: null,
          },
      select: { id: true },
    });

    await recordAdminAction(
      {
        adminId,
        action: hidden ? ADMIN_ACTIONS.GAME_HIDE : ADMIN_ACTIONS.GAME_UNHIDE,
        targetType: "game",
        targetId: gameId,
        metadata: reason ? { reason } : undefined,
      },
      tx,
    );
  });

  const updated = await getAdminGame(gameId);
  if (!updated) throw new AppError("NOT_FOUND", "Game not found.");
  return updated;
}
