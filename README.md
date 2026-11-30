# GameList

GameList is a web app for keeping your gaming journey in one place — the games
you are playing, have completed, put on hold, dropped, or plan to play next.
Browse a catalog, add games to a personal library, rate them from 1–10, log
hours played, write reviews, and share a public profile with your statistics.

Sign in with email/password or Google. An Admin Core console gives a trusted
operator a safe way to manage the catalog, moderate reviews, manage users, and
review an audit trail.

The app is a single Next.js application. Catalog data comes from RAWG and is
stored locally; the app does not call RAWG for normal browsing.

## Status

- Backend: complete and frozen after the Backend Gate (`B-85`).
- Frontend: catalog, library, profiles, auth, settings, and Admin Core are
  implemented.
- Verification: 92 backend tests, typecheck, lint, and production build pass.
- Deployment and real Google OAuth consent are still pending (manual steps).

## Stack

- Next.js 16.4.6 (App Router), React 19.3, TypeScript strict
- PostgreSQL 17 via Docker locally; Neon/Supabase in production
- Prisma 7 + `@prisma/adapter-pg`
- Better Auth 1.7 (email/password + Google OAuth, database sessions)
- Tailwind CSS 4 + shadcn/ui
- Zod validation, Vitest, Playwright, React Testing Library

## Quick start

Prerequisites: Node.js 24, npm 11, Docker Desktop.

```powershell
# 1. Install dependencies
npm install

# 2. Create the local environment
Copy-Item .env.example .env
# Set BETTER_AUTH_SECRET to a random 32+ character value.
# Add Google OAuth and RAWG credentials if you have them.

# 3. Start PostgreSQL and Adminer
npm run db:up

# 4. Apply migrations and generate the client
npx prisma generate
npx prisma migrate dev

# 5. Import 500 popular games from RAWG
npm run import:rawg -- --popular=500

# 6. Seed genres, platforms, demo users, entries, and reviews
npx prisma db seed

# 7. Run the app
npm run dev
```

Local URLs:

- App: `http://localhost:3000`
- PostgreSQL host port: `5433` → container `5432`
- Adminer: `http://localhost:8082`

## Demo accounts

Seeded development data only. Never use these credentials in production.

| Role | Email | Password |
|---|---|---|
| User | `demo@gamelist.test` | `DemoPassword123!` |
| Admin | `admin@gamelist.test` | `AdminPassword123!` |

The seed requires a catalog import before it creates library entries and
reviews. It is idempotent; running it twice does not duplicate demo content.

To create your own first admin instead:

```powershell
npm run make:admin -- --email=you@example.com
```

## Google OAuth

Create a Google Cloud OAuth client with this exact redirect URI for local
development:

```text
http://localhost:3000/api/auth/callback/google
```

Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `BETTER_AUTH_URL` in
`.env`. While the consent screen is in Testing, only added test users can sign
in.

Google account auto-linking is disabled while email/password accounts are
unverified. New Google users receive a generated username that can be changed
in Settings. The full consent smoke test is manual; see `F-53A` in `todo.md`.

## Commands

```powershell
npm run dev              # development server
npm run build            # production build
npm run start            # production server
npm run typecheck        # TypeScript
npm run lint             # ESLint
npm run format           # Prettier
npm run test             # Vitest (test database)
npm run test:watch       # Vitest watch mode
npm run test:e2e         # Playwright (requires seeded local data + demo accounts)
npm run db:up            # Docker Postgres + Adminer
npm run db:migrate       # prisma migrate dev
npm run db:studio        # Prisma Studio
npm run import:rawg      # RAWG import CLI
npm run make:admin       # first-admin bootstrap
```

Tests run against `TEST_DATABASE_URL` (`gamelist_test`), never the development
database. The Vitest global setup applies migrations automatically.

## Features

- Public catalog with search, genre/platform filters, sorting, and pagination.
- Game detail with RAWG and community ratings, descriptions, screenshots, and
  a library panel.
- Personal library with statuses, 1–10 ratings, hours, favorites, private
  notes, sorting, filters, and safe delete confirmation.
- Reviews with spoiler warnings, owner edit/delete, moderator hiding, and
  author-visible “Hidden by moderator” badges.
- Public profiles with stats, rating distribution, top genres, public library,
  and reviews. Email and private notes are never exposed.
- Settings with profile editing, username changes, password change, read-only
  email, and logout.
- Admin Core: dashboard, single-game RAWG import, game edit/refresh/hide,
  user ban/role management, review hide/delete, and an insert-only audit log.
- Security: action-level authorization, IDOR protection, last-admin guards,
  hidden-content filtering, security headers, and a production CSP.

## Project structure

```text
app/
  (auth)/login|register
  (main)/games|library|users|settings
  admin/...
  api/auth/[...all]/route.ts
components/
  admin/ auth/ brand/ games/ layout/ library/ profile/ reviews/ settings/ ui/
lib/
  actions/ services/ validations/ rawg/
  auth.ts auth-guard.ts auth-client.ts db.ts env.ts errors.ts
prisma/
  schema.prisma migrations/ seed.ts
scripts/
  import-rawg.ts make-admin.ts
tests/
  unit/ integration/ mocks/
```

## Security notes

- All Server Actions re-check authentication and authorization.
- Public queries use explicit selects; private notes and email are excluded.
- Hidden games and reviews are filtered centrally in services.
- Admin mutations write an audit entry; the log has no update/delete UI.
- Banned users have their sessions revoked; last-admin and self-ban guards are
  enforced.
- Production responses set `X-Content-Type-Options`, `X-Frame-Options`,
  `Referrer-Policy`, `Permissions-Policy`, HSTS, and CSP. Development skips the
  CSP so Turbopack HMR can run.
- `.env*` files are gitignored. Never prefix secrets with `NEXT_PUBLIC_`.

## Known limitations

- No email verification, password reset, avatar upload, admin 2FA, report
  queue, bulk import UI, impersonation, permanent user deletion, or social
  features.
- Admin rate limiting is in-memory; serverless production should use a shared
  store.
- Google consent is a manual test; CI cannot automate real Google login.
- Deployment (Vercel + Neon) is not configured in this repository yet.
- Playwright E2E tests require a seeded local database and the demo accounts.
  CI currently runs unit/integration tests and the build; E2E in CI is not
  wired up yet.

## Documentation

- [`docs/PRD.md`](docs/PRD.md) — product requirements
- [`docs/architecture.md`](docs/architecture.md) — architecture and caching
- [`docs/backend.md`](docs/backend.md) — backend contracts and security
- [`docs/backend-contracts.md`](docs/backend-contracts.md) — frontend contract notes
- [`docs/security-review.md`](docs/security-review.md) — Backend Gate security review
- [`todo.md`](todo.md) — execution plan and current focus
- [`AGENTS.md`](AGENTS.md) — repository working rules
- [`docs/wireframes/`](docs/wireframes/) — low-fidelity screen set
