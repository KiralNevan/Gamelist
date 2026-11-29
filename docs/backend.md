# Backend Specification — GameList

**Status:** Draft for review
**Version:** 1.0
**Date:** 29 November 2026
**Scope:** MVP + Admin Core + Google Sign-In
**Companions:** [`docs/PRD.md`](PRD.md) · [`docs/architecture.md`](architecture.md) · [`todo.md`](../todo.md)

---

## 1. Purpose and Principles

This document is the backend contract: environment, Prisma, authentication, authorization, API keys, error handling, rate limits, audit logging, testing, and operations. Frontend work must follow these contracts.

Principles:

1. **Server is the source of truth.** UI checks are UX; server checks are security.
2. **Services own business logic.** Server Actions are thin adapters.
3. **Validate at every boundary.** Zod parses all external input.
4. **Least privilege.** Users touch only their data; admins use a separate surface.
5. **Fail safely.** Users get clear, non-sensitive messages; logs get the details.
6. **External services are unreliable.** Timeouts, retries, and safe fallbacks are mandatory.
7. **Secrets never reach the browser.**
8. **Every admin mutation is auditable.**

---

## 2. Runtime and Environment

| Item | Value |
|---|---|
| Runtime | Node.js 24 |
| Framework | Next.js 16.4.5, App Router |
| Language | TypeScript strict |
| Database | PostgreSQL 17 (Docker local; Neon/Supabase production) |
| ORM | Prisma 7 + `@prisma/adapter-pg` |
| Auth | Better Auth 1.7 (database sessions, Google OAuth, admin plugin) |
| Validation | Zod |
| Tests | Vitest, React Testing Library, Playwright |
| Package manager | npm |

### 2.1 Environment variables

| Variable | Required | Secret | Used by | Notes |
|---|---|---|---|---|
| `NODE_ENV` | No | No | Next.js, scripts | `development`, `test`, `production` |
| `DATABASE_URL` | Yes | **Yes** | Prisma, app | Local: Docker. Production: pooled Neon/Supabase URL |
| `TEST_DATABASE_URL` | Test only | **Yes** | Vitest | Separate `gamelist_test` database |
| `BETTER_AUTH_SECRET` | Yes | **Yes** | Better Auth | ≥ 32 random characters |
| `BETTER_AUTH_URL` | Yes | No | Better Auth | Exact origin, e.g. `http://localhost:3000` |
| `GOOGLE_CLIENT_ID` | Production | No* | Better Auth | Client ID is public by nature |
| `GOOGLE_CLIENT_SECRET` | Production | **Yes** | Better Auth | Never expose |
| `RAWG_API_KEY` | Import only | **Yes** | CLI import, admin import | Never expose; never log full URLs |
| `SENTRY_DSN` | No | **Yes** | Monitoring | Optional, later |

\* Client ID is not a secret, but it is still configured server-side for clarity.

`.env.example` is committed with placeholders. `.env` is local and gitignored. `.env.test` points to the test database and is gitignored. Production variables live in Vercel/Neon dashboards.

### 2.2 Environment validation

`lib/env.ts` validates the Next.js server environment with Zod and fails fast on missing required values.

```ts
import "server-only";
import { z } from "zod";

const schema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    DATABASE_URL: z.string().min(1),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.string().url(),
    GOOGLE_CLIENT_ID: z.string().min(1).optional(),
    GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),
    RAWG_API_KEY: z.string().min(1).optional(),
  })
  .superRefine((env, ctx) => {
    if (
      env.NODE_ENV === "production" &&
      (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET)
    ) {
      ctx.addIssue({
        code: "custom",
        message:
          "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are required in production",
      });
    }
  });

export const env = schema.parse(process.env);

export const googleEnabled = Boolean(
  env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET,
);
```

Rules:

- `lib/env.ts` is **Next.js server-only**. CLI scripts (`import-rawg`, `make-admin`) load `.env` with `dotenv/config` and validate only the variables they need. They must not import `lib/env.ts` or `lib/db.ts`.
- Google OAuth is optional in development: if credentials are missing, the Google button is hidden and a warning is logged. Production requires it.
- `RAWG_API_KEY` is required only for imports; the app can serve the catalog without it.
- Never print the full env object. Redact secrets in logs.

### 2.3 Secret rotation

| Secret | Rotation impact | Procedure |
|---|---|---|
| `RAWG_API_KEY` | Imports fail until updated | Create a new key, update env, redeploy/rerun import, revoke old key |
| `GOOGLE_CLIENT_SECRET` | Google sign-in fails until updated | Create a new secret in Google Cloud, update env, verify login, delete old secret |
| `BETTER_AUTH_SECRET` | May invalidate sessions | Rotate during low traffic; expect users to sign in again |
| `DATABASE_URL` | Full outage if wrong | Update connection string, redeploy, verify pooling and backups |

Never store keys in the repository, screenshots, chat logs, or error messages.

---

## 3. Backend Structure

```text
lib/
  auth.ts               # Better Auth server instance
  auth-client.ts        # Better Auth React client
  auth-guard.ts         # getCurrentUser / requireUser / requireAdmin variants
  db.ts                 # Prisma client + adapter (server-only)
  env.ts                # Zod-validated server env
  errors.ts             # AppError, ErrorCode, mapping, ActionResult
  validations/          # Zod schemas
  services/             # business logic, no cookies/headers
  actions/              # "use server" entry points
  rawg/
    client.ts           # fetch + retry + timeout
    mapper.ts           # RAWG -> internal DTO
    types.ts
  audit.ts              # audit action constants/types
scripts/
  import-rawg.ts
  make-admin.ts
prisma/
  schema.prisma
  migrations/
  seed.ts
tests/
  unit/
  integration/
  mocks/
```

### Dependency rules

- `app/` → `lib/actions` → `lib/services` → `lib/db`.
- `lib/services` must not import `next/headers`, `next/navigation`, or React.
- `lib/actions` may use `headers()`, `redirect()`, `revalidatePath()`, and `requireUser*`.
- Client components must never import `lib/db`, `lib/auth`, or server-only services.
- Add `import "server-only"` to `lib/db.ts`, `lib/auth.ts`, and `lib/env.ts`.

---

## 4. Database and Prisma

### 4.1 Prisma 7 setup

- `prisma.config.ts` loads `dotenv/config`, points to `prisma/schema.prisma`, and reads `DATABASE_URL`.
- Generator: `prisma-client`, output `generated/prisma`.
- Client: `PrismaClient` with `PrismaPg` adapter.
- `lib/db.ts` is server-only and reused across hot reloads via a global singleton.

