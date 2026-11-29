import type { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";
import type { libraryStatusSchema, saveLibraryEntrySchema } from "@/lib/validations/library";

export type LibraryStatus = z.infer<typeof libraryStatusSchema>;
export type SaveLibraryEntryInput = z.infer<typeof saveLibraryEntrySchema>;

const libraryEntrySelect = {
  id: true,
  gameId: true,
  status: true,
  rating: true,
  hoursPlayed: true,
  notes: true,
  isFavorite: true,
  startedAt: true,
  finishedAt: true,
  createdAt: true,
  updatedAt: true,
  game: {
    select: {
      id: true,
      slug: true,
      name: true,
      coverUrl: true,
    },
  },
} satisfies Prisma.LibraryEntrySelect;

type LibraryEntryRow = Prisma.LibraryEntryGetPayload<{
  select: typeof libraryEntrySelect;
}>;

function toDateOnly(value: Date | null) {
  return value ? value.toISOString().slice(0, 10) : null;
}

function toPlainLibraryEntry(entry: LibraryEntryRow) {
  return {
    id: entry.id,
    gameId: entry.gameId,
    status: entry.status,
    rating: entry.rating,
    hoursPlayed: entry.hoursPlayed === null ? null : Number(entry.hoursPlayed),
    notes: entry.notes,
    isFavorite: entry.isFavorite,
    startedAt: toDateOnly(entry.startedAt),
    finishedAt: toDateOnly(entry.finishedAt),
    createdAt: entry.createdAt.toISOString(),
    updatedAt: entry.updatedAt.toISOString(),
    game: entry.game,
  };
}

export type LibraryEntry = ReturnType<typeof toPlainLibraryEntry>;

export type LibrarySort = "recent" | "name" | "rating" | "hours";

export type LibraryListOptions = {
  status?: LibraryStatus;
  q?: string;
  page?: number;
  pageSize?: number;
  sort?: LibrarySort;
};

function orderByFor(sort: LibrarySort | undefined) {
  switch (sort) {
    case "name":
      return [{ game: { name: "asc" } }, { id: "asc" }] as const;
    case "rating":
      return [{ rating: { sort: "desc", nulls: "last" } }, { updatedAt: "desc" }] as const;
    case "hours":
      return [{ hoursPlayed: { sort: "desc", nulls: "last" } }, { updatedAt: "desc" }] as const;
    case "recent":
    default:
      return [{ updatedAt: "desc" }, { id: "asc" }] as const;
  }
}

export type LibraryListResult = {
  items: LibraryEntry[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export async function getUserLibrary(
  userId: string,
  options: LibraryListOptions = {},
): Promise<LibraryListResult> {
  const page = Math.max(1, Math.trunc(options.page ?? 1));
  const pageSize = Math.min(50, Math.max(1, Math.trunc(options.pageSize ?? 24)));
  const where: Prisma.LibraryEntryWhereInput = { userId };

  if (options.status) {
    where.status = options.status;
  }

  const query = options.q?.trim();
  if (query) {
    where.game = {
      name: {
        contains: query,
        mode: "insensitive",
      },
    };
  }

  const [items, total] = await prisma.$transaction([
    prisma.libraryEntry.findMany({
      where,
      orderBy: [...orderByFor(options.sort)],
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: libraryEntrySelect,
    }),
    prisma.libraryEntry.count({ where }),
  ]);

  return {
    items: items.map(toPlainLibraryEntry),
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getLibraryEntry(userId: string, gameId: string) {
  const entry = await prisma.libraryEntry.findUnique({
    where: {
      userId_gameId: { userId, gameId },
    },
    select: libraryEntrySelect,
  });

  return entry ? toPlainLibraryEntry(entry) : null;
}

export async function upsertLibraryEntry(
  userId: string,
  input: SaveLibraryEntryInput,
  options: { now?: Date } = {},
) {
  const now = options.now ?? new Date();

  const entry = await prisma.$transaction(async (tx) => {
    const [game, existing] = await Promise.all([
      tx.game.findUnique({
        where: { id: input.gameId },
        select: { id: true, isHidden: true },
      }),
      tx.libraryEntry.findUnique({
        where: {
          userId_gameId: { userId, gameId: input.gameId },
        },
        select: {
          startedAt: true,
          finishedAt: true,
          rating: true,
          hoursPlayed: true,
          notes: true,
          isFavorite: true,
        },
      }),
    ]);

    if (!game || (game.isHidden && !existing)) {
      throw new AppError("NOT_FOUND", "Game not found.");
    }

    const startedAt =
      input.startedAt ?? existing?.startedAt ?? (input.status === "PLAYING" ? now : null);
    const finishedAt =
      input.finishedAt ?? existing?.finishedAt ?? (input.status === "COMPLETED" ? now : null);

    if (startedAt && finishedAt && finishedAt < startedAt) {
      throw new AppError("VALIDATION_ERROR", "Finish date cannot be before start date.", {
        fieldErrors: {
          finishedAt: ["Finish date cannot be before start date."],
        },
      });
    }

    const data = {
      status: input.status,
      rating: input.rating !== undefined ? input.rating : (existing?.rating ?? null),
      hoursPlayed:
        input.hoursPlayed !== undefined ? input.hoursPlayed : (existing?.hoursPlayed ?? null),
      notes: input.notes !== undefined ? input.notes : (existing?.notes ?? null),
      isFavorite: input.isFavorite ?? existing?.isFavorite ?? false,
      startedAt,
      finishedAt,
    };

    return tx.libraryEntry.upsert({
      where: {
        userId_gameId: { userId, gameId: input.gameId },
      },
      update: data,
      create: {
        userId,
        gameId: input.gameId,
        ...data,
      },
      select: libraryEntrySelect,
    });
  });

  return toPlainLibraryEntry(entry);
}

export async function deleteLibraryEntry(userId: string, entryId: string) {
  const entry = await prisma.libraryEntry.findFirst({
    where: { id: entryId, userId },
    select: {
      id: true,
      game: { select: { slug: true } },
    },
  });

  if (!entry) {
    throw new AppError("NOT_FOUND", "Entry not found.");
  }

  const deleted = await prisma.libraryEntry.deleteMany({
    where: { id: entryId, userId },
  });

  if (deleted.count === 0) {
    throw new AppError("NOT_FOUND", "Entry not found.");
  }

  return { gameSlug: entry.game.slug };
}

export async function toggleFavorite(userId: string, entryId: string) {
  const entry = await prisma.$transaction(async (tx) => {
    const existing = await tx.libraryEntry.findFirst({
      where: { id: entryId, userId },
      select: { id: true, isFavorite: true },
    });

    if (!existing) {
      throw new AppError("NOT_FOUND", "Entry not found.");
    }

    return tx.libraryEntry.update({
      where: { id: existing.id },
      data: { isFavorite: !existing.isFavorite },
      select: libraryEntrySelect,
    });
  });

  return toPlainLibraryEntry(entry);
}
