import { prisma } from "@/lib/db";
import { listAuditLogs } from "@/lib/services/audit";

export async function getAdminDashboard() {
  const [
    games,
    hiddenGames,
    users,
    bannedUsers,
    reviews,
    hiddenReviews,
    libraryEntries,
    recentAudit,
  ] = await Promise.all([
    prisma.game.count(),
    prisma.game.count({ where: { isHidden: true } }),
    prisma.user.count(),
    prisma.user.count({ where: { banned: true } }),
    prisma.review.count(),
    prisma.review.count({ where: { isHidden: true } }),
    prisma.libraryEntry.count(),
    listAuditLogs({ page: 1, pageSize: 8 }),
  ]);

  return {
    games,
    hiddenGames,
    users,
    bannedUsers,
    reviews,
    hiddenReviews,
    libraryEntries,
    recentAudit: recentAudit.items,
  };
}