```ts
import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { env } from "@/lib/env";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

const adapter = new PrismaPg({
  connectionString: env.DATABASE_URL,
});

export const prisma =
  globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
```

### 4.2 Schema overview

| Model | Purpose | Key constraints |
|---|---|---|
| `User` | Account + profile | `username` unique, `email` unique, `role` default `user` |
| `Session` | Better Auth sessions | `token` unique, expiry, user FK |
| `Account` | Credentials/OAuth providers | Provider + provider account ID; password hash for credentials |
| `Verification` | Better Auth verification records | Identifier/value/expiry |
| `Game` | Catalog | `rawgId` unique, `slug` unique, `isHidden` |
| `Genre`, `Platform` | Filters | `slug` unique, `rawgId` unique |
| `LibraryEntry` | Personal library | Unique `(userId, gameId)`, rating 1–10, hours ≥ 0 |
| `Review` | Reviews | Unique `(userId, gameId)`, `isHidden` |
| `AdminAuditLog` | Admin audit | Insert-only, actor/action/target/metadata |

Detailed fields and relations are in the PRD and schema. Important rules:

- `User.username` is required and unique. OAuth users get a generated username via a Better Auth database hook.
- `User.emailVerified` is `true` for Google users (Google verified the email) and `false` for email/password users in the MVP.
- `User.role` is `user` or `admin` (lowercase, Better Auth admin plugin default).
- `Game.isHidden` and `Review.isHidden` are booleans plus moderation metadata.
- `LibraryEntry.notes` is private; no public query selects it.
- `AdminAuditLog` never stores private notes or full review bodies.

### 4.2.1 PostgreSQL-specific rules

- **IDs:** Better Auth controls `User`/`Session`/`Account` IDs (strings). App models use `cuid()` for opaque, URL-safe IDs; public routes use slug/username. This is an intentional deviation from the `BIGINT GENERATED ALWAYS AS IDENTITY` default: the app is small, IDs are not exposed as sequential numbers, and consistency with Better Auth matters.
- **Time:** every event timestamp uses `@db.Timestamptz(3)`; date-only fields use `@db.Date`. Do not leave Prisma `DateTime` as the default `timestamp(3)` without timezone. Apply this to Better Auth tables too if the CLI-generated schema omits it.
- **Text:** prefer `text` + `CHECK` over `VarChar(n)`. Review title uses `text` with a ≤120 check; username 3–30; notes ≤2000; review body 20–5000; bio ≤500.
- **JSON:** `AdminAuditLog.metadata` uses `Json @db.JsonB`, not raw `json`.
- **FK indexes:** PostgreSQL does **not** auto-index foreign keys. Add explicit indexes on `Session.userId`, `Account.userId`, `LibraryEntry.userId`, `LibraryEntry.gameId`, `Review.userId`, `Review.gameId`, and `AdminAuditLog.adminId`.
- **Nullable unique:** `Game.rawgId Int? @unique` intentionally allows multiple NULLs for manually created games.
- **Case-insensitive identity:** normalize email and username to lowercase before persistence. If Better Auth does not enforce case-insensitive uniqueness, add a functional unique index on `LOWER(email)` in a migration.
- **Search:** `contains` + `mode: "insensitive"` is sufficient at 500 rows. Add a `pg_trgm` GIN index when the catalog grows into tens of thousands.
- **Sorting:** `rawg_rating` uses `Game.rawgRating`; the UI must label it "RAWG rating". Community rating is a separate aggregate and is not the catalog sort key in the MVP.

### 4.3 Migrations

```powershell
npx prisma migrate dev --name init
npx prisma migrate dev --name add_check_constraints
```

- Never use `prisma db push` on a shared or production database.
- Production: `npx prisma migrate deploy` from CI or an operator shell.
- Never run migrations automatically during `next build`.
- Test migrations run once before the Vitest integration suite.

### 4.4 Check constraints

Add via a manual migration:

```sql
ALTER TABLE "LibraryEntry"
  ADD CONSTRAINT "library_rating_range"
  CHECK ("rating" IS NULL OR "rating" BETWEEN 1 AND 10);

ALTER TABLE "LibraryEntry"
  ADD CONSTRAINT "library_hours_non_negative"
  CHECK ("hoursPlayed" IS NULL OR "hoursPlayed" >= 0);

ALTER TABLE "User"
  ADD CONSTRAINT "username_length"
  CHECK (char_length("username") BETWEEN 3 AND 30);

ALTER TABLE "User"
  ADD CONSTRAINT "bio_length"
  CHECK ("bio" IS NULL OR char_length("bio") <= 500);

ALTER TABLE "Review"
  ADD CONSTRAINT "review_title_length"
  CHECK ("title" IS NULL OR char_length("title") <= 120);

ALTER TABLE "Review"
  ADD CONSTRAINT "review_body_length"
  CHECK (char_length("body") BETWEEN 20 AND 5000);

ALTER TABLE "LibraryEntry"
  ADD CONSTRAINT "notes_length"
  CHECK ("notes" IS NULL OR char_length("notes") <= 2000);
```

`Review.title` is `text`, not `VarChar(120)`. Zod validates first; the database is the last line of defense.

### 4.5 Query rules

- Use explicit `select` for public queries.
- Paginate: 24 games, 10 reviews, 20–25 admin rows.
- Avoid N+1: use `include`/`select` intentionally.
- Public game queries filter `isHidden: false`.
- Public review queries filter `isHidden: false`, except the author's own view.
- Never select `notes` outside the owner's library.
- Never select `email`, `role`, `banned`, `banReason`, or `banExpires` for public profiles.
- Use transactions for multi-row mutations (audit + mutation, ban + session revoke, last-admin check + role change).

### 4.6 Serialization

Prisma `Decimal` and `Date` are not plain JSON. Convert at the service/action boundary:

```ts
function toPlainLibraryEntry(entry: LibraryEntryWithGame) {
  return {
    id: entry.id,
    status: entry.status,
    rating: entry.rating,
    hoursPlayed: entry.hoursPlayed ? Number(entry.hoursPlayed) : null,
    isFavorite: entry.isFavorite,
    startedAt: entry.startedAt?.toISOString() ?? null,
    finishedAt: entry.finishedAt?.toISOString() ?? null,
    game: {
      id: entry.game.id,
      slug: entry.game.slug,
      name: entry.game.name,
      coverUrl: entry.game.coverUrl,
    },
  };
}
```

---

## 5. Authentication

### 5.1 Provider model

Better Auth handles:

