import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const rawgMocks = vi.hoisted(() => ({
  fetchGameDetail: vi.fn(),
  searchGames: vi.fn(),
}));

vi.mock("@/lib/rawg/client", () => ({
  getRawgClient: () => ({
    fetchGameDetail: rawgMocks.fetchGameDetail,
    searchGames: rawgMocks.searchGames,
  }),
}));

import { prisma } from "@/lib/db";
import * as adminGames from "@/lib/services/admin/games";
import * as adminReviews from "@/lib/services/admin/reviews";
import * as adminUsers from "@/lib/services/admin/users";
import { getGameBySlug } from "@/lib/services/games";
import { getGameReviews, getUserReviews } from "@/lib/services/reviews";

const run = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
const rawgGenreSlug = `test-admin-genre-${run}`;
const rawgPlatformSlug = `test-admin-platform-${run}`;
const rawgGameSlug = `test-admin-rawg-${run}`;

let adminOne: { id: string };
let adminTwo: { id: string };
let normalUser: { id: string; username: string };
let editGame: { id: string; slug: string };
let reviewCounter = 0;

async function cleanup() {
  await prisma.adminAuditLog.deleteMany();
  await prisma.game.deleteMany({
    where: { slug: { startsWith: "test-admin-" } },
  });
  await prisma.user.deleteMany({
    where: { email: { startsWith: "test-admin-" } },
  });
  await prisma.genre.deleteMany({
    where: { slug: { startsWith: "test-admin-" } },
  });
  await prisma.platform.deleteMany({
    where: { slug: { startsWith: "test-admin-" } },
  });
}

async function createReviewFixture() {
  reviewCounter++;
  const game = await prisma.game.create({
    data: {
      rawgId: 970_000_000 + reviewCounter,
      slug: `test-admin-review-${run}-${reviewCounter}`,
      name: `Admin Review Game ${reviewCounter}`,
      screenshots: [],
    },
    select: { id: true, slug: true, name: true },
  });
  const review = await prisma.review.create({
    data: {
      userId: normalUser.id,
      gameId: game.id,
      body: "This is an admin moderation test review.",
    },
    select: { id: true },
  });

  return { game, review };
}

beforeAll(async () => {
  await cleanup();

  adminOne = await prisma.user.create({
    data: {
      id: crypto.randomUUID(),
      name: "Admin One",
      email: `test-admin-${run}-one@example.com`,
      username: `test_admin_${run}_one`,
      emailVerified: false,
      role: "admin",
      banned: false,
    },
    select: { id: true },
  });
  adminTwo = await prisma.user.create({
    data: {
      id: crypto.randomUUID(),
      name: "Admin Two",
      email: `test-admin-${run}-two@example.com`,
      username: `test_admin_${run}_two`,
      emailVerified: false,
      role: "admin",
      banned: false,
    },
    select: { id: true },
  });
  normalUser = await prisma.user.create({
    data: {
      id: crypto.randomUUID(),
      name: "Normal User",
      email: `test-admin-${run}-user@example.com`,
      username: `test_admin_${run}_user`,
      emailVerified: false,
      role: "user",
      banned: false,
    },
    select: { id: true, username: true },
  });

  editGame = await prisma.game.create({
    data: {
      rawgId: 960_000_001,
      slug: `test-admin-edit-${run}`,
      name: "Admin Edit Game",
      description: "Original description",
      screenshots: [],
    },
    select: { id: true, slug: true },
  });
});

beforeEach(async () => {
  await prisma.user.update({
    where: { id: adminOne.id },
    data: { role: "admin", banned: false, banReason: null, banExpires: null },
  });
  await prisma.user.update({
    where: { id: adminTwo.id },
    data: { role: "admin", banned: false, banReason: null, banExpires: null },
  });
  await prisma.user.update({
    where: { id: normalUser.id },
    data: { role: "user", banned: false, banReason: null, banExpires: null },
  });
  await prisma.session.deleteMany({ where: { userId: normalUser.id } });
  await prisma.game.update({
    where: { id: editGame.id },
    data: { isHidden: false, hiddenAt: null, hiddenById: null },
  });
});

afterAll(async () => {
  await cleanup();
  await prisma.$disconnect();
});

describe("admin game service", () => {
  it("imports a RAWG game and writes an audit entry", async () => {
    rawgMocks.fetchGameDetail.mockResolvedValue({
      id: 950_000_001,
      slug: rawgGameSlug,
      name: "Admin Imported Game",
      released: "2020-01-02",
      background_image: "https://media.rawg.io/admin.jpg",
      rating: 4.5,
      ratings_count: 10,
      metacritic: 80,
      added: 100,
      genres: [{ id: 1, name: "Admin Genre", slug: rawgGenreSlug }],
      platforms: [
        {
          platform: { id: 1, name: "Admin Platform", slug: rawgPlatformSlug },
        },
      ],
      short_screenshots: [],
      description_raw: "Imported from RAWG.",
    });

    const game = await adminGames.importRawgGame(adminOne.id, 950_000_001);

    expect(game).toMatchObject({
      rawgId: 950_000_001,
      slug: rawgGameSlug,
      name: "Admin Imported Game",
    });

    const audit = await prisma.adminAuditLog.findFirst({
      where: {
        action: "game.import",
        targetId: game.id,
      },
    });

    expect(audit?.adminId).toBe(adminOne.id);
  });

  it("updates and hides a game, with audit entries and public visibility", async () => {
    const updated = await adminGames.updateAdminGame(adminOne.id, editGame.id, {
      name: "Admin Edit Game Updated",
      coverUrl: "https://media.rawg.io/updated.jpg",
      metacritic: 90,
    });

    expect(updated.name).toBe("Admin Edit Game Updated");
    expect(updated.metacritic).toBe(90);

    await adminGames.setAdminGameHidden(adminOne.id, editGame.id, true, "test hide");
    await expect(getGameBySlug(editGame.slug)).resolves.toBeNull();

    await adminGames.setAdminGameHidden(adminOne.id, editGame.id, false);
    await expect(getGameBySlug(editGame.slug)).resolves.not.toBeNull();

    const actions = await prisma.adminAuditLog.findMany({
      where: { targetId: editGame.id },
      select: { action: true },
      orderBy: { createdAt: "asc" },
    });

    expect(new Set(actions.map((entry) => entry.action))).toEqual(
      new Set(["game.update", "game.hide", "game.unhide"]),
    );
  });

  it("lists games for the admin console", async () => {
    const result = await adminGames.listAdminGames({
      q: "Admin Edit Game",
    });

    expect(result.total).toBeGreaterThanOrEqual(1);
    expect(result.items[0]?.slug).toBe(editGame.slug);
  });
});

