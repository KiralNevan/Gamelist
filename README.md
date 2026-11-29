# GameList

A "MyAnimeList for games": catalog, personal library, reviews, public profiles, statistics, and a small admin console.

**Status:** Phase 0 complete — foundation. Backend-first build; the UI is intentionally minimal until the Backend Gate passes.

## Stack

- Next.js 16.4.6 (App Router, TypeScript strict)
- React 19.3
- PostgreSQL 17 (Docker locally, Neon/Supabase in production)
- Prisma 7 + `@prisma/adapter-pg`
- Better Auth (email/password + Google OAuth, database sessions)
- Tailwind CSS 4 + shadcn/ui (frontend phase)
- Vitest + React Testing Library, Playwright

## Documents

- [`docs/PRD.md`](docs/PRD.md) — product requirements
- [`docs/architecture.md`](docs/architecture.md) — system architecture and caching strategy
- [`docs/backend.md`](docs/backend.md) — backend contracts, auth, security, error handling
- [`todo.md`](todo.md) — execution order and current focus
- [`AGENTS.md`](AGENTS.md) — rules for AI agents working in this repository

## Prerequisites

- Node.js 24
- npm 11
- Docker Desktop
- Git

## Local setup

```powershell
# 1. Install dependencies
npm install

# 2. Create local environment
Copy-Item .env.example .env
# Fill BETTER_AUTH_SECRET with a random 32+ character value.
# Google and RAWG credentials are optional for now.

# 3. Start PostgreSQL and Adminer
npm run db:up

# 4. Generate Prisma Client
npm run db:generate

# 5. Run migrations (once the schema has models)
npm run db:migrate

# 6. Start the app
npm run dev
```

Open <http://localhost:3000>.

### Local ports

| Service | Host | Container |
|---|---|---|
| Next.js | `3000` | — |
| PostgreSQL | `5433` | `5432` |
| Adminer | `8082` | `8080` |

Host ports `5432` and `8080` are already used by other local projects. Do not stop those containers.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Next.js development server |
| `npm run build` | Production build |
| `npm run start` | Start the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript without emitting |
| `npm run format` | Prettier write |
| `npm run format:check` | Prettier check |
| `npm run test` | Vitest |
| `npm run test:watch` | Vitest watch mode |
| `npm run test:e2e` | Playwright (frontend phase) |
| `npm run db:up` | Start PostgreSQL + Adminer |
| `npm run db:migrate` | `prisma migrate dev` |
| `npm run db:generate` | `prisma generate` |
| `npm run db:studio` | Prisma Studio |
| `npm run import:rawg -- --popular=500` | Import RAWG catalog (Phase 3) |
| `npm run make:admin -- --email=...` | Promote the first admin (Phase 2) |

## Notes

- `.env` is local and must never be committed.
- Do not run `npm audit fix --force`: Prisma 7 pins a vulnerable `effect` version. The project overrides it to a patched release.
- Cache Components is disabled for the MVP. The caching strategy is documented in `docs/architecture.md` §13.
- Image hosts are allowlisted: `media.rawg.io` and `lh3.googleusercontent.com`.
- The backend is built and tested before the frontend; see `todo.md`.
- This project is a learning/portfolio build, not a production service yet.
