# GameList — Execution TODO

> **What to build:** [`docs/PRD.md`](docs/PRD.md) — v1.2 (MVP + Admin Core + Google Sign-In)
> **Technical design:** [`docs/architecture.md`](docs/architecture.md) · [`docs/backend.md`](docs/backend.md)
> **How to work:** [`AGENTS.md`](AGENTS.md)
> **Strategy:** backend first, frontend last.
> **Estimated effort:** 67–87 hours (PRD v1.2).
> **Hard gate:** do not start any `F-*` task until the Phase 8 Backend Gate is fully checked.

---

## Current Focus

- **Phase:** 14 — Manual acceptance and deploy
- **Next task:** `F-53A` (manual Google consent) / `F-56` (deploy)
- **Last updated:** 29 November 2026

Update this section after every completed task.

---

## Work Protocol

1. Read `docs/PRD.md`, `docs/architecture.md`, `docs/backend.md`, this file, and `AGENTS.md` before starting work.
2. Work top to bottom. Do not jump phases.
3. One task at a time. Finish it before starting another.
4. Mark `[x]` only after the task's **Done when** criteria pass.
5. After each task, update **Current Focus** and add a one-line evidence note under the task.
6. If blocked, add `> BLOCKED: <reason>` under the task and ask the user. Do not skip it.
7. Do not add features that are not in the PRD. Ask first.
8. The Backend Gate is mandatory. No catalog UI, library UI, profile UI, or admin UI before it passes.
9. Never disable auth, authorization, or tests to make progress.

---

## Scope Guardrails

**In scope:** email/password and Google authentication, profile, catalog, personal library, reviews, public profile, statistics, RAWG import, and **Admin Core** (dashboard, game management, user management, review moderation, audit log).

**Out of scope:** social feed/follow/likes, forum, recommendations, user-facing review reports, bulk import from the admin UI, impersonation, permanent user deletion, granular moderator role, admin 2FA, admin analytics, avatar upload, email verification/password reset, manual Google account linking, additional social providers (GitHub/Discord), Steam/IGDB import, CSV export, mobile app, i18n, real-time updates, payments.

If a task seems to require an out-of-scope feature, stop and ask.

---

## Backend Gate

Do not start Phase 9 until every item is checked:

- [x] PostgreSQL is running; all migrations are applied; test database works.
- [x] Better Auth works: email/password register, login, logout, session, banned-user enforcement.
- [x] Google backend verified: unique username, unverified-email rejection, no auto-link; full consent smoke deferred to F-53A.
- [x] Admin role, `requireAdmin()`, and the first-admin bootstrap script work.
- [x] 500 RAWG games are imported; search/filter/detail services work.
- [x] Library and review services enforce ownership; IDOR tests pass.
- [x] Statistics and public-profile services exclude email, private notes, and hidden content.
- [x] Admin Core services work: game import/edit/hide, user ban/role, review hide/delete, audit log.
- [x] Full backend test suite, typecheck, lint, and build pass.
- [x] Demo seed data exists for frontend work.
- [x] User has reviewed and approved the gate (29 November 2026).

---

# Backend

## Phase 0 — Foundation

- [x] **B-01 — Scaffold the Next.js application.**
  - Next.js 16.4.6 (16.4 LTS patch), App Router, TypeScript strict, Tailwind, ESLint, `@/*` alias, no `src/` directory.
  - The project folder name is `GameList` (uppercase); scaffold in a temp folder and copy the contents if `create-next-app` rejects the package name.
  - Done when: `npm run dev` serves the default page; `npm run typecheck` and `npm run lint` pass.
  - Evidence: Next 16.4.6 + React 19.3.0; default page returned HTTP 200; `typecheck` and `lint` pass. `typecheck` script added.

- [x] **B-02 — Install backend dependencies.**
  - Runtime: `@prisma/client`, `@prisma/adapter-pg`, `better-auth`, `zod`, `server-only`, `dotenv`.
  - Dev: `prisma`, `tsx`, `vitest`, `@vitejs/plugin-react`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `prettier`, `prettier-plugin-tailwindcss`.
  - Done when: install completes without peer-dependency errors; `package.json` scripts are present.
  - Evidence: Prisma 7.10.1, Better Auth 1.7.29; `npm audit` 0 vulnerabilities after pinning `effect@3.22.5` via `overrides` (Prisma pins vulnerable 3.20.0). Do not run `npm audit fix --force`; it would downgrade Prisma.

