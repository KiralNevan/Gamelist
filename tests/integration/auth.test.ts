import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { USERNAME_PATTERN } from "@/lib/validations/auth";

const BASE_URL = "http://localhost:3000/api/auth";
const ORIGIN = "http://localhost:3000";

function uniqueId() {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 12);
}

function makeUser(overrides: Record<string, unknown> = {}) {
  const id = uniqueId();

  return {
    name: "Test User",
    email: `test-auth-${id}@example.com`,
    username: `test_${id.slice(0, 8)}`,
    password: "Password123!",
    ...overrides,
  };
}

function authRequest(path: string, init: RequestInit) {
  return new Request(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      "content-type": "application/json",
      origin: ORIGIN,
      ...init.headers,
    },
  });
}

function sessionCookie(response: Response) {
  const headers = response.headers as Headers & {
    getSetCookie?: () => string[];
  };
  const cookies = typeof headers.getSetCookie === "function" ? headers.getSetCookie() : [];

  if (cookies.length > 0) {
    return cookies.map((cookie) => cookie.split(";")[0]).join("; ");
  }

  const fallback = response.headers.get("set-cookie");
  return fallback ? fallback.split(";")[0] : "";
}

async function signUp(payload: Record<string, unknown>) {
  return auth.handler(
    authRequest("/sign-up/email", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  );
}

async function signIn(email: string, password: string) {
  return auth.handler(
    authRequest("/sign-in/email", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  );
}

async function signOut(cookie: string) {
  return auth.handler(
    authRequest("/sign-out", {
      method: "POST",
      headers: { cookie },
      body: JSON.stringify({}),
    }),
  );
}

async function getSession(cookie: string) {
  const response = await auth.handler(
    authRequest("/get-session", {
      method: "GET",
      headers: { cookie },
    }),
  );

  return {
    response,
    body: await response.json(),
  };
}

beforeAll(async () => {
  await prisma.user.deleteMany({
    where: { email: { startsWith: "test-auth-" } },
  });
  await prisma.verification.deleteMany();
});

afterAll(async () => {
  await prisma.user.deleteMany({
    where: { email: { startsWith: "test-auth-" } },
  });
  await prisma.verification.deleteMany();
  await prisma.$disconnect();
});

describe("email/password auth", () => {
  it("registers a user with role user and creates a session", async () => {
    const payload = makeUser();

    const response = await signUp(payload);
    expect(response.status).toBe(200);

    const dbUser = await prisma.user.findUnique({
      where: { email: payload.email },
    });
    expect(dbUser?.role).toBe("user");
    expect(dbUser?.banned).toBe(false);

    const cookie = sessionCookie(response);
    expect(cookie).not.toBe("");

    const session = await getSession(cookie);
    expect(session.response.status).toBe(200);
    expect(session.body.user.email).toBe(payload.email);
  });

  it("logs in, reads the session, and logs out", async () => {
    const payload = makeUser();
    const signUpResponse = await signUp(payload);
    const firstCookie = sessionCookie(signUpResponse);

    await signOut(firstCookie);
    const afterSignOut = await getSession(firstCookie);
    expect(afterSignOut.body).toBeNull();

    const loginResponse = await signIn(payload.email, payload.password);
    expect(loginResponse.status).toBe(200);

    const loginCookie = sessionCookie(loginResponse);
    const session = await getSession(loginCookie);
    expect(session.body.user.email).toBe(payload.email);

    await signOut(loginCookie);
    const afterLogout = await getSession(loginCookie);
    expect(afterLogout.body).toBeNull();
  });

  it("rejects a duplicate username", async () => {
    const first = makeUser();
    const second = makeUser({ username: first.username });

    expect((await signUp(first)).status).toBe(200);

    const duplicate = await signUp(second);
    expect(duplicate.status).toBe(409);

    const created = await prisma.user.findUnique({
      where: { email: second.email },
    });
    expect(created).toBeNull();
  });

  it("rejects a duplicate email", async () => {
    const first = makeUser();
    const second = makeUser({ email: first.email });

    expect((await signUp(first)).status).toBe(200);

    const duplicate = await signUp(second);
    expect(duplicate.status).toBeGreaterThanOrEqual(400);
    expect(duplicate.status).toBeLessThan(500);

    const created = await prisma.user.findUnique({
      where: { username: second.username },
    });
    expect(created).toBeNull();
  });

  it("rejects a weak password", async () => {
    const payload = makeUser({ password: "short" });

    const response = await signUp(payload);
    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(response.status).toBeLessThan(500);

    const created = await prisma.user.findUnique({
      where: { email: payload.email },
    });
    expect(created).toBeNull();
  });

  it("rejects an invalid username", async () => {
    const payload = makeUser({ username: "ab" });

    const response = await signUp(payload);
    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(response.status).toBeLessThan(500);

    const created = await prisma.user.findUnique({
      where: { email: payload.email },
    });
    expect(created).toBeNull();
  });

  it("ignores role and banned injection from the client", async () => {
    const payload = makeUser({ role: "admin", banned: true });

    const response = await signUp(payload);
    const created = await prisma.user.findUnique({
      where: { email: payload.email },
    });

    if (response.status === 200) {
      expect(created).not.toBeNull();
      expect(created?.role).toBe("user");
      expect(created?.banned).toBe(false);
    } else {
      expect(response.status).toBeGreaterThanOrEqual(400);
      expect(created).toBeNull();
    }
  });

  it("generates a valid username when one is missing", async () => {
    const payload = makeUser();
    delete (payload as { username?: string }).username;

    const response = await signUp(payload);
    expect(response.status).toBe(200);

    const created = await prisma.user.findUnique({
      where: { email: payload.email },
    });

    expect(created?.username).toMatch(USERNAME_PATTERN);
  });

  it("normalizes usernames to lowercase", async () => {
    const id = uniqueId();
    const payload = makeUser({ username: `Test_${id.slice(0, 6)}` });

    const response = await signUp(payload);
    expect(response.status).toBe(200);

    const created = await prisma.user.findUnique({
      where: { email: payload.email },
    });

    expect(created?.username).toBe(payload.username.toLowerCase());
  });

  it("rejects a banned user at sign-in", async () => {
    const payload = makeUser();

    expect((await signUp(payload)).status).toBe(200);

    const created = await prisma.user.findUnique({
      where: { email: payload.email },
    });
    expect(created).not.toBeNull();

    await prisma.user.update({
      where: { id: created!.id },
      data: { banned: true },
    });

    const response = await signIn(payload.email, payload.password);
    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(response.status).toBeLessThan(500);
  });

  it("builds a Google OAuth URL with PKCE and expected scopes", async () => {
    const response = await auth.handler(
      authRequest("/sign-in/social", {
        method: "POST",
        body: JSON.stringify({ provider: "google", callbackURL: "/" }),
      }),
    );

    expect(response.status).toBe(200);

    const body = (await response.json()) as { url?: string };
    expect(body.url).toBeTruthy();

    const url = new URL(body.url!);
    expect(url.origin).toBe("https://accounts.google.com");
    expect(url.searchParams.get("redirect_uri")).toBe(
      "http://localhost:3000/api/auth/callback/google",
    );

    const scope = url.searchParams.get("scope") ?? "";
    expect(scope).toContain("openid");
    expect(scope).toContain("email");
    expect(scope).toContain("profile");
    expect(url.searchParams.get("state")).toBeTruthy();
    expect(url.searchParams.get("code_challenge")).toBeTruthy();
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
  });
});
