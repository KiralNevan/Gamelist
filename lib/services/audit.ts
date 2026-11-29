import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";

export const ADMIN_ACTIONS = {
  GAME_IMPORT: "game.import",
  GAME_UPDATE: "game.update",
  GAME_HIDE: "game.hide",
  GAME_UNHIDE: "game.unhide",
  USER_BAN: "user.ban",
  USER_UNBAN: "user.unban",
  USER_ROLE_CHANGE: "user.role_change",
  REVIEW_HIDE: "review.hide",
  REVIEW_UNHIDE: "review.unhide",
  REVIEW_DELETE: "review.delete",
} as const;

export type AdminAction = (typeof ADMIN_ACTIONS)[keyof typeof ADMIN_ACTIONS];
export type AuditTargetType = "game" | "user" | "review";

type AuditClient = PrismaClient | Prisma.TransactionClient;

export type AuditInput = {
  adminId: string;
  action: AdminAction;
  targetType: AuditTargetType;
  targetId: string;
  metadata?: Prisma.InputJsonValue;
  ipAddress?: string | null;
  userAgent?: string | null;
};

export async function recordAdminAction(input: AuditInput, client: AuditClient = prisma) {
  return client.adminAuditLog.create({
    data: {
      adminId: input.adminId,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
      metadata: input.metadata,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    },
  });
}

export type AuditListOptions = {
  page?: number;
  pageSize?: number;
  action?: string;
  targetType?: string;
};

export async function listAuditLogs(options: AuditListOptions = {}) {
  const page = Math.max(1, Math.trunc(options.page ?? 1));
  const pageSize = Math.min(50, Math.max(1, Math.trunc(options.pageSize ?? 25)));
  const where: Prisma.AdminAuditLogWhereInput = {};

  if (options.action) {
    where.action = options.action;
  }

  if (options.targetType) {
    where.targetType = options.targetType;
  }

  const [items, total] = await prisma.$transaction([
    prisma.adminAuditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        action: true,
        targetType: true,
        targetId: true,
        metadata: true,
        ipAddress: true,
        userAgent: true,
        createdAt: true,
        admin: {
          select: {
            username: true,
            name: true,
          },
        },
      },
    }),
    prisma.adminAuditLog.count({ where }),
  ]);

  return {
    items: items.map((item) => ({
      ...item,
      createdAt: item.createdAt.toISOString(),
    })),
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  };
}