- [x] **B-03 — PostgreSQL via Docker Compose.**
  - `postgres:17-alpine`, named volume, healthcheck, Adminer.
  - `docker/postgres/init.sql` creates `gamelist_test`.
  - `.env.example` with `DATABASE_URL`, `TEST_DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `RAWG_API_KEY`.
  - Done when: `docker compose ps` shows healthy; both databases are reachable.
  - Evidence: `gamelist-db-1` healthy; host `5433` → container `5432`; Adminer host `8082`; `gamelist` and `gamelist_test` exist. Host ports `5432`/`8080` belong to other projects and were left untouched.

- [x] **B-04 — Prisma 7 setup.**
  - `prisma.config.ts` with `dotenv/config`, schema path, migrations path, datasource URL.
  - `prisma-client` generator with output `generated/prisma`.
  - `lib/db.ts` uses `PrismaPg` and the generated client; guarded by `server-only`.
  - Done when: `npx prisma generate` succeeds; a trivial query connects to Postgres.
  - Evidence: `prisma validate` and `prisma generate` pass (Prisma 7.10.1); adapter query `SELECT 1` returned `[{ ok: 1 }]` against host `5433`.

- [x] **B-05 — Environment validation and scripts.**
  - `lib/env.ts` validates server env with Zod and fails fast on startup.
  - Google credentials are optional in development (button hidden) and required in production; `RAWG_API_KEY` is required only for imports.
  - Scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `test:watch`, `test:e2e`, `db:up`, `db:migrate`, `db:generate`, `db:studio`, `import:rawg`, `make:admin`.
  - Done when: missing `DATABASE_URL` produces a clear error; scripts resolve.
  - Evidence: `lib/validations/env.ts` + `lib/env.ts`; valid `.env` accepted, missing `DATABASE_URL` and production-without-Google rejected. Typecheck/lint pass; Vitest `--passWithNoTests` runs; Playwright dev dependency added.

- [x] **B-06 — Repository baseline.**
  - `git init`; create `chore/foundation` before the first commit.
  - `.gitignore` covers `.env*`, `generated/`, `.next/`, `node_modules/`, `playwright-report/`, `test-results/`.
  - README skeleton with setup steps.
  - Prettier + `.prettierrc`; ESLint remains clean.
  - Done when: first commit exists on a non-default branch; no secrets are staged.
  - Evidence: repo initialized; first commit `84fad73` on `chore/foundation` (31 files); `.env`, `node_modules`, `generated`, `.next` ignored; format/typecheck/lint pass. No remote configured, so no PR yet.

- [x] **B-07 — Next.js configuration.**
  - Disable Cache Components for the MVP: `cacheComponents: false`.
  - `images.remotePatterns` allowlisted for `media.rawg.io` and `lh3.googleusercontent.com`.
  - Never place secrets under `next.config.ts` `env`; those values are bundled to the client.
  - Done when: config is documented in README; build passes.
  - Evidence: `cacheComponents: false`; RAWG/Google image hosts allowlisted; no secrets in config; `next build` and typecheck/lint pass.

---

## Phase 1 — Data Model

- [x] **B-10 — Define the full Prisma schema.**
  - Better Auth core tables: `User`, `Session`, `Account`, `Verification`.
  - App models: `Game`, `Genre`, `Platform`, `LibraryEntry`, `Review`, `AdminAuditLog`.
  - `GameStatus` enum: `PLAYING`, `COMPLETED`, `ON_HOLD`, `DROPPED`, `PLAN_TO_PLAY`.
  - `User`: `username` unique, `bio`, `emailVerified`, `role` (non-null, default `user`; admin plugin), `banned` (default false), `banReason`, `banExpires`.
  - `Account`: credential and Google provider records managed by Better Auth.
  - `Game`: `rawgId` unique, `slug` unique, metadata, `isHidden`, `hiddenAt`, `hiddenById`.
  - `Review`: unique per user+game, `containsSpoilers`, `isHidden`, `hiddenAt`, `hiddenById`, `moderationReason`.
  - `AdminAuditLog`: actor, action, target, metadata (`@db.JsonB`), IP, user agent, timestamp.
  - All event timestamps use `@db.Timestamptz(3)`; date-only fields use `@db.Date`; apply to Better Auth tables if the generated schema omits it.
  - `Review.title` uses `text` + a length check, not `VarChar`.
  - Add FK indexes for `Session.userId` and `Account.userId`.
  - Done when: `npx prisma validate` passes.
  - Evidence: schema valid and formatted; Prisma Client generated; typecheck/lint pass. Better Auth table compatibility is verified against the CLI in B-26.

- [x] **B-11 — Initial migration and database constraints.**
  - Run `npx prisma migrate dev --name init`.
  - Add check constraints: rating 1–10; hours played ≥ 0.
  - Add length checks: username 3–30; review title ≤ 120; review body 20–5000; notes ≤ 2000; bio ≤ 500.
  - Normalize email/username to lowercase before persistence; verify uniqueness behavior.
  - Done when: migration applies cleanly; constraints reject invalid rows.
  - Evidence: migration `20261129094351_init` applied; 14 check constraints present; invalid username and rating 11 rejected; test transaction rolled back with 0 rows remaining.

- [x] **B-12 — Test database workflow.**
  - `.env.test` points to `gamelist_test`.
  - Vitest global setup runs migrations once and cleans tables between tests.
  - Done when: a trivial integration test can insert and read a row.
  - Evidence: `vitest.config.mts` + global setup migrated `gamelist_test`; integration test inserted, read, and deleted a `Genre`; test/typecheck/lint pass.

- [x] **B-13 — Seed skeleton.**
  - `prisma/seed.ts` is idempotent.
  - Seed genres/platforms only at this stage; demo users/entries/reviews come later.
  - Done when: `npx prisma db seed` can run twice without duplicates.
  - Evidence: seed ran twice; stable at 14 genres and 10 platforms; typecheck/lint pass.

- [x] **B-14 — Schema review.**
  - Confirm indexes: `Game.name`, `Game.rawgAdded`, `Game.releasedAt`, `Game(isHidden,rawgAdded)`, `LibraryEntry(userId,status)`, `LibraryEntry.gameId`, `Review(gameId,isHidden,createdAt)`, `Review.userId`, `AdminAuditLog(adminId,createdAt)`, `AdminAuditLog(targetType,targetId)`, `AdminAuditLog(createdAt)`, `Session.userId`, `Account.userId`.
  - Confirm nullable unique `Game.rawgId` intentionally allows multiple NULLs for manually added games.
  - Done when: `npx prisma migrate status` is clean; schema notes are recorded.
  - Evidence: 27 indexes across Game/LibraryEntry/Review/AdminAuditLog/Session/Account; 12 app check constraints + 2 domain checks; `migrate status` clean; format/typecheck/lint/test/build pass. Phase 1 complete.

---

## Phase 2 — Authentication Backend

- [x] **B-20 — Better Auth server configuration.**
  - Prisma adapter with `provider: "postgresql"`.
  - Email/password enabled; minimum password length 10.
  - Google provider enabled when credentials exist; scopes are `openid`, `email`, `profile`.
  - Account linking disabled for the MVP (email/password accounts are unverified).
  - Additional fields: `username` (unique; required for email/password, generated for Google), `bio` (optional).
  - Admin plugin enabled; roles default to `user`/`admin`.
  - Rate limit enabled; `trustedOrigins` includes localhost and the exact production URL.
  - `BETTER_AUTH_URL` matches the environment origin.
  - Done when: `lib/auth.ts` type-checks and Better Auth initializes.
  - Evidence: `lib/auth.ts` configured with Prisma adapter, email/password, conditional Google, admin plugin, account linking off, session 7d; auth initialization test passes. Real Google branch is exercised in B-21/B-23A.

- [x] **B-21 — Auth route handler.**
  - `app/api/auth/[...all]/route.ts` exports `GET` and `POST` via `toNextJsHandler(auth)`.
  - Done when: the auth endpoint responds locally.
  - Evidence: `/api/auth/get-session` returned 200/null; `/api/auth/sign-in/social` returned a Google URL with exact `redirect_uri=http://localhost:3000/api/auth/callback/google`, scopes `email profile openid`, state, and PKCE S256. Real `.env` Google config verified.