- Email/password credentials.
- Google OAuth.
- Database sessions.
- The admin plugin (roles, ban fields, session revocation).
- Rate limiting and trusted origins.

The app does **not** implement custom password hashing, OAuth token exchange, or session signing.

### 5.2 Better Auth server configuration

```ts
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { admin } from "better-auth/plugins";
import { prisma } from "@/lib/db";
import { env, googleEnabled } from "@/lib/env";

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
  },
  socialProviders: googleEnabled
    ? {
        google: {
          clientId: env.GOOGLE_CLIENT_ID!,
          clientSecret: env.GOOGLE_CLIENT_SECRET!,
        },
      }
    : {},
  account: {
    accountLinking: {
      // Safer default: email/password accounts are not verified in the MVP.
      enabled: false,
    },
  },
  user: {
    additionalFields: {
      username: {
        type: "string",
        required: false,
        input: true,
      },
      bio: {
        type: "string",
        required: false,
        input: true,
      },
    },
  },
  plugins: [admin()],
  trustedOrigins: [
    env.BETTER_AUTH_URL,
    "http://localhost:3000",
  ],
  rateLimit: {
    enabled: true,
  },
});
```

> Better Auth 1.7 API details (hook signatures, plugin options, rate-limit storage) must be verified against the installed documentation. This is the intended configuration, not a substitute for the official reference.

### 5.3 Auth route handler

```ts
import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

export const { GET, POST } = toNextJsHandler(auth);
```

Path: `app/api/auth/[...all]/route.ts`.

### 5.4 Auth client

```ts
import { createAuthClient } from "better-auth/react";
import {
  adminClient,
  inferAdditionalFields,
} from "better-auth/client/plugins";
import type { auth } from "@/lib/auth";

export const authClient = createAuthClient({
  plugins: [
    inferAdditionalFields<typeof auth>(),
    adminClient(),
  ],
});
```

Google button:

```ts
await authClient.signIn.social({
  provider: "google",
  callbackURL: "/library",
});
```

- Validate `callbackURL` and `next`: only same-origin relative paths starting with `/`; reject `//` and absolute URLs.
- Handle `{ error }` and thrown errors; show a safe message.

### 5.5 Google Cloud setup

1. Open <https://console.cloud.google.com> and create/select a project.
2. Configure the OAuth consent screen:
   - User type: External.
   - App name, support email, developer email.
   - Scopes: `openid`, `email`, `profile`. No sensitive scopes.
   - While in Testing, add test users.
3. Create credentials → OAuth client ID → Web application.
4. Authorized JavaScript origins:
   - `http://localhost:3000`
   - `https://<production-domain>`
5. Authorized redirect URIs (exact match):
   - `http://localhost:3000/api/auth/callback/google`
   - `https://<production-domain>/api/auth/callback/google`
6. Copy the client ID and secret into `.env`:
   ```dotenv
   GOOGLE_CLIENT_ID="..."
   GOOGLE_CLIENT_SECRET="..."
   ```
7. Restart the dev server.
8. Publish the consent screen when ready for public users. Basic scopes usually do not require sensitive-scope verification, but confirm Google's current policy.

Common failures:

| Symptom | Cause |
|---|---|
| `redirect_uri_mismatch` | URI not exactly listed, or wrong `BETTER_AUTH_URL` |
| `invalid_client` | Wrong client ID/secret |
| `access_denied` | User cancelled or is not a test user in Testing mode |
| Login succeeds but no user | Callback/database error; check server logs |
| Works locally, fails in production | Missing production redirect URI or env vars |

### 5.6 OAuth user provisioning

Google does not provide a username. The MVP provisions one automatically.

**Flow:**

1. Better Auth receives the verified Google profile (`email`, `name`, `image`, `emailVerified`).
2. A Better Auth `databaseHooks.user.create.before` hook checks for a username.
3. If missing, generate a slug from the Google name or email local-part, ensure uniqueness, and append a short numeric suffix if needed.
4. Create the user with `role = "user"`, `emailVerified = true`, and the Google image (if allowed).
5. Create a session and redirect to `callbackURL`.

Sketch:

```ts
databaseHooks: {
  user: {
    create: {
      before: async (user) => {
        if (user.username) return { data: user };

        const base = slugifyUsername(
          user.name || user.email.split("@")[0],
        );
        const username = await generateUniqueUsername(base);

        return { data: { ...user, username } };
      },
    },
  },
},
```

Rules:

- Username: 3–30 chars, lowercase letters/numbers/underscore, unique.
- Never use the email local-part verbatim if it contains invalid characters; slugify first.
- If generation fails, the sign-in fails safely; log the cause.
- The user can change the username in Settings (FR-AUTH-05).
- `image` from Google is allowed only from the allowlisted host (`lh3.googleusercontent.com`); otherwise fall back to initials.

### 5.7 Account linking policy

**MVP: automatic linking is disabled.**

Why:

- Email/password accounts are not email-verified in the MVP.
- Auto-linking a Google identity to an unverified local account enables account-takeover and account-squatting scenarios.

Behavior when a Google email matches an existing email/password account:

- Better Auth returns an account-not-linked/email-exists error.
- The app shows: "We couldn't complete Google sign-in. If you already have an account, sign in with your password."
- The error is logged with a correlation ID; no email is exposed in the message.

Future safe path:

1. Add email verification for email/password accounts.
2. Enable `accountLinking.enabled` with `trustedProviders: ["google"]` only for verified emails.
3. Add a manual "Connect Google" action in Settings using Better Auth's link flow.

Manual linking is **out of scope** for this MVP.

### 5.8 Sessions

- Database-backed sessions; the cookie contains an opaque token.
- Cookie: httpOnly, Secure in production, SameSite=Lax.
- Session expiry and update age configured in Better Auth.
- Logout deletes the session.
- Ban deletes/revokes the user's sessions.
- Password change may revoke other sessions (decide and document).
- Never expose the session token to client JavaScript.

### 5.9 Banned users

- The admin plugin adds `banned`, `banReason`, and `banExpires`.
- On sign-in, reject banned users with a generic message.
- On ban, revoke all sessions in the same transaction as the ban update.
- `requireUser()` also checks the banned flag; do not rely only on sign-in.

### 5.10 Roles and admin bootstrap

- Roles: `user` (default) and `admin` (Better Auth admin plugin).
- Public registration never accepts a role.
- First admin: `npm run make:admin -- --email=you@example.com`.
- The script creates its own Prisma client (do not import `lib/db.ts`) and sets `role = "admin"`.
- Last-admin protection and self-protection are enforced in the admin user service.

### 5.11 Auth guards

