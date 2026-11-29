import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { ADMIN_ACTIONS, recordAdminAction } from "@/lib/services/audit";

const adminUserListSelect = {
  id: true,
  username: true,
  name: true,
  role: true,
  banned: true,
  banReason: true,
  banExpires: true,
  createdAt: true,
  _count: {
    select: {
      libraryEntries: true,
      reviews: true,
    },
  },
} satisfies Prisma.UserSelect;

const adminUserDetailSelect = {
  id: true,
  username: true,
  name: true,
  email: true,
  role: true,
  banned: true,
  banReason: true,
  banExpires: true,
  createdAt: true,
  _count: {
    select: {
      libraryEntries: true,
      reviews: true,
    },
  },
} satisfies Prisma.UserSelect;

type AdminUserListRow = Prisma.UserGetPayload<{
  select: typeof adminUserListSelect;
}>;
type AdminUserDetailRow = Prisma.UserGetPayload<{
  select: typeof adminUserDetailSelect;
}>;

export type AdminUserListOptions = {
  page?: number;
  pageSize?: number;
  q?: string;
  banned?: boolean;
};

function toAdminUserList(row: AdminUserListRow) {
  return {
    id: row.id,
    username: row.username,
    name: row.name,
    role: row.role,
    banned: row.banned,
    banReason: row.banReason,
    banExpires: row.banExpires?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    counts: {
      libraryEntries: row._count.libraryEntries,
      reviews: row._count.reviews,
    },
  };
}

function toAdminUserDetail(row: AdminUserDetailRow) {
  return {
    id: row.id,
    username: row.username,
    name: row.name,
    email: row.email,
    role: row.role,
    banned: row.banned,
    banReason: row.banReason,
    banExpires: row.banExpires?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    counts: {
      libraryEntries: row._count.libraryEntries,
      reviews: row._count.reviews,
    },
  };
}

export async function listAdminUsers(options: AdminUserListOptions = {}) {
  const page = Math.max(1, Math.trunc(options.page ?? 1));
  const pageSize = Math.min(50, Math.max(1, Math.trunc(options.pageSize ?? 25)));
  const where: Prisma.UserWhereInput = {};

  if (options.q?.trim()) {
    const query = options.q.trim();
    where.OR = [
      { username: { contains: query, mode: "insensitive" } },
      { email: { contains: query, mode: "insensitive" } },
      { name: { contains: query, mode: "insensitive" } },
    ];
  }

  if (options.banned !== undefined) {
    where.banned = options.banned;
  }

  const [items, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: adminUserListSelect,
    }),
    prisma.user.count({ where }),
  ]);

  return {
    items: items.map(toAdminUserList),
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getAdminUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: adminUserDetailSelect,
  });

  return user ? toAdminUserDetail(user) : null;
}

export async function banAdminUser(
  adminId: string,
  userId: string,
  input: { reason: string; durationDays?: number },
) {
  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(424242)`;

    const target = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, banned: true, username: true },
    });

    if (!target) {
      throw new AppError("NOT_FOUND", "User not found.");
    }

    if (target.id === adminId) {
      throw new AppError("CONFLICT", "You cannot ban yourself.");
    }

    if (target.role === "admin" && !target.banned) {
      const activeAdmins = await tx.user.count({
        where: { role: "admin", banned: false },
      });

      if (activeAdmins <= 1) {
        throw new AppError("CONFLICT", "Cannot ban the last active admin.");
      }
    }

    const banExpires = input.durationDays
      ? new Date(Date.now() + input.durationDays * 24 * 60 * 60 * 1000)
      : null;

    await tx.user.update({
      where: { id: userId },
      data: {
        banned: true,
        banReason: input.reason,
        banExpires,
      },
    });

    await tx.session.deleteMany({ where: { userId } });

    await recordAdminAction(
      {
        adminId,
        action: ADMIN_ACTIONS.USER_BAN,
        targetType: "user",
        targetId: userId,
        metadata: {
          reason: input.reason,
          durationDays: input.durationDays ?? null,
          username: target.username,
        },
      },
      tx,
    );
  });

  const user = await getAdminUser(userId);
  if (!user) throw new AppError("NOT_FOUND", "User not found.");
  return user;
}

export async function unbanAdminUser(adminId: string, userId: string) {
  await prisma.$transaction(async (tx) => {
    const target = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true, username: true, banned: true },
    });

    if (!target) {
      throw new AppError("NOT_FOUND", "User not found.");
    }

    await tx.user.update({
      where: { id: userId },
      data: { banned: false, banReason: null, banExpires: null },
    });

    await recordAdminAction(
      {
        adminId,
        action: ADMIN_ACTIONS.USER_UNBAN,
        targetType: "user",
        targetId: userId,
        metadata: { username: target.username },
      },
      tx,
    );
  });

  const user = await getAdminUser(userId);
  if (!user) throw new AppError("NOT_FOUND", "User not found.");
  return user;
}

export async function changeAdminUserRole(adminId: string, userId: string, role: "user" | "admin") {
  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(424242)`;

    const target = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, banned: true, username: true },
    });

    if (!target) {
      throw new AppError("NOT_FOUND", "User not found.");
    }

    if (target.id === adminId && role === "user") {
      throw new AppError("CONFLICT", "You cannot demote yourself.");
    }

    if (target.role === "admin" && role === "user" && !target.banned) {
      const activeAdmins = await tx.user.count({
        where: { role: "admin", banned: false },
      });

      if (activeAdmins <= 1) {
        throw new AppError("CONFLICT", "Cannot demote the last active admin.");
      }
    }

    if (target.role === role) {
      return;
    }

    await tx.user.update({
      where: { id: userId },
      data: { role },
    });

    await recordAdminAction(
      {
        adminId,
        action: ADMIN_ACTIONS.USER_ROLE_CHANGE,
        targetType: "user",
        targetId: userId,
        metadata: {
          from: target.role,
          to: role,
          username: target.username,
        },
      },
      tx,
    );
  });

  const user = await getAdminUser(userId);
  if (!user) throw new AppError("NOT_FOUND", "User not found.");
  return user;
}