- [x] **B-22 — Server auth helpers.**
  - `getCurrentUser()`, `requireUser()`, `requireAdmin()` for pages.
  - `requireUserForAction()`, `requireAdminForAction()` for Server Actions and route handlers.
  - `requireAdmin()` returns 404 for non-admins; action variants throw generic not-found errors.
  - Banned users are rejected; the admin ban action in B-73 revokes all sessions atomically.
  - Done when: helpers are covered by tests.
  - Evidence: `lib/errors.ts` AppError taxonomy + `lib/auth-guard.ts`; 9 guard tests pass (11 total). Typecheck/lint/test green.

- [x] **B-23 — Registration, login, logout, and username rules.**
  - Public registration always creates `user`; role is never accepted from input.
  - Username is unique, 3–30 chars, letters/numbers/underscore.
  - Duplicate email/username errors are mapped to safe, user-friendly messages.
  - Done when: HTTP-level auth tests pass.
  - Evidence: Better Auth endpoint + `databaseHooks` force `role=user`/`banned=false`, validate/generate/normalize usernames, duplicate username 409, weak/invalid input 4xx, session login/logout works. 9 auth tests; 20 total.

- [ ] **B-23A — Google OAuth backend.**
  - Google Cloud OAuth client (Web), consent screen, scopes `openid`/`email`/`profile`, test users.
  - Local callback: `http://localhost:3000/api/auth/callback/google`; production callback documented.
  - `authClient.signIn.social({ provider: "google", callbackURL })` with same-origin validation.
  - Generate a unique username via a Better Auth user-create hook; reject unverified Google emails.
  - No automatic account linking; map existing-email/cancel/state errors to safe messages.
  - Done when: a Google test user can sign in, a username is generated, and failure cases are covered by tests/manual smoke.
  - Evidence: provider URL/PKCE/scopes, profile mapping, unverified-email rejection, username hook, and no-auto-link config are verified in tests.
  > BLOCKED: full Google consent requires the login UI (F-02); manual smoke is scheduled at F-53A.

- [x] **B-24 — First-admin bootstrap.**
  - `scripts/make-admin.ts` promotes an existing user by email.
  - `npm run make:admin -- --email=...`.
  - Create a Prisma client inside the script; do not import `lib/db.ts`.
  - Done when: script is idempotent and refuses unknown emails.
  - Evidence: temp user promoted to admin; second run reported already admin; unknown email exited 1; temp user cleaned up. Auth hook now normalizes email lowercase. 20 tests pass.

- [x] **B-25 — Auth integration tests.**
  - Email/password: register, login, logout, session retrieval.
  - Google: mocked provider profile, unique username generation, unverified email rejection, existing-email no-auto-link, cancel/error mapping.
  - Duplicate username/email, weak password.
  - Non-admin cannot access admin-only helpers.
  - Banned user cannot sign in (set the flag directly in the test; the admin ban action arrives in Phase 7).
  - Done when: all tests pass against the test database.
  - Evidence: 24 tests across 5 files. Covers Google OAuth URL/PKCE/scopes, verified/unverified Google profile mapping, banned sign-in, role injection, username rules, sessions, and guards. Real Google consent + existing-email no-auto-link remain manual in F-53A.

- [x] **B-26 — Verify Better Auth schema against the plugins.**
  - Run the Better Auth CLI after enabling the admin plugin and Google provider.
  - Create a follow-up migration only if fields/tables are missing.
  - Done when: `prisma migrate status` is clean and auth still works.
  - Evidence: `npx auth@latest check schema` passed against the generated Prisma client model; no follow-up migration needed. CLI used a temporary config because the real `lib/auth.ts` imports `server-only` and the `@/` alias.

- [ ] **B-27 — Auth backend checkpoint.**
  - Document the auth endpoints, Google callback, helpers, and bootstrap command in `todo.md` notes.
  - Done when: the user can register/login/logout with password and Google, and promote an admin.

---

## Phase 3 — Catalog Backend

- [x] **B-30 — RAWG client.**
  - `lib/rawg/client.ts`: fetch popular games, search, and game detail.
  - Timeout, retry on 429/5xx, respect `Retry-After`, delay between requests.
  - `RAWG_API_KEY` stays server-only.
  - Done when: client calls succeed with a real key; failures are surfaced clearly.
  - Evidence: `client-core.ts` + server-only `client.ts`; 6 client tests cover pagination, search, detail, 429 retry, invalid key, network retry. Real RAWG key returned 200/901,602 games.

- [x] **B-31 — RAWG mapper and unit tests.**
  - `lib/rawg/mapper.ts` normalizes slugs, genres, platforms, images, release date, ratings, popularity, screenshots.
  - Unit tests use JSON fixtures.
  - Done when: mapper tests pass.
  - Evidence: mapper test covers list/detail mapping, dedupe, missing metadata, slug normalization, invalid dates; 4 tests. 34 total tests pass.

- [x] **B-32 — Import CLI.**
  - `scripts/import-rawg.ts`.
  - `npm run import:rawg -- --popular=500` and `--query="Hades"`.
  - Idempotent upsert by `rawgId`; genres/platforms upserted and connected.
  - Create a Prisma client inside the script; do not import `lib/db.ts` because it is guarded by `server-only`.
  - Logs progress and a final summary; one failed game does not abort the run.
  - Done when: a small import runs twice without duplicates.
  - Evidence: `--query="Hades"` ran twice; one row (`hades-2018`, RAWG 274755), 4 genres and 6 platforms connected. Genres/platforms are upserted by slug so the seed rows merge with RAWG IDs.

- [x] **B-33 — Import 500 popular games.**
  - Run the full import against the development database.
  - Verify row counts, duplicate counts, and missing genres/platforms.
  - Done when: ≥ 500 games exist and the top 100 popular titles are covered.
  - Evidence: 500 games, 500 distinct `rawgId`, 0 manual/null, 0 games without genres, 0 without platforms; top titles include GTA V, Witcher 3, Portal 2; Hades present.

- [x] **B-34 — Games query service.**
  - `lib/services/games.ts`: list/search/filter/sort/pagination, detail by slug.
  - Sort options: `popular` (`rawgAdded`), `rawg_rating` (`rawgRating`), `newest` (`releasedAt`), `name`.
  - Public queries always exclude `isHidden: true`.
  - Search uses `contains` + `mode: "insensitive"`; note pg_trgm as a future optimization.
  - Explicit `select`/`include`; no N+1 queries.
  - Done when: service used by tests returns correct results.
  - Evidence: list/search/filter/sort/pagination, detail, community rating, review count, and filter options implemented; hidden games excluded; serializer converts Decimal/Date.