Two variants are needed because pages redirect while Server Actions return results.

```ts
import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { AppError } from "@/lib/errors";

export const getCurrentUser = cache(async () => {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  return session?.user ?? null;
});

// Pages
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user || user.banned) redirect("/login");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "admin") notFound();
  return user;
}

// Server Actions
export async function requireUserForAction() {
  const user = await getCurrentUser();
  if (!user || user.banned) {
    throw new AppError("UNAUTHENTICATED", "Please sign in.");
  }
  return user;
}

export async function requireAdminForAction() {
  const user = await requireUserForAction();
  if (user.role !== "admin") {
    // Generic not-found; do not reveal the admin surface.
    throw new AppError("NOT_FOUND", "Not found.");
  }
  return user;
}
```

If the session user object does not include `banned`/`role` in the installed Better Auth version, fetch those fields from Prisma before deciding. Do not assume.

### 5.12 Rate limits for auth

- Enable Better Auth rate limiting.
- Stricter rules for login, registration, and OAuth initiation.
- In serverless production, in-memory limits are per instance; use Better Auth's shared storage (Redis/Upstash/database) according to the docs.
- Return 429 with a retry hint; do not reveal whether the email exists.

---

## 6. Authorization

### 6.1 Actors

| Actor | Capabilities |
|---|---|
| Guest | Read catalog, game detail, public profiles |
| User | Manage own profile, library, reviews |
| Admin | User capabilities + Admin Core console |
| Banned user | No sign-in; sessions revoked |

### 6.2 Enforcement layers

1. `proxy.ts` — optimistic redirect only. Never the sole check.
2. Page/layout — `requireUser()` / `requireAdmin()`.
3. Server Action — `requireUserForAction()` / `requireAdminForAction()` again.
4. Service — ownership filters, role rules, hidden filters.
5. Database — unique/FK/check constraints.

### 6.3 Ownership patterns

Always scope by the session user:

```ts
const result = await prisma.libraryEntry.updateMany({
  where: {
    id: entryId,
    userId: user.id,
  },
  data,
});

if (result.count === 0) {
  throw new AppError("NOT_FOUND", "Entry not found.");
}
```

```ts
const result = await prisma.review.deleteMany({
  where: {
    id: reviewId,
    userId: user.id,
  },
});

if (result.count === 0) {
  throw new AppError("NOT_FOUND", "Review not found.");
}
```

Never do this:

```ts
// WRONG: client-controlled ownership
await prisma.libraryEntry.update({
  where: { id: input.entryId },
  data: { ...input, userId: input.userId },
});
```

### 6.4 Public data rules

- Public profile: `username`, `name`, `bio`, `image`, `createdAt` only.
- Public library: `status`, `rating`, `hoursPlayed`, `isFavorite`, game summary. Never `notes`.
- Public reviews: body, title, spoiler flag, author display name, rating. Never email/role/ban fields.
- Hidden games/reviews excluded.
- Admin email is visible only in `/admin/users/[id]`, never in public DTOs.

### 6.5 Admin rules

- `/admin/*` calls `requireAdmin()`; non-admins get 404.
- Every admin action calls `requireAdminForAction()`.
- Every admin mutation writes an audit entry.
- Admin cannot see private notes.
- Admin cannot ban/demote themselves.
- Admin cannot ban/demote the last active admin.
- No impersonation.
- Admin pages are `noindex`.

### 6.6 Last-admin protection

Use a transaction and a row lock or serializable isolation. A simple count check is race-prone.

```ts
await prisma.$transaction(
  async (tx) => {
    if (targetUserId === actor.id) {
      throw new AppError("CONFLICT", "You cannot change your own admin access.");
    }

    await tx.$executeRaw`SELECT pg_advisory_xact_lock(424242)`;

    const activeAdmins = await tx.user.count({
      where: { role: "admin", banned: false },
    });

    if (activeAdmins <= 1) {
      throw new AppError("CONFLICT", "Cannot remove the last active admin.");
    }

    await tx.user.update({
      where: { id: targetUserId },
      data: { role: "user" },
    });

    await tx.adminAuditLog.create({ /* ... */ });
  },
  { isolationLevel: "Serializable" },
);
```

The advisory lock key is project-specific; document it and use it consistently for role/ban mutations.

### 6.7 Hidden content

- Hide game: public catalog/detail/profile/review queries exclude it; owners still see their library entry with a "Hidden" badge.
- Hide review: public lists exclude it; the author sees it with a "Hidden by moderator" badge.
- Centralize filters in services (`publicGameWhere`, `publicReviewWhere`) so a forgotten page cannot leak hidden content.
- Admin queries do not apply these filters.

---

## 7. API Keys and External Services

### 7.1 Key map

| Key | Secret? | Where it lives | Who uses it | Exposure risk |
|---|---|---|---|---|
| `DATABASE_URL` | Yes | `.env`, Vercel | Prisma | Full data breach |
| `BETTER_AUTH_SECRET` | Yes | `.env`, Vercel | Better Auth | Session forgery |
| `GOOGLE_CLIENT_ID` | No* | `.env`, Vercel | Better Auth | Low |
| `GOOGLE_CLIENT_SECRET` | Yes | `.env`, Vercel | Better Auth | OAuth impersonation |
| `RAWG_API_KEY` | Yes | `.env`, CLI | Import/admin import | Quota abuse, attribution breach |

### 7.2 RAWG API key

- Used only in `lib/rawg/client.ts` and `scripts/import-rawg.ts`.
- Never sent to the browser. Never returned by a server action. Never included in error messages.
- RAWG uses a query parameter; **redact the key from logs and URLs**.
- Quota: free tier 20,000 requests/month. Bulk import 500 games ≈ 513 requests. Do not call RAWG per page view.
- Error handling:
  - `401/403`: invalid/missing key → `EXTERNAL_SERVICE_ERROR`; admin message: "RAWG credentials are not configured correctly."
  - `404`: game not found → `NOT_FOUND`.
  - `429`: rate limited → read `Retry-After`, back off, retry up to 3 times; then `RATE_LIMITED`.
  - `5xx`/timeout: retry with exponential backoff + jitter; then `EXTERNAL_SERVICE_ERROR`.
- Admin import is rate-limited (e.g., 10 requests/minute per admin).
- CLI import continues on a single-game failure and prints a summary.
- Attribution is mandatory: footer link to RAWG.

### 7.3 Google OAuth credentials

- Client ID is public by nature; client secret is not.
- Never expose the client secret in client components, logs, or errors.
- Redirect URIs must match exactly per environment.
- Use only `openid`, `email`, `profile` scopes.
- Reject Google profiles without a verified email.
- Treat Google as an untrusted input source: validate email, name, and image host.