describe("admin user service", () => {
  it("keeps email out of the list but available in detail, and never exposes notes", async () => {
    const list = await adminUsers.listAdminUsers({
      q: normalUser.username,
    });
    const detail = await adminUsers.getAdminUser(normalUser.id);

    expect(list.items[0]).not.toHaveProperty("email");
    expect(detail?.email).toBe(`test-admin-${run}-user@example.com`);
    expect(detail).not.toHaveProperty("notes");
  });

  it("bans and unbans a user, revokes sessions, and audits both actions", async () => {
    await prisma.session.create({
      data: {
        id: crypto.randomUUID(),
        token: `test-admin-session-${run}`,
        expiresAt: new Date(Date.now() + 60_000),
        userId: normalUser.id,
      },
    });

    const banned = await adminUsers.banAdminUser(adminOne.id, normalUser.id, {
      reason: "spam",
      durationDays: 7,
    });

    expect(banned.banned).toBe(true);
    expect(banned.banReason).toBe("spam");
    expect(banned.banExpires).not.toBeNull();
    await expect(prisma.session.count({ where: { userId: normalUser.id } })).resolves.toBe(0);

    const bannedAudit = await prisma.adminAuditLog.findFirst({
      where: { action: "user.ban", targetId: normalUser.id },
    });
    expect(bannedAudit?.adminId).toBe(adminOne.id);

    const unbanned = await adminUsers.unbanAdminUser(adminOne.id, normalUser.id);
    expect(unbanned.banned).toBe(false);
    expect(unbanned.banReason).toBeNull();

    const unbanAudit = await prisma.adminAuditLog.findFirst({
      where: { action: "user.unban", targetId: normalUser.id },
    });
    expect(unbanAudit?.adminId).toBe(adminOne.id);
  });

  it("blocks self-ban and self-demotion", async () => {
    await expect(
      adminUsers.banAdminUser(adminOne.id, adminOne.id, { reason: "nope" }),
    ).rejects.toMatchObject({ code: "CONFLICT" });

    await expect(
      adminUsers.changeAdminUserRole(adminOne.id, adminOne.id, "user"),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("changes roles and blocks demoting the last active admin", async () => {
    const promoted = await adminUsers.changeAdminUserRole(adminOne.id, normalUser.id, "admin");
    expect(promoted.role).toBe("admin");

    const demoted = await adminUsers.changeAdminUserRole(adminOne.id, normalUser.id, "user");
    expect(demoted.role).toBe("user");

    await prisma.user.update({
      where: { id: adminOne.id },
      data: { banned: true },
    });

    await expect(
      adminUsers.changeAdminUserRole(adminOne.id, adminTwo.id, "user"),
    ).rejects.toMatchObject({ code: "CONFLICT" });

    await prisma.user.update({
      where: { id: adminOne.id },
      data: { banned: false },
    });
  });
});

describe("admin review moderation", () => {
  it("hides and unhides a review with audit entries and correct visibility", async () => {
    const { game, review } = await createReviewFixture();

    const hidden = await adminReviews.hideAdminReview(adminOne.id, review.id, "spam");
    expect(hidden.gameSlug).toBe(game.slug);

    const publicAfterHide = await getGameReviews(game.id);
    const ownerAfterHide = await getUserReviews(normalUser.id, normalUser.id);
    expect(publicAfterHide.total).toBe(0);
    expect(ownerAfterHide.total).toBe(1);
    expect(ownerAfterHide.items[0]?.isHidden).toBe(true);

    await adminReviews.unhideAdminReview(adminOne.id, review.id);
    const publicAfterUnhide = await getGameReviews(game.id);
    expect(publicAfterUnhide.total).toBe(1);

    const actions = await prisma.adminAuditLog.findMany({
      where: { targetId: review.id },
      select: { action: true },
      orderBy: { createdAt: "asc" },
    });
    expect(new Set(actions.map((entry) => entry.action))).toEqual(
      new Set(["review.hide", "review.unhide"]),
    );
  });

  it("deletes a review and audits it", async () => {
    const { game, review } = await createReviewFixture();

    const result = await adminReviews.deleteAdminReview(adminOne.id, review.id);
    expect(result.gameSlug).toBe(game.slug);
    await expect(getGameReviews(game.id)).resolves.toMatchObject({ total: 0 });

    const audit = await prisma.adminAuditLog.findFirst({
      where: { action: "review.delete", targetId: review.id },
    });
    expect(audit?.adminId).toBe(adminOne.id);
  });
});