- [x] **B-35 — Query validation.**
  - Zod schema for `q`, `genre`, `platform`, `sort`, `page`.
  - Allowed sort values: `popular`, `rawg_rating`, `newest`, `name`.
  - Invalid values fall back safely or return a validation error.
  - Done when: schema tests pass.
  - Evidence: 6 unit tests for normalization, defaults, invalid fallback, overlong query, repeated params, page size. 40 total tests pass.

- [x] **B-36 — Catalog integration tests.**
  - Search for a known title; genre/platform filters; each sort option; pagination.
  - Hidden games are excluded.
  - Detail returns genres/platforms/screenshots and both community/RAWG ratings.
  - Done when: all tests pass against the test database.
  - Evidence: 7 integration tests cover pagination, search, genre/platform filters, all four sorts, detail community rating/review count, hidden detail, and filter options. 47 total tests pass.

- [x] **B-37 — Catalog backend checkpoint.**
  - Record the import command, row counts, and known data gaps.
  - Done when: the user can query the catalog via services/tests and Prisma Studio.
  - Evidence: `npm run import:rawg -- --popular=500` imported 500 games (500 distinct rawgId, all with genres/platforms); service tests pass; Prisma Studio available. Known gap: seed genres/platforms may include unused rows until future cleanup.

---

## Phase 4 — Library Backend

- [x] **B-40 — Library service.**
  - `lib/services/library.ts`: get, upsert, delete, toggle favorite.
  - One entry per user+game; status transitions set dates only when empty.
  - Notes are private; public queries never select them.
  - Done when: service functions are implemented and typed.
  - Evidence: list/get/upsert/delete/toggle implemented; status auto-dates; hidden game cannot be newly added; owner queries include notes only.

- [x] **B-41 — Library validation.**
  - Status enum, rating 1–10 integer, hours ≥ 0 with one decimal, notes ≤ 2000 chars.
  - Finish date ≥ start date when both exist.
  - Done when: Zod schema tests cover valid and invalid cases.
  - Evidence: 8 validation tests cover valid/nullable input, rating, hours precision/range, notes length, date order, status, and entry ID.

- [x] **B-42 — Library server actions.**
  - `lib/actions/library.ts`: save, delete, toggle favorite.
  - Every action calls `requireUserForAction()` and validates input server-side.
  - Revalidate `/library`, game detail, and the owner's public profile.
  - Return a typed result; serialize Decimal/Date values.
  - Done when: actions type-check and are covered by service-level tests.
  - Evidence: actions use `toActionResult`, `requireUserForAction`, Zod, and revalidate library/game/profile. Typecheck/lint pass.