### 7.4 Environment rules

- No secret may start with `NEXT_PUBLIC_`.
- `.env*` is gitignored; `.env.example` contains placeholders only.
- Logs redact `Authorization`, cookies, `key=`, `client_secret`, and `DATABASE_URL`.
- Do not print `process.env` on startup or in error handlers.
- Vercel: set variables per environment (Production/Preview/Development); redeploy after changes.

---

## 8. Validation and Contracts

### 8.1 Zod at boundaries

Validate:

- Auth forms and profile updates: username 3–30 lowercase; bio ≤500; display name ≤100.
- Library entry input.
- Review input.
- Query params (`q`, `genre`, `platform`, `sort`, `page`).
- Admin import/edit/ban/role/moderation inputs.
- `callbackURL` and `next` redirect targets.

Use `.strict()` where extra fields should be rejected. Normalize strings (trim, lowercase usernames/emails) before validation.

### 8.2 Action result shape

```ts
export type FieldErrors = Record<string, string[]>;

export type ActionResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      error: {
        code: ErrorCode;
        message: string;
        fieldErrors?: FieldErrors;
      };
    };
```

Server Actions return this shape. They do not throw raw errors to the client.

### 8.3 Service contracts

- Services accept `userId`/`actor` explicitly, plus validated input.
- Services return DTOs, never Prisma entities with Decimal/Date.
- Services throw `AppError` for expected failures.
- Services do not read cookies, headers, or redirect.
- Every mutation service accepts only the fields it owns; never spread raw input.

### 8.4 Pagination

- Games: 24/page.
- Reviews: 10/page.
- Admin lists: 20–25/page.
- Return `{ items, page, pageSize, total, totalPages }`.
- Clamp invalid pages to 1; cap `pageSize`.

### 8.5 Server Action inventory

| Action | Auth | Input | Notes |
|---|---|---|---|
| `saveLibraryEntry` | User | gameId, status, rating?, hours?, notes?, favorite?, dates? | Upsert by user+game |
| `deleteLibraryEntry` | User | entryId | Ownership-scoped |
| `toggleFavorite` | User | entryId | Ownership-scoped |
| `createReview` | User | gameId, title?, body, spoilers | Unique per user+game |
| `updateReview` | User | reviewId, title?, body, spoilers | Ownership-scoped |
| `deleteReview` | User | reviewId | Ownership-scoped |
| `updateProfile` | User | name, username, bio | Unique username |
| `changePassword` | User | currentPassword, newPassword | Better Auth |
| `adminImportGame` | Admin | rawgId | Rate-limited; audited |
| `adminUpdateGame` | Admin | gameId, metadata | Audited |
| `adminHideGame` | Admin | gameId, reason | Audited |
| `adminUnhideGame` | Admin | gameId | Audited |
| `adminBanUser` | Admin | userId, reason, duration? | Revokes sessions; audited |
| `adminUnbanUser` | Admin | userId | Audited |
| `adminChangeRole` | Admin | userId, role | Last-admin/self guard; audited |
| `adminHideReview` | Admin | reviewId, reason | Audited |
| `adminUnhideReview` | Admin | reviewId | Audited |
| `adminDeleteReview` | Admin | reviewId | Confirmation; audited |

Auth endpoints are handled by Better Auth and are not listed here.

---

## 9. Error Handling

### 9.1 Taxonomy

```ts
export type ErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "EXTERNAL_SERVICE_ERROR"
  | "INTERNAL_ERROR";
```

| Code | HTTP | User message style |
|---|---|---|
| `VALIDATION_ERROR` | 400 | Field-specific, actionable |
| `UNAUTHENTICATED` | 401 | "Please sign in." |
| `FORBIDDEN` | 403 | "You do not have access." |
| `NOT_FOUND` | 404 | "Not found." (also used to hide admin routes) |
| `CONFLICT` | 409 | "Already exists" / "Cannot remove the last admin" |
| `RATE_LIMITED` | 429 | "Too many attempts. Try again shortly." |
| `EXTERNAL_SERVICE_ERROR` | 502/503 | "A service is temporarily unavailable." |
| `INTERNAL_ERROR` | 500 | Generic + correlation ID |

### 9.2 AppError

```ts
export class AppError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    public readonly options?: {
      fieldErrors?: FieldErrors;
      cause?: unknown;
      expose?: boolean;
      retryAfter?: number;
    },
  ) {
    super(message, { cause: options?.cause });
    this.name = "AppError";
  }
}
```

Rules:

- Expected failures use `AppError`.
- Unexpected failures are caught at the action/route boundary and mapped to `INTERNAL_ERROR`.
- `expose` controls whether the message is safe for the client. Default: `true` only for expected codes.
- Never include stack traces, SQL, tokens, or provider payloads in user messages.

### 9.3 Action boundary

```ts
export async function toActionResult<T>(
  fn: () => Promise<T>,
): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (error) {
    if (error instanceof AppError) {
      return {
        ok: false,
        error: {
          code: error.code,
          message: error.message,
          fieldErrors: error.options?.fieldErrors,
        },
      };
    }

    logError(error);
    return {
      ok: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Something went wrong. Please try again.",
      },
    };
  }
}
```

### 9.4 Prisma mapping

| Prisma code | Meaning | Map to |
|---|---|---|
| `P2002` | Unique constraint | `CONFLICT` |
| `P2025` | Record not found | `NOT_FOUND` |
| `P2003` | Foreign key violation | `VALIDATION_ERROR` / `CONFLICT` |
| `P2034` | Transaction conflict | Retry once, then `CONFLICT` |
| Other | Unexpected | `INTERNAL_ERROR` |

Examples:

```ts
import { Prisma } from "@/generated/prisma/client";

if (error instanceof Prisma.PrismaClientKnownRequestError) {
  if (error.code === "P2002") {
    throw new AppError("CONFLICT", "That value is already in use.");
  }
  if (error.code === "P2025") {
    throw new AppError("NOT_FOUND", "Not found.");
  }
}
```

### 9.5 Better Auth mapping

Better Auth errors may expose codes/messages. Map known cases and keep user messages generic:

