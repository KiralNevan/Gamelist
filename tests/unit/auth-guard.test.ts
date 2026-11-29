import { beforeEach, describe, expect, it, vi } from "vitest";

const { getSession, redirectMock, notFoundMock } = vi.hoisted(() => ({
  getSession: vi.fn(),
  redirectMock: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
  notFoundMock: vi.fn(() => {
    throw new Error("NOT_FOUND");
  }),
}));

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers()),
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
  notFound: notFoundMock,
}));

vi.mock("@/lib/auth", () => ({
  auth: {
    api: {
      getSession,
    },
  },
}));

async function loadGuard() {
  vi.resetModules();
  return import("@/lib/auth-guard");
}

const user = {
  id: "user_1",
  role: "user",
  banned: false,
};

const admin = {
  id: "admin_1",
  role: "admin",
  banned: false,
};

beforeEach(() => {
  getSession.mockReset();
  redirectMock.mockClear();
  notFoundMock.mockClear();
});

describe("getCurrentUser", () => {
  it("returns the session user", async () => {
    getSession.mockResolvedValue({ user });
    const guard = await loadGuard();

    await expect(guard.getCurrentUser()).resolves.toEqual(user);
  });

  it("returns null without a session", async () => {
    getSession.mockResolvedValue(null);
    const guard = await loadGuard();

    await expect(guard.getCurrentUser()).resolves.toBeNull();
  });
});

describe("action guards", () => {
  it("rejects an unauthenticated action", async () => {
    getSession.mockResolvedValue(null);
    const guard = await loadGuard();

    await expect(guard.requireUserForAction()).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
    });
  });

  it("rejects a banned user", async () => {
    getSession.mockResolvedValue({ user: { ...user, banned: true } });
    const guard = await loadGuard();

    await expect(guard.requireUserForAction()).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
    });
  });

  it("hides admin actions from normal users", async () => {
    getSession.mockResolvedValue({ user });
    const guard = await loadGuard();

    await expect(guard.requireAdminForAction()).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("allows admins", async () => {
    getSession.mockResolvedValue({ user: admin });
    const guard = await loadGuard();

    await expect(guard.requireAdminForAction()).resolves.toEqual(admin);
  });
});

describe("page guards", () => {
  it("redirects unauthenticated users to login", async () => {
    getSession.mockResolvedValue(null);
    const guard = await loadGuard();

    await expect(guard.requireUser()).rejects.toThrow("REDIRECT:/login");
    expect(redirectMock).toHaveBeenCalledWith("/login");
  });

  it("returns 404 for non-admin pages", async () => {
    getSession.mockResolvedValue({ user });
    const guard = await loadGuard();

    await expect(guard.requireAdmin()).rejects.toThrow("NOT_FOUND");
    expect(notFoundMock).toHaveBeenCalled();
  });

  it("allows admins on admin pages", async () => {
    getSession.mockResolvedValue({ user: admin });
    const guard = await loadGuard();

    await expect(guard.requireAdmin()).resolves.toEqual(admin);
  });
});