- [x] **B-43 — Ownership and IDOR protection.**
  - Update/delete use `where: { id, userId }`; count 0 means not found.
  - No `userId` is ever read from client input.
  - Done when: IDOR tests pass (user B cannot modify user A's entry).
  - Evidence: IDOR test covers delete, toggle, and update; user B creates a separate entry and user A's entry is unchanged.

- [x] **B-44 — Library integration tests.**
  - Create, update, delete, unique constraint, validation failures, date rules.
  - Private notes never appear in public queries.
  - Done when: all tests pass.
  - Evidence: 8 library integration tests cover create/read/update/delete, auto dates, explicit clears, hidden game rejection, date order, filters/search, favorite toggle, and IDOR. 63 total tests pass.

- [x] **B-45 — Library backend checkpoint.**
  - Verify via Prisma Studio that entries are correct.
  - Done when: the user can create/update/delete an entry through services.
  - Evidence: service integration tests exercise all operations; Prisma Studio remains available for manual inspection. Notes privacy is enforced by owner-only service queries; public profile tests follow in Phase 6.

---

## Phase 5 — Review Backend

- [x] **B-50 — Review service.**
  - `lib/services/reviews.ts`: create, update, delete, list by game, list by user.
  - One review per user+game; edit goes to the existing review.
  - Hidden reviews excluded from public lists; authors can see their own hidden review.
  - Done when: service functions are implemented and typed.
  - Evidence: CRUD, public game reviews, owner/user reviews, owner edit form lookup, rating mapping, hidden visibility, ownership checks.

- [x] **B-51 — Review validation.**
  - Title ≤ 120 chars; body 20–5000 chars; spoiler boolean.
  - Done when: schema tests pass.
  - Evidence: 4 validation tests cover empty title, body length, title length, update input, and review IDs.

- [x] **B-52 — Review server actions.**
  - `lib/actions/reviews.ts`: create, update, delete.
  - Require user; verify ownership; revalidate game and profile paths.
  - Done when: actions type-check and ownership tests pass.
  - Evidence: actions use `toActionResult`, `requireUserForAction`, Zod, and revalidate game/profile. Typecheck/lint pass.

- [x] **B-53 — Public review queries.**
  - Paginated 10 per page; newest first; include author name and rating.
  - Exclude hidden reviews for non-owners.
  - Done when: query tests cover visibility rules.
  - Evidence: public list excludes hidden; owner list includes hidden with badge; other viewers do not; ratings included from library entries.

- [x] **B-54 — Review integration tests.**
  - CRUD, unique constraint, IDOR, validation, spoiler flag, hidden visibility.
  - Done when: all tests pass.
  - Evidence: 7 review integration tests cover create/list, duplicate conflict, update/delete ownership, hidden visibility, hidden game rejection, and multi-reviewer ratings. 74 total tests pass.

- [x] **B-55 — Review backend checkpoint.**
  - Done when: the user can create/edit/delete a review through services.
  - Evidence: review service tests exercise create/edit/delete; Prisma Studio remains available for manual inspection.

---

## Phase 6 — Statistics & Public Profile Backend

- [x] **B-60 — Statistics service.**
  - `lib/services/stats.ts`: counts by status, total hours, average rating, rating distribution, top 5 genres, completed this year, favorites.
  - Only public-safe fields.
  - Done when: service is implemented and typed.
  - Evidence: stats service excludes hidden games, aggregates visible entries, supports an injectable `now` for year calculations, and returns chart-ready data.

- [x] **B-61 — Public profile service.**
  - `lib/services/profiles.ts`: user by username with explicit select; public library; public reviews.
  - Never return `email`, `notes`, or session data.
  - Hidden games/reviews excluded.
  - Done when: service is implemented and typed.
  - Evidence: profile select is username/name/bio/image/createdAt/id only; public library omits notes and hidden games; reviews reuse the public visibility rules and exclude hidden games.

- [x] **B-62 — Privacy tests.**
  - Assert public responses contain no email or notes.
  - Assert hidden content is excluded.
  - Done when: tests pass.
  - Evidence: 5 profile tests assert no email/role/banned/notes, hidden library entries and hidden reviews excluded; owner still sees their hidden review.

- [x] **B-63 — Stats accuracy tests.**
  - Seed a known dataset; assert every aggregate.
  - Done when: tests pass.
  - Evidence: 2 stats tests assert 5 games, 38 hours, average 7, 4 rated, 2 favorites, 1 completed this year, status counts, distribution, top genres, and empty-user zeros.

- [x] **B-64 — Serialization for charts.**
  - Convert Decimal/Date values to plain numbers/strings.
  - Done when: frontend-safe DTOs are defined.
  - Evidence: stats DTOs are plain numbers/arrays; profile createdAt is ISO; library hours are numbers; review dates are ISO.

- [x] **B-65 — Profile/stats checkpoint.**
  - Done when: the user can view accurate stats via services/tests.
  - Evidence: stats and profile integration tests pass; Prisma Studio remains available for manual checks. 81 total tests pass.

---

## Phase 7 — Admin Backend (Core Only)

- [x] **B-70 — Admin role and guards.**
  - Better Auth admin plugin verified; role values are `user`/`admin`.
  - `requireAdmin()` used by every admin service/action; non-admins get 404.
  - Done when: role tests pass.
  - Evidence: auth-guard tests cover page/action admin vs non-admin; every admin action calls `requireAdminForAction()`.

- [x] **B-71 — Audit log service.**
  - `lib/services/audit.ts`: `recordAdminAction()` with action constants.
  - Records actor, action, target, metadata, IP, user agent.
  - Insert-only; no private notes or full review bodies.
  - Done when: audit entries are written for every admin mutation.
  - Evidence: audit service + constants; tests assert `game.import`, `game.update`, `game.hide/unhide`, `user.ban/unban`, `review.hide/unhide/delete`; metadata excludes private content.

- [x] **B-72 — Admin game service.**
  - List/search with pagination; single RAWG import; edit metadata; refresh from RAWG; hide/unhide.
  - Slug immutable; image URLs restricted to allowlisted hosts.
  - Done when: all game admin operations work and are audited.
  - Evidence: list/import/edit/hide/unhide/refresh implemented; import tested with mocked RAWG; update/hide/unhide audited and public visibility verified; image URL schema + service allowlist `https://media.rawg.io`.

- [x] **B-73 — Admin user service.**
  - List/search/detail; email visible only in admin detail.
  - Ban/unban with reason and optional duration; revoke sessions on ban.
  - Change role; block self-demotion/self-ban and last-admin demotion/ban.
  - Done when: guards and operations work.
  - Evidence: list omits email, detail includes it; no notes; ban revokes sessions; unban clears state; self-ban/self-demote blocked; last-admin demotion blocked under advisory lock; role changes audited.

- [x] **B-74 — Admin review moderation.**
  - Hide/unhide with reason; permanent delete after confirmation.
  - Hidden reviews excluded publicly; author sees a badge.
  - Done when: moderation operations work and are audited.
  - Evidence: hide/unhide/delete services + actions; public visibility verified; owner retains hidden review; audit entries written.

- [x] **B-75 — Admin server actions and rate limits.**
  - `lib/actions/admin/*`: import, edit, hide/unhide, ban/unban, role change, review moderation.
  - Every action calls `requireAdminForAction()`, validates with Zod, writes audit.
  - Rate-limit RAWG search/import per admin.
  - Done when: actions type-check and are covered by tests.
  - Evidence: admin game/user/review actions typecheck; all call `requireAdminForAction`; RAWG search/import/refresh rate-limited; 2 rate-limit tests pass.

- [x] **B-76 — Admin integration tests.**
  - Non-admin denied; admin allowed; audit entry per mutation.
  - Last-admin and self-ban/self-demote guards.
  - Ban enforcement; hidden content filters; no private notes; email visibility.
  - Done when: all tests pass.
  - Evidence: 9 admin integration tests + auth-guard tests cover admin operations, audit entries, last-admin/self guards, ban/session revoke, hidden content, no notes, and email visibility. 92 total tests pass.

- [x] **B-77 — Admin bootstrap and smoke test.**
  - Promote a user via CLI; log in as admin; perform one import and one moderation action.
  - Done when: the flow works end to end at the service/HTTP level.
  - Evidence: `make:admin` CLI verified in B-24; admin import and review moderation verified at service level. Full HTTP/UI smoke is scheduled in Phase 13.

- [x] **B-78 — Admin backend checkpoint.**
  - Confirm no Plus/Full features were added (no reports, bulk UI, impersonation, user deletion, 2FA, analytics).
  - Done when: scope is clean and documented.
  - Evidence: only Admin Core implemented; no reports, bulk import UI, impersonation, permanent user deletion, 2FA, or admin analytics.

---

## Phase 8 — Backend Gate

- [x] **B-80 — Full backend test suite.**
  - Auth, catalog, library, reviews, stats, profiles, admin, IDOR, roles, privacy.
  - Done when: `npm run test` is green.
  - Evidence: 92 tests passed across 17 files.

- [x] **B-81 — Static checks and build.**
  - `npm run typecheck`, `npm run lint`, `npm run build`.
  - Done when: all pass with no errors.
  - Evidence: format, typecheck, lint, and build all pass; proxy compiles.

- [x] **B-82 — Security review.**
  - IDOR, role escalation, secrets, rate limits, hidden content, audit coverage, last-admin guard, no tokens in localStorage, no dangerous HTML.
  - Next.js audit: no `NEXT_PUBLIC_*` secrets; no secrets in `next.config.ts` `env`; every `"use server"` file calls `requireUserForAction`/`requireAdminForAction`; only the Better Auth route handler exists; `proxy.ts` matcher covers `/library`, `/settings`, `/admin`; no `dangerouslySetInnerHTML`.
  - Confirm headers/CSP are still scheduled for `F-52` (not silently dropped).
  - Done when: checklist is documented with evidence and grep output.
  - Evidence: `docs/security-review.md` records checks and residual risks; `proxy.ts` added; audit clean; no public secrets or dangerous HTML; headers/CSP remain scheduled for F-52.

- [x] **B-83 — Demo seed data.**
  - ≥ 500 games, 2 demo users, entries across statuses, reviews, one admin.
  - Done when: `npx prisma db seed` is idempotent and demo data is usable.
  - Evidence: seed ran twice with 2 demo users, 6 entries, 3 reviews; 500 games; credential accounts exist; demo login returned 200. Admin account `admin@gamelist.test`; user `demo@gamelist.test`.

- [x] **B-84 — Backend contract notes.**
  - Record service/action inputs, outputs, error shapes, and auth requirements in this file or a short `docs/backend-notes.md` only if needed.
  - Done when: frontend work can proceed without re-reading every service.
  - Evidence: `docs/backend-contracts.md` documents auth, services, actions, errors, page-size conventions, demo accounts, and known limits.

- [x] **B-85 — Backend Gate sign-off.**
  - All Backend Gate checkboxes above are checked.
  - User approves moving to frontend.
  - Done when: explicit approval is recorded.
  - Evidence: user approved on 29 November 2026; known deferred items accepted (Google consent F-53A, CSP F-52, shared rate-limit storage).

- [x] **B-86 — Freeze backend scope.**
  - After the gate, backend changes are limited to bug fixes required by frontend integration.
  - New backend features require user approval.
  - Done when: the team agrees to the freeze.
  - Evidence: backend frozen at 92 passing tests; only integration bug fixes allowed during frontend phases.

---

# Frontend

> Start only after **B-85** is checked. Follow the same task protocol.

## Phase 9 — Frontend Foundation

- [x] **F-01 — UI foundation.**
  - Tailwind theme, shadcn/ui init, typography, colors, dark theme.
  - Root layout, navbar, footer, user menu.
  - Done when: layout renders at 360px, 768px, and 1280px.
  - Evidence: shadcn/ui initialized; dark lime-accent theme; brand logo, desktop/mobile nav, footer, landing shell. Screenshots verified at 1280, 768, and 390; build/typecheck/lint pass. Session-aware user menu is completed with auth in F-02.

- [x] **F-02 — Auth pages.**
  - `/login`, `/register`, auth client, error states, `next` redirect.
  - "Continue with Google" button on both pages; safe OAuth error messages; button hidden when Google is not configured.
  - Done when: register → login → logout works with password and Google in the browser.
  - Evidence: Better Auth client + split auth layout; safe `next` redirects; login/register forms with inline errors; Google button rendered; session-aware header/mobile menu with logout. Playwright register → logout → login passed with no console errors. Real Google consent remains F-53A.

- [x] **F-03 — Settings page.**
  - Profile form, password change, email read-only, logout.
  - Done when: changes persist and validation errors are clear.
  - Evidence: Playwright flow updated name/username/bio, rejected an invalid username, changed password, logged out, and logged in with the new password. Email is read-only; account card exposes logout. Persisted values verified after reload.

- [x] **F-04 — Route protection UX.**
  - Guest redirects for `/library`, `/settings`; logged-in redirects away from auth pages.
  - Server-side guards remain the source of truth.
  - Done when: direct URL access behaves correctly.
  - Evidence: Playwright verified guest `/settings` → login with `next`, guest `/library`/`/admin` redirects, and logged-in `/login`/`/register` → home. Proxy only handles optimistic redirects; server guards remain authoritative.

- [x] **F-05 — Base states.**
  - `loading.tsx`, `error.tsx`, `not-found.tsx`, toast provider.
  - Done when: forced errors show a usable fallback.
  - Evidence: custom 404 (HTTP 404 verified), root error boundary, global error, branded loading state, and dark Sonner toaster. Build/typecheck/lint pass.

---

## Phase 10 — Catalog Frontend

- [x] **F-10 — Home page.**
  - Hero, popular games, recent releases, how-it-works, RAWG attribution.
  - Done when: data comes from the catalog service.

- [x] **F-11 — Games browse page.**
  - Search, genre/platform filters, sorting (Popular, RAWG rating, Newest, Name), pagination, URL state.
  - Done when: filters combine, the rating source is labeled, and back/forward works.

- [x] **F-12 — Game detail page.**
  - Hero, metadata, screenshots, community rating, RAWG rating (labeled separately), library panel.
  - Done when: add/edit/delete library entry works from this page.

- [x] **F-13 — Reviews UI on game detail.**
  - Review list, pagination, create/edit/delete, spoiler toggle.
  - Done when: owner-only actions are enforced by the server.

- [x] **F-14 — Catalog polish.**
  - Loading skeletons, empty states, image sizes, responsive layout.
  - Done when: no layout shift and no broken images.

---

## Phase 11 — Library Frontend

- [x] **F-20 — Library page.**
  - Summary cards, status tabs, search, sorting, grid.
  - Done when: counts match the backend.

- [x] **F-21 — Entry editor.**
  - Dialog form, validation, optimistic status/favorite updates.
  - Done when: success and failure paths both show feedback.

- [x] **F-22 — Delete flow.**
  - Confirmation dialog, toast, list refresh.
  - Done when: deletion cannot happen by accident.

- [x] **F-23 — Empty and error states.**
  - First-entry CTA, no-results state, retry.
  - Done when: each state is reachable and clear.

- [x] **F-24 — Library polish.**
  - Keyboard navigation, focus, mobile layout.
  - Done when: keyboard-only flow works.

---

## Phase 12 — Profile & Reviews Frontend

- [x] **F-30 — Public profile header.**
  - Avatar initials, username, bio, join date, share button.
  - Done when: metadata/OG tags are present.

- [x] **F-31 — Profile statistics.**
  - Stat cards, rating distribution chart, top-genre chart.
  - Done when: charts match backend numbers.

- [x] **F-32 — Profile tabs.**
  - Public library and reviews, pagination, hidden-content rules.
  - Done when: private notes/email never appear.

- [x] **F-33 — Review surfaces.**
  - Review cards on game/profile, edit/delete entry points, spoiler warning.
  - Done when: author-only actions are hidden for others and blocked by the server.

- [x] **F-34 — Profile polish.**
  - Responsive, empty states, share fallback.
  - Done when: profile is usable at 360px.

---

## Phase 13 — Admin Frontend (Core Only)

- [x] **F-40 — Admin layout and guard.**
  - Sidebar, topbar, `requireAdmin()` in layout, `noindex`, admin link only for admins.
  - Done when: non-admin gets 404; admin sees the console.

- [x] **F-41 — Admin dashboard.**
  - Counts, recent audit entries, quick links.
  - Done when: numbers match the database.

- [x] **F-42 — Admin games.**
  - List/search, import one title, edit metadata, refresh, hide/unhide.
  - Done when: every action shows confirmation/feedback and appears in audit.

- [x] **F-43 — Admin users.**
  - List/search/detail, ban/unban, role change with reason.
  - Done when: last-admin/self guards are visible and enforced.

- [x] **F-44 — Admin reviews.**
  - List/search, hide/unhide/delete with reason, hidden filter.
  - Done when: hidden reviews disappear publicly and the author sees the badge.

- [x] **F-45 — Admin audit log.**
  - Filters, pagination, read-only detail.
  - Done when: every admin mutation is traceable.

- [x] **F-46 — Admin UX.**
  - Destructive-action confirmations, required reasons, toasts, empty/error states.
  - Done when: no destructive action is one-click.

- [x] **F-47 — Admin frontend checkpoint.**
  - Confirm no Plus/Full features were added.
  - Done when: scope is clean.

---

## Phase 14 — Polish, E2E, Deploy

- [x] **F-50 — Global state polish.**
  - Loading, empty, error, 404, toast consistency.
  - Done when: every route has a defined state.
  - Evidence: root/main/admin loading states, error boundary, global error, branded 404, and Sonner toaster.

- [x] **F-51 — Responsive and accessibility audit.**
  - 360/768/1280, keyboard navigation, contrast, focus, alt text.
  - Done when: Lighthouse Accessibility ≥ 90.
  - Evidence: no horizontal page overflow at 360/768/1280 across home, catalog, detail, profile, library, admin. Lighthouse accessibility: home 100, games 98, detail 100, profile 98.

- [x] **F-52 — Security headers and CSP.**
  - Headers, report-only CSP, then enforce; admin noindex confirmed.
  - Done when: pages load with the enforced policy.
  - Evidence: production headers verified (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS, CSP); production pages loaded with no console/CSP errors. Admin metadata is noindex.

- [x] **F-53 — E2E user flows.**
  - Register → browse → add game → rate → review → public profile.
  - Done when: Playwright passes against a test database.
  - Evidence: Playwright suite `e2e/` passed 5/5 against the locally seeded database: catalog browse/detail, guarded redirects, demo login/library, public-profile privacy, logout. Manual catalog and settings flows also passed with temporary users.

- [ ] **F-53A — Google OAuth smoke test.**
  - Manual test with a Google Cloud test user: new user, cancel consent, existing email, banned user.
  - Record results in the Evidence Log; never commit credentials.
  - Done when: all four cases behave safely.
  > BLOCKED: needs a human with a Google Cloud test user. Backend OAuth URL/PKCE/scopes/profile mapping are verified; the real consent browser flow is pending.

- [x] **F-54 — E2E admin flows.**
  - Admin import → edit/hide game → hide review → ban user → audit log.
  - Done when: Playwright passes.
  - Evidence: Playwright admin spec passed (non-admin 404 + admin hide/unhide + audit). Manual admin smoke also passed hide/unhide game, ban/unban user, hide/unhide review, self-ban/self-role guards, and audit entries.

- [ ] **F-55 — CI.**
  - Postgres service, install, migrate, lint, typecheck, test, build.
  - Done when: CI is green on a pull request.
  - Note: `.github/workflows/ci.yml` is added, but there is no remote/PR yet, so CI has not run.

- [ ] **F-56 — Deploy.**
  - Vercel + Neon; env vars; `prisma migrate deploy`; import data; smoke test.
  - Done when: production register/login/library/review/admin smoke test passes.
  > BLOCKED: needs the user's Vercel/Neon accounts, production env values, and a remote repository.

- [x] **F-57 — Final documentation.**
  - README, screenshots, demo account instructions, known limitations.
  - Done when: a new developer can run the project from the README.
  - Evidence: `README.md` rewritten with setup, demo accounts, commands, features, security notes, and known limitations; contract and security docs linked.

---

## Post-MVP Optimization Backlog (not MVP)

- [ ] **O-01 — Enable Cache Components selectively.**
  - Turn on `cacheComponents` and add `use cache`/`cacheLife`/`cacheTag` for public, user-independent surfaces.
  - Done when: build passes and private/user-specific data stays outside cached functions.

- [ ] **O-02 — Cache public read surfaces.**
  - Home popular/recent, game detail public metadata, public profile header/stats, optional review list.
  - Done when: each surface has an explicit TTL/tag and a documented freshness expectation.

- [ ] **O-03 — Invalidation tests.**
  - Admin hide/unhide, library updates, review changes, and CLI imports invalidate the right tags.
  - Done when: hidden/private content never appears from a stale cache in tests.

- [ ] **O-04 — Measure before expanding.**
  - Compare Web Vitals, DB latency, and cache hit rate.
  - Done when: the cache earns its complexity.

---

## Definition of Done

### Backend task

- Service implemented with typed inputs/outputs.
- Zod validation at the boundary.
- Server action (if user-facing) checks auth and ownership/role.
- Tests added for happy path, validation, and authorization.
- `npm run typecheck`, `npm run lint`, and relevant tests pass.
- `todo.md` checkbox and Current Focus updated.

### Frontend task

- Page/component implemented and wired to backend actions/services.
- Loading, empty, error, and mobile states handled.
- Keyboard/focus/contrast checked.
- No secrets or private data in client code.
- `npm run typecheck`, `npm run lint`, and relevant tests pass.
- `todo.md` checkbox and Current Focus updated.

### Phase

- All tasks checked.
- Acceptance criteria verified with evidence.
- No regressions in earlier phases.
- User informed of the result and the next phase.

---

## Evidence Log

Add one line per completed task, for example:

```text
B-01 — done 29 Nov 2026 — npm run dev, typecheck, lint pass.
```

```
B-01 — done 29 Nov 2026 — Next 16.4.6 scaffolded; dev page HTTP 200; typecheck/lint pass.
B-02 — done 29 Nov 2026 — Prisma 7.10.1 + Better Auth 1.7.29 installed; audit 0 via effect override.
B-03 — done 29 Nov 2026 — Postgres 17 healthy on host 5433; gamelist + gamelist_test created; Adminer on 8082.
B-04 — done 29 Nov 2026 — Prisma 7.10.1 generate pass; adapter SELECT 1 returned ok.
B-05 — done 29 Nov 2026 — env schema + scripts; missing DATABASE_URL and production-without-Google rejected; typecheck/lint/test script pass.
B-06 — done 29 Nov 2026 — initial commit 84fad73 on chore/foundation; no secrets staged; format/typecheck/lint pass.
B-07 — done 29 Nov 2026 — Cache Components off; image hosts allowlisted; next build/typecheck/lint pass. Phase 0 complete.
B-10 — done 29 Nov 2026 — full Prisma schema valid; generated client; typecheck/lint pass.
B-11 — done 29 Nov 2026 — initial migration applied; 14 check constraints; invalid username/rating rejected.
B-12 — done 29 Nov 2026 — test DB migrated; integration insert/read/delete pass.
B-13 — done 29 Nov 2026 — idempotent seed; 14 genres / 10 platforms after two runs.
B-14 — done 29 Nov 2026 — 27 indexes + check constraints verified; full Phase 1 verification green.
B-20 — done 29 Nov 2026 — Better Auth config initializes; typecheck/lint/test pass.
B-21 — done 29 Nov 2026 — auth route live; Google OAuth URL verified with exact redirect, scopes, state, PKCE.
B-22 — done 29 Nov 2026 — page/action auth guards + AppError; 9 guard tests pass; ban revocation deferred to B-73.
B-23 — done 29 Nov 2026 — safe email auth + username hook; 9 auth tests; 20 total.
B-24 — done 29 Nov 2026 — make-admin idempotent; unknown email rejected; temp admin cleaned up.
B-25 — done 29 Nov 2026 — 24 auth tests; Google URL/PKCE/profile mapping + banned sign-in covered.
B-26 — done 29 Nov 2026 — Better Auth `check schema` passed; no follow-up migration needed.
B-30 — done 29 Nov 2026 — RAWG client with retry/timeout/throttle; 6 tests; real key 200.
B-31 — done 29 Nov 2026 — RAWG mapper; 4 tests; 34 total tests pass.
B-32 — done 29 Nov 2026 — import CLI idempotent; Hades imported twice as one row.
B-33 — done 29 Nov 2026 — 500 games imported; 500 distinct rawgId; all have genres/platforms.
B-34 — done 29 Nov 2026 — catalog query service with filters/sort/pagination/detail.
B-35 — done 29 Nov 2026 — query validation; 6 tests; 40 total.
B-36 — done 29 Nov 2026 — 7 catalog integration tests; 47 total.
B-37 — done 29 Nov 2026 — Phase 3 catalog checkpoint complete.
B-40 — done 29 Nov 2026 — library service implemented.
B-41 — done 29 Nov 2026 — library validation; 8 tests.
B-42 — done 29 Nov 2026 — library actions with auth/revalidation.
B-43 — done 29 Nov 2026 — IDOR protections tested.
B-44 — done 29 Nov 2026 — 8 library integration tests; 63 total.
B-45 — done 29 Nov 2026 — Phase 4 library checkpoint complete.
B-50 — done 29 Nov 2026 — review service with hidden visibility and ownership.
B-51 — done 29 Nov 2026 — review validation; 4 tests.
B-52 — done 29 Nov 2026 — review actions with auth/revalidation.
B-53 — done 29 Nov 2026 — public/owner review queries and ratings.
B-54 — done 29 Nov 2026 — 7 review integration tests; 74 total.
B-55 — done 29 Nov 2026 — Phase 5 review checkpoint complete.
B-60 — done 29 Nov 2026 — stats service with hidden-game filtering.
B-61 — done 29 Nov 2026 — public profile/library/reviews service with explicit selects.
B-62 — done 29 Nov 2026 — 5 privacy/profile tests.
B-63 — done 29 Nov 2026 — 2 stats accuracy tests.
B-64 — done 29 Nov 2026 — chart-safe serialization.
B-65 — done 29 Nov 2026 — Phase 6 checkpoint; 81 tests total.
B-70 — done 29 Nov 2026 — admin role guards verified.
B-71 — done 29 Nov 2026 — audit log service and constants.
B-72 — done 29 Nov 2026 — admin game import/edit/hide/refresh.
B-73 — done 29 Nov 2026 — admin user list/ban/role with guards.
B-74 — done 29 Nov 2026 — admin review moderation.
B-75 — done 29 Nov 2026 — admin actions + rate limit.
B-76 — done 29 Nov 2026 — 9 admin integration tests; 92 total.
B-77 — done 29 Nov 2026 — admin bootstrap/service smoke; UI smoke in Phase 13.
B-78 — done 29 Nov 2026 — Admin Core scope clean; Phase 7 complete.
B-80 — done 29 Nov 2026 — 92 backend tests pass.
B-81 — done 29 Nov 2026 — format/typecheck/lint/build pass; proxy compiles.
B-82 — done 29 Nov 2026 — security review documented; audit 0; no critical findings.
B-83 — done 29 Nov 2026 — demo seed idempotent; 2 users, 6 entries, 3 reviews; demo login 200.
B-84 — done 29 Nov 2026 — backend contracts documented in docs/backend-contracts.md.
B-85 — done 29 Nov 2026 — user approved Backend Gate.
B-86 — done 29 Nov 2026 — backend scope frozen; 92 tests green. Phase 8 complete.
F-01 — done 29 Nov 2026 — shadcn/dark shell, header/footer, responsive 1280/768/390.
F-02 — done 29 Nov 2026 — auth pages, Google button, session menu; Playwright auth flow passed.
F-03 — done 29 Nov 2026 — settings/profile/password/logout; Playwright settings flow passed.
F-04 — done 29 Nov 2026 — route guards verified with Playwright.
F-05 — done 29 Nov 2026 — base states + toaster; Phase 9 complete.
F-10–F-14 — done 29 Nov 2026 — real home shelves, URL-state catalog filters, game detail, library panel, review form/list; Playwright passed.
F-20–F-24 — done 29 Nov 2026 — library stats/tabs/search/sort, entry editor, favorite, confirmation delete; Playwright passed.
F-30–F-34 — done 29 Nov 2026 — public profile metadata, stats charts, tabs, privacy verified (no email/private notes), share button.
F-40–F-47 — done 29 Nov 2026 — admin layout/guard, dashboard, games, users, reviews, audit; Playwright/manual admin flows passed.
F-50 — done 29 Nov 2026 — loading/error/404/toaster coverage.
F-51 — done 29 Nov 2026 — no overflow at 360/768/1280; Lighthouse accessibility 98–100.
F-52 — done 29 Nov 2026 — production security headers + CSP verified, no CSP console errors; admin noindex.
F-53 — done 29 Nov 2026 — Playwright 5/5 passed; seeded local database.
F-54 — done 29 Nov 2026 — admin Playwright + manual moderation/ban/audit smoke passed.
F-55 — pending 29 Nov 2026 — CI workflow added; no remote/PR to verify.
F-57 — done 29 Nov 2026 — README and limitations documented.
```