| Case | Map to | User message |
|---|---|---|
| Invalid email/password | `UNAUTHENTICATED` | "Invalid email or password." (generic) |
| Duplicate email/username | `CONFLICT` | "That email or username is already in use." |
| Weak password | `VALIDATION_ERROR` | Field error on password |
| Account not linked (Google email exists) | `CONFLICT` | "We couldn't complete Google sign-in. If you already have an account, sign in with your password." |
| Banned user | `FORBIDDEN` | "This account is not available." |
| Rate limited | `RATE_LIMITED` | "Too many attempts. Try again shortly." |
| Unknown provider error | `EXTERNAL_SERVICE_ERROR` | "Google sign-in is temporarily unavailable." |

Do not leak whether an email exists on the login form. The Google linking message is intentionally generic.

### 9.6 OAuth error cases

| Case | Handling |
|---|---|
| User cancels consent (`access_denied`) | Return to login with "Google sign-in was cancelled." |
| State/PKCE mismatch | Reject; log; "Google sign-in could not be completed." |
| Missing/unverified email | Reject; "Google did not provide a verified email." |
| Email already exists | No auto-link; generic linking message |
| Provider outage/timeouts | Retry not automatic in the browser; offer email/password |
| Callback URL mismatch | Configuration error; log; admin fixes Google console |

Never implement a custom OAuth callback; use Better Auth.

### 9.7 RAWG errors

| Case | Handling |
|---|---|
| Key missing/invalid | `EXTERNAL_SERVICE_ERROR`; admin message about configuration |
| 404 | `NOT_FOUND` ("Game not found on RAWG") |
| 429 | Backoff + retry; then `RATE_LIMITED` |
| 5xx/timeout | Retry 3×; then `EXTERNAL_SERVICE_ERROR` |
| Malformed payload | Map/validate; `EXTERNAL_SERVICE_ERROR`; log payload metadata (no key) |
| Single game fails during bulk import | Log and continue; summary at the end |

### 9.8 Logging and correlation

- Structured JSON logs: `level`, `message`, `code`, `action`, `userId`, `requestId`, `durationMs`.
- Never log passwords, session tokens, cookies, API keys, full RAWG URLs, or private notes.
- Use a request/correlation ID (generate one in the action/route if not provided).
- Return the correlation ID only for `INTERNAL_ERROR`; never for auth failures.

### 9.9 User-facing behavior

- Forms: inline field errors from `fieldErrors`.
- Toasts: short success/failure messages.
- Pages: `error.tsx` with retry; `not-found.tsx` with a link home.
- Auth: generic login errors; specific validation errors.
- Admin: destructive actions require confirmation and a reason; failures show a safe message.
- Never show raw Prisma/Better Auth/RAWG errors.

### 9.10 Retry and idempotency

- RAWG: retry only `429`, `5xx`, and timeouts; exponential backoff + jitter; max 3 attempts.
- Import: upsert by `rawgId`; safe to rerun.
- Library: upsert by `userId+gameId`; safe to retry.
- Reviews: unique constraint prevents duplicates; a duplicate create maps to edit guidance.
- OAuth: handled by Better Auth; do not replay callbacks manually.

---

## 10. Security

### 10.1 Authentication

- Email/password and Google only.
- Password minimum 10 chars; Better Auth hashing.
- Database sessions; httpOnly/Secure/SameSite cookies.
- No tokens in `localStorage`.
- Rate-limit login/register/OAuth.
- Banned users rejected; sessions revoked.
- No custom OAuth implementation.

### 10.2 Authorization

- `requireUser`/`requireAdmin` for pages; `requireUserForAction`/`requireAdminForAction` for Server Actions.
- Ownership scope for every user mutation.
- Admin routes 404 for non-admins.
- Last-admin and self-protection.
- Hidden content filters centralized.
- Private notes never queried publicly.
- Admin email visibility only in admin detail.
- Audit every admin mutation.

### 10.3 OAuth-specific security

- Use Better Auth's state + PKCE flow.
- Exact redirect URIs; no wildcards.
- `trustedOrigins` is an allowlist, not `*`.
- Reject unverified Google emails.
- No automatic account linking while email/password accounts are unverified.
- Validate `callbackURL`/`next` against open redirects.
- Do not expose the Google client secret.
- Treat the Google profile as untrusted input; validate/sanitize name and image host.

### 10.4 CSRF and origin

- Server Actions have built-in origin checks; do not disable them.
- Better Auth handles OAuth state and auth endpoint CSRF.
- Do not add permissive CORS headers. The app is same-origin.
- Mutations must not be GET requests.

### 10.5 XSS

- React escapes by default.
- No `dangerouslySetInnerHTML`.
- RAWG descriptions are plain text (`description_raw`), rendered with line breaks.
- CSP is added in Phase 14; start report-only, then enforce.

### 10.6 SQL injection

- Prisma parameterizes queries.
- If `$queryRaw` is necessary, use tagged templates; never concatenate user input.
- Admin search and filters use Prisma, not raw SQL.

### 10.7 SSRF and images

- Image hosts allowlisted in `next.config.ts`:
  - `media.rawg.io`
  - `lh3.googleusercontent.com`
- Admin cover/background edits must use allowlisted HTTPS hosts.
- No user-supplied avatar URLs in the MVP.
- Do not fetch arbitrary URLs server-side.

### 10.8 Open redirects

- `next`, `callbackURL`, and post-login redirects must be relative same-origin paths.
- Reject `//evil.com`, `https://evil.com`, and encoded variants.
- Fallback to `/library` or `/`.

### 10.9 Rate limiting

| Surface | Suggested limit | Storage |
|---|---|---|
| Login/register | Better Auth defaults + stricter rules | Better Auth |
| OAuth initiation | 10/min per IP | Better Auth |
| Admin RAWG search/import | 10/min per admin | App-level / shared store |
| Review create | 5/min per user | App-level / shared store |
| Library updates | 60/min per user | Optional |

- In serverless production, use shared storage for custom limits; in-memory counters are per instance.
- Return 429 with `Retry-After` where possible.

### 10.10 Security headers (Phase 14)

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Strict-Transport-Security` in production
- CSP report-only → enforce
- Admin routes `noindex`

### 10.11 Privacy

- Public DTOs never include email, notes, role, ban fields, or session data.
- Audit metadata: IDs, actions, reasons, diffs; no private notes or full review bodies.
- Analytics: no PII.
- Delete-account flow is not in the MVP; document as a limitation.

### 10.12 Admin security

- Strong password; 2FA is post-MVP.
- Separate `/admin` surface; 404 for non-admins.
- No impersonation.
- Audit log insert-only.
- Destructive actions require confirmation and a reason.
- Admin cannot view private notes.
- Last-admin and self-protection.
- Admin pages excluded from sitemap/robots.

### 10.13 Next.js-specific audit checks

Run these after the scaffold and again before the Backend Gate. They are design checks now; after code exists, use grep/ripgrep and review the hits.

- **`NEXT_PUBLIC_*`:** no secret may use the prefix. `GOOGLE_CLIENT_ID` is the only public-by-nature value, and it is still configured server-side.
- **`next.config.ts` `env`:** values under `env` are inlined into the client bundle even without `NEXT_PUBLIC_`. Never place `DATABASE_URL`, `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_SECRET`, or `RAWG_API_KEY` there.
- **Server Actions:** every file with `"use server"` must call `requireUserForAction()` or `requireAdminForAction()` and validate input with Zod. A page-level check is not enough.
- **Route handlers:** the only handler is `/api/auth/[...all]`, which is Better Auth's public endpoint. Any future `/api/*` route needs its own auth, authorization, validation, and rate limit.
- **`proxy.ts`:** matcher must cover `/library/:path*`, `/settings/:path*`, and `/admin/:path*` (and future `/api/admin/:path*`). It is an optimistic redirect layer, not a security boundary.
- **Dynamic routes:** `[id]`, `[slug]`, and `[username]` params are untrusted. Reads may be public; mutations must scope by the session `userId` or admin role.
- **`dangerouslySetInnerHTML`:** none. RAWG text is plain text.
- **Headers/CSP:** scheduled for Phase 14 (`F-52`). Do not claim they exist before implementation.

Suggested first-pass commands (after code exists):

```powershell
rg -n "NEXT_PUBLIC_" . -g "*.env*" -g "*.ts" -g "*.tsx"
rg -n "env\s*:" next.config.*
rg -l '"use server"'
rg -n "dangerouslySetInnerHTML" . -g "*.tsx" -g "*.jsx"
```

Scanner caveats:

- Stock scanners look for `getServerSession|auth(|getSession|currentUser`; this project uses `requireUserForAction`/`requireAdminForAction`. Treat stock Server Action hits as manual review.
- Stock scanners look for `middleware.ts`; Next.js 16 uses `proxy.ts`. Check the matcher manually.
- `/api/auth/[...all]` is intentionally public. Do not add a session check there; Better Auth validates its own request types.

---

## 11. Audit Logging

### 11.1 Actions

```text
game.import
game.update
game.hide
game.unhide
user.ban
user.unban
user.role_change
review.hide
review.unhide
review.delete
```

### 11.2 Record shape

| Field | Notes |
|---|---|
| `adminId` | Actor; never from client input |
| `action` | Stable constant |
| `targetType` | `game`, `user`, `review` |
| `targetId` | Target ID |
| `metadata` | Reason, before/after diff, RAWG ID; no PII/notes/body |
| `ipAddress` | From trusted headers; optional |
| `userAgent` | Truncate; optional |
| `createdAt` | Server timestamp |

### 11.3 Rules

- Insert-only. No update/delete UI.
- Write in the same transaction as the mutation where possible; if the audit write fails, the mutation fails.
- Log only what is needed to reconstruct the action.
- Do not log secrets or private content.
- `/admin/audit` is paginated, filterable, read-only.
- CLI bulk imports are operator actions without an admin actor; record them in the CLI summary/console log, not `AdminAuditLog`. Admin single-game imports are audited.

---

## 12. Rate Limiting and Abuse Prevention

- Better Auth rate limiting is the first line for auth.
- Custom limits protect expensive/admin operations:
  - RAWG search/import.
  - Review creation.
  - Optionally library writes.
- Use a shared store in production (Redis/Upstash or Better Auth's supported secondary storage).
- Do not rely on client-side throttling.
- Log rate-limit events without PII.
- Return 429 and a retry hint.
- RAWG quota is a shared resource; admin-only import plus limits prevent accidental exhaustion.

---

## 13. Caching and Performance

### 13.1 MVP rules

- `cacheComponents: false`. Do not add `use cache` yet.
- Only **React request memoization** is allowed: `getCurrentUser` and repeated reads inside one request use `cache()`. This is not a persistent cache.
- No `unstable_cache`, no `revalidate` on DB-backed pages, no custom in-memory cache.
- Public pages query Prisma per request. At ~500 games with indexes, this is fast and avoids stale/hidden-content bugs.
- `/library`, `/settings`, `/admin`, and `/api/auth` are private/dynamic. Send `Cache-Control: private, no-store` where headers are configured.
- Static assets and `next/image` outputs are cached by the CDN/framework; that is safe.
- Better Auth cookie caching is off. Role, ban, and session state must be fresh; admin actions re-check the database.
- No per-page RAWG calls. RAWG is used by the CLI and admin import only.

### 13.2 Invalidation map (MVP)

Even without persistent data caching, Server Actions call `revalidatePath()` so the Router Cache and RSC payload do not serve stale UI.

| Mutation | Revalidate |
|---|---|
| Library save/delete/favorite | `/library`, `/games/{slug}`, `/users/{username}` |
| Review create/update/delete | `/games/{slug}`, `/users/{username}` |
| Profile update | `/users/{username}`, `/settings` |
| Admin game import/edit/hide/unhide | `/`, `/games`, `/games/{slug}`, `/admin/games` |
| Admin review hide/unhide/delete | `/games/{gameSlug}`, `/users/{authorUsername}`, `/admin/reviews` |
| Admin user ban/unban/role change | `/users/{username}`, `/admin/users`, `/admin/users/{id}` |

`revalidatePath()` needs the concrete slug/username; fetch the affected row inside the service or return it from the action.

### 13.3 When caching is enabled later

- Prefer `use cache` with `cacheLife()` and `cacheTag()` once Cache Components is enabled. If staying on the legacy model, use `unstable_cache` with tags and verify the current Next.js 16 documentation.
- Cache only public, user-independent data. Keep `my_entry`, session, notes, and admin state outside the cached function.
- Tag conventions:
  - `home`
  - `games:list`
  - `game:{slug}`
  - `user:{username}`
  - `reviews:{gameSlug}`
- Invalidate every affected tag in the same action that mutates data.
- CLI bulk imports cannot call `revalidateTag()` in the Next.js process. Use a short TTL on catalog surfaces or a protected internal revalidation endpoint.
- Add tests for stale hidden games/reviews and for private fields never entering a cached DTO.
- Measure hit rate and Web Vitals before expanding the cache surface.

### 13.4 Performance baseline

- Pagination + indexes + explicit selects.
- `next/image` with allowlisted hosts and responsive sizes.
- Avoid N+1; use `include`/`select` intentionally.
- Use connection pooling in production.
- Future: `pg_trgm` for fuzzy search, read replicas, a queue for bulk jobs.

### 13.5 Never cache

- Session/auth responses.
- `notes`, `email`, role/ban fields, and any user-specific library state.
- Admin pages or admin action results.
- Hidden games/reviews for users who should not see them.
- OAuth callbacks and tokens.

---

## 14. Testing the Backend

### 14.1 Test database

- Use `gamelist_test` via `TEST_DATABASE_URL`.
- Run migrations once before the suite; truncate tables between tests.
- Never point tests at development or production.
- Seed only what the test needs; no reliance on the 500-game import.

### 14.2 Unit tests

- Zod schemas (library, review, admin, redirects, query params).
- RAWG mapper fixtures.
- Stats aggregation helpers.
- Error mapping (`AppError`, Prisma codes, Better Auth codes).

### 14.3 Integration tests

- Auth: register, login, logout, session, banned user.
- Google OAuth: mock the provider callback/profile; assert username generation, verified email requirement, no auto-link, safe error.
- Library: create/update/delete, unique constraint, validation, date rules, IDOR.
- Reviews: CRUD, unique, IDOR, spoiler, hidden visibility.
- Stats/profiles: accuracy, no email/notes, hidden exclusions.
- Admin: non-admin denied, audit per mutation, last-admin/self guards, ban session revocation, hidden filters, email visibility.
- Errors: validation, conflict, not found, rate limit, external failure.

### 14.4 OAuth testing limits

- Do not automate real Google consent in CI.
- Use a mocked provider callback/profile for backend tests.
- Perform a manual smoke test with Google Cloud test users before launch:
  1. New Google user → user created, username generated, session set.
  2. Cancel consent → safe error.
  3. Existing email/password account with same email → safe non-linking message.
  4. Banned Google user → rejected.
- Keep Google test users documented (without secrets).

### 14.5 Commands

```powershell
npm run typecheck
npm run lint
npm run test
npm run build
npm run test:e2e
```

Evidence is required before declaring a task done.

---

## 15. Local Development Runbook

### 15.1 Prerequisites

- Node.js 24, npm 11.
- Docker Desktop.
- Git.
- RAWG API key.
- Google Cloud project + OAuth client (for Google sign-in).

### 15.2 Setup

```powershell
# 1. Install dependencies
npm install

# 2. Configure environment
Copy-Item .env.example .env
# Fill DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL,
# GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, RAWG_API_KEY

# 3. Start PostgreSQL
docker compose up -d

# 4. Migrate and seed
npx prisma migrate dev
npx prisma db seed

# 5. Import games (first time, slow)
npm run import:rawg -- --popular=500

# 6. Create the first admin (after registering)
npm run make:admin -- --email=you@example.com

# 7. Run
npm run dev
```

### 15.3 Google OAuth local checklist

- OAuth client type: Web application.
- Authorized origin: `http://localhost:3000`.
- Redirect URI: `http://localhost:3000/api/auth/callback/google`.
- `BETTER_AUTH_URL="http://localhost:3000"`.
- User added as a test user while the consent screen is in Testing.
- Try incognito to avoid stale sessions.

### 15.4 Troubleshooting

| Symptom | Check |
|---|---|
| Database connection refused | Docker running? Host port 5433 free? (Container uses 5432.) |
| `prisma generate` fails | Prisma 7 config, output path, adapter installed |
| Auth cookie not set | `BETTER_AUTH_URL`, trusted origins, HTTPS/proxy |
| Google redirect mismatch | Exact redirect URI and `BETTER_AUTH_URL` |
| Google login creates no user | Callback error; check server logs and DB |
| Google login says account exists | No auto-link policy; sign in with password |
| RAWG 401 | Key missing/invalid; check `.env` |
| RAWG 429 | Quota/rate limit; wait or reduce requests |
| `server-only` error in tests | Alias `server-only` in `vitest.config.ts` |
| `server-only` error in scripts | Scripts must not import `lib/db.ts`/`lib/env.ts` |

---

## 16. Deployment and Operations

### 16.1 Vercel + Neon

1. Create a Neon database; copy the pooled connection string.
2. Set Vercel env vars:
   - `DATABASE_URL`
   - `BETTER_AUTH_SECRET`
   - `BETTER_AUTH_URL`
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   - `RAWG_API_KEY` (only if admin import runs in production; otherwise omit)
3. Add production Google redirect URI.
4. Run migrations from CI/operator shell:
   ```powershell
   $env:DATABASE_URL="postgresql://..."; npx prisma migrate deploy
   ```
5. Import catalog data from a trusted machine:
   ```powershell
   $env:DATABASE_URL="postgresql://..."; npm run import:rawg -- --popular=500
   ```
6. Build: `prisma generate && next build`.
7. Smoke test: register, email login, Google login, library, review, admin.

### 16.2 Operations

- Backups: managed Postgres point-in-time recovery.
- Migrations: never during build; run explicitly.
- Rotate secrets on a schedule or after exposure.
- Monitor logs for 401/403/429/5xx spikes.
- Audit log retention: keep at least 90 days (adjust as needed).
- Google consent screen: publish before public launch; keep test users for QA.

---

## 17. Backend Task Map

| Area | TODO phase |
|---|---|
| Foundation, env, Prisma | Phase 0 |
| Schema, migrations, constraints | Phase 1 |
| Auth, Google OAuth, admin bootstrap | Phase 2 |
| RAWG import, catalog services | Phase 3 |
| Library services/actions | Phase 4 |
| Review services/actions | Phase 5 |
| Stats and public profiles | Phase 6 |
| Admin Core backend | Phase 7 |
| Backend gate | Phase 8 |

Frontend starts at Phase 9 only after `B-85`.

---

## 18. Open Decisions

1. When to enable email verification (needed for safe automatic Google linking).
2. Whether to add manual "Connect Google" in Settings.
3. Whether to require admin 2FA before a broad launch.
4. Shared rate-limit store (Redis/Upstash vs database).
5. Review hard-delete policy vs hide-only.
6. Audit log retention period.
7. Whether Google profile images are displayed or replaced by initials.
8. Additional OAuth providers (GitHub/Discord) later.

---

## 19. References

- [`docs/PRD.md`](PRD.md)
- [`docs/architecture.md`](architecture.md)
- [`todo.md`](../todo.md)
- [`AGENTS.md`](../AGENTS.md)
- Better Auth: database sessions, Google provider, admin plugin, account linking.
- Prisma 7: config, driver adapters, migrations.
- Next.js 16: App Router, Server Actions, route handlers.
- RAWG API: authentication, rate limits, attribution.
- Google Identity: OAuth 2.0 web server flow, consent screen.
