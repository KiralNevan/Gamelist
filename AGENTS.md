# AGENTS.md — GameList

Project-specific rules for any AI agent working in this repository.

---

## 1. Precedence

When documents disagree, use this order:

1. **`docs/PRD.md`** — what to build (v1.2, MVP + Admin Core + Google Sign-In).
2. **`todo.md`** — execution order and task scope.
3. **`AGENTS.md`** — how to work.
4. **`docs/architecture.md`** and **`docs/backend.md`** — technical design and backend contracts. If they conflict with the PRD/TODO on scope, the PRD/TODO win; if they conflict with AGENTS on security, AGENTS wins.
5. The external implementation plan (`C:\Users\Kiral\.opencode\plan\gamelist-nextjs-plan.md`) is a technical reference only. If it conflicts with the PRD or TODO, the PRD/TODO win. It predates Admin Core and Google Sign-In; do not treat it as the execution order.

Do not silently resolve a conflict. State it and ask.

---

## 2. Project Context

**GameList** is a "MyAnimeList for games": catalog, personal library, reviews, public profiles, statistics, a small admin console, and sign-in via email/password or Google.

**Stack:**

- Next.js 16.4.5 (Active LTS), App Router, React 19.3, TypeScript strict.
- PostgreSQL 17 via Docker locally; Neon/Supabase in production.
- Prisma 7 + `@prisma/adapter-pg`.
- Better Auth 1.7 + admin plugin + Google OAuth, database sessions, httpOnly cookies.
- Zod for server-side validation.
- Tailwind CSS 4 + shadcn/ui (frontend phase).
- Vitest + React Testing Library; Playwright for E2E.
- npm on Windows PowerShell.

**Not used:** PHP, Laravel, Sanctum, React SPA separated from the API, REST API of our own, Redis, queue workers, NextAuth/Auth.js, localStorage auth tokens, Drizzle.

**Environment:** Windows, PowerShell, Node 24, Docker Desktop. PHP is irrelevant to this project.

---

## 3. Non-Negotiable Workflow

### 3.1 Backend first, frontend last

Work in this order:

1. **Phases 0–8: backend.** Database, Prisma schema, Better Auth, services, Zod validation, server actions, RAWG import, admin logic, integration tests.
2. **Phase 8: Backend Gate.** The gate in `todo.md` must be fully checked and approved by the user.
3. **Phases 9–14: frontend.** Layouts, pages, components, charts, E2E, deploy.

Rules:

- Do not build feature UI during backend phases. The minimum Next.js app shell is allowed because auth routes need it.
- Do not build frontend "just to test" the backend. Use Vitest integration tests, service calls, and Prisma Studio.
- Do not start any `F-*` task until `B-85` is checked.
- Server actions are backend work and belong in Phases 2–7, even though they live under `lib/actions/`.
- After the gate, backend changes are limited to bug fixes required by frontend integration. New backend features need user approval.

### 3.2 One task at a time

- Start each session by reading `docs/PRD.md`, `docs/architecture.md`, `docs/backend.md`, `todo.md`, and this file.
- State the task ID you are working on before changing code.
- Follow the TODO order. Do not jump ahead because a later task seems easier.
- Finish the current task, verify it, update `todo.md`, then move on.
- Do not work on two phases simultaneously.
- If a task grows beyond its description, stop and ask whether to split it.

### 3.3 Update the TODO

After each task:

1. Change `[ ]` to `[x]` only when the **Done when** criteria pass.
2. Update **Current Focus** at the top of `todo.md`.
3. Add a one-line evidence entry to the **Evidence Log** (date + command/result).
4. Record any deviation or known issue under the task.

If blocked:

```markdown
> BLOCKED: <reason>. Need decision on <specific question>.
```

Then stop and ask. Never skip a blocked task silently.

### 3.4 No scope creep

- The PRD is the source of truth. Do not add features because they are common or interesting.
- Admin is **Core only**: dashboard, single-game import, game edit/hide, user list/ban/role, review hide/delete, audit log.
- Do not implement Admin Plus/Full: report queue, bulk import UI, impersonation, permanent user deletion, granular moderator role, admin 2FA, admin analytics.
- Do not implement social features, forum, recommendations, avatar upload, email verification/password reset, Steam/IGDB import, CSV export, i18n, or real-time updates.
- Ask before adding any dependency, table, route, or service not implied by the TODO.

---

## 4. Architecture Rules

- **One Next.js app.** No separate API server and no CORS layer.
- **Server Components read data.** Query Prisma through services; do not fetch your own API routes.
- **Server Actions write data.** Validate with Zod, check auth, call a service, revalidate paths.
- **Business logic lives in `lib/services/`.** Server actions stay thin.
- **All user input is untrusted.** Parse with Zod on the server. Client validation is UX only.
- **Prisma is server-only.** Guard `lib/db.ts` and `lib/auth.ts` with `server-only`.
- **No REST API of our own.** The only route handler is `/api/auth/[...all]` for Better Auth, unless the user approves otherwise.
- **URL is the state for filters.** Catalog filters, pagination, library tabs, and profile tabs use `searchParams`, not hidden client state.
- **Do not add TanStack Query/Redux/Zustand** unless the user approves. Server Components + Server Actions + URL state are enough for this app.
- **Admin is a separate surface.** Admin routes, layout, actions, and queries live under the admin area; do not mix admin checks into public pages.

### Suggested file layout

```text
app/
  (auth)/login|register/
  (main)/...
  admin/...
  api/auth/[...all]/route.ts
components/
  ui/                 # shadcn
  layout/
  games/
  library/
  reviews/
  profile/
  admin/
lib/
  auth.ts
  auth-client.ts
  auth-guard.ts
  db.ts
  env.ts
  errors.ts
  audit.ts
  validations/
  services/
  actions/
  rawg/
  utils.ts
prisma/
  schema.prisma
  migrations/
  seed.ts
scripts/
  import-rawg.ts
  make-admin.ts
tests/
  unit/
  integration/
  mocks/
e2e/
generated/prisma/      # Prisma 7 output; gitignored
```

---

## 5. Security Rules (Hard Requirements)

These are not optional, even for a learning project.

### Authentication and sessions

- Better Auth database sessions only. No JWT in `localStorage`.
- Session cookies are httpOnly, Secure in production, SameSite=Lax.
- Registration always creates `role = "user"`. Never accept `role` from a public form or request body.
- First admin is created by the CLI script, never by a public route.
- Banned users are rejected at the auth/session layer; revoke their sessions on ban.
- Rate-limit login, registration, Google OAuth initiation, and RAWG admin search/import.
- Google OAuth is implemented only through Better Auth. Never write a custom OAuth callback or token exchange.
- Use exact Google redirect URIs per environment and an allowlist for `trustedOrigins`; no wildcards.
- Accept only Google-verified emails.
- Do not auto-link a Google identity to an existing email/password account while those accounts are unverified. Show a safe message instead.
- New Google users get a generated unique username; they can change it in Settings.
- Validate `next` and `callbackURL` as same-origin relative paths to prevent open redirects.
- `GOOGLE_CLIENT_SECRET` is server-only; the client ID may be public but is configured server-side.

### Authorization

- A Server Action is a public HTTP endpoint. It must call `requireUserForAction()` or `requireAdminForAction()` itself, even if the page already checked. Pages use `requireUser()`/`requireAdmin()`.
- Never trust `userId`, `role`, or ownership fields from the client. Read them from the session.
- Ownership-scoped mutations use `where: { id, userId }` with `updateMany`/`deleteMany` and a `count` check.
- Non-admins receive 404 from `/admin/*`, not a hint that the route exists.
- Admin actions must call `requireAdminForAction()` and write an audit entry.
- Admin cannot see private notes. Email is visible only in `/admin/users/[id]`.
- Last-admin protection: cannot ban or demote the last active admin; cannot ban or demote yourself.
- No impersonation in this MVP.

### Data exposure

- Public queries use explicit `select`. Never return `email`, `notes`, `role`, `banned`, `banReason`, `banExpires`, or session data publicly.
- Hidden games and hidden reviews are excluded from every public query.
- The author may see their own hidden review with a "Hidden by moderator" badge.
- Audit metadata contains IDs, actions, reasons, and diffs — never private notes or full review bodies.

### Input and output

- Zod validation at every boundary: forms, server actions, route handlers, query params.
- No `dangerouslySetInnerHTML`. Render RAWG descriptions as plain text.
- No SQL string concatenation. Use Prisma; if `$queryRaw` is unavoidable, use tagged templates.
- Image hosts are allowlisted in `next.config.ts`. Admin cover/background edits must use allowlisted HTTPS hosts.
- Never put secrets in `next.config.ts` under `env`; those values are inlined into the client bundle even without `NEXT_PUBLIC_`.
- `proxy.ts` is only an optimistic redirect layer. Its matcher must still cover `/library`, `/settings`, and `/admin`; pages and actions must re-check auth.
- Run the Next.js security audit before the Backend Gate: no `NEXT_PUBLIC_*` secrets, no secrets in `next.config.ts` `env`, every `"use server"` file guarded, only the Better Auth route handler, and no `dangerouslySetInnerHTML`.
- Security headers and CSP are part of Phase 14; do not claim they exist before then.

### Secrets

- `DATABASE_URL`, `TEST_DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `RAWG_API_KEY` are server-only.
- `GOOGLE_CLIENT_ID` is public by nature but still configured server-side; `GOOGLE_CLIENT_SECRET` must never reach the browser.
- Never prefix a secret with `NEXT_PUBLIC_`.
- Never commit `.env*`, API keys, tokens, or database dumps.

---

## 6. Data and Prisma Rules

- Prisma 7 uses `prisma.config.ts`, a driver adapter (`@prisma/adapter-pg`), and a generated client in `generated/prisma/`. Follow the official Prisma 7 setup, not old Prisma 5/6 tutorials.
- Use `prisma migrate dev` locally and `prisma migrate deploy` for shared/production databases.
- Never use `prisma db push` on a shared or production database.
- Add check constraints for rating (1–10) and hours (≥ 0) via a migration.
- Event timestamps use `@db.Timestamptz(3)`; date-only fields use `@db.Date`. Do not leave Prisma `DateTime` as `timestamp` without timezone.
- Prefer `text` + length `CHECK` over `VarChar(n)`; review title, username, bio, notes, and review body have checks.
- PostgreSQL does not auto-index foreign keys. Add explicit indexes for `Session.userId`, `Account.userId`, `LibraryEntry.userId/gameId`, `Review.userId/gameId`, and `AdminAuditLog.adminId`.
- `AdminAuditLog.metadata` uses `jsonb`.
- Normalize email and username to lowercase before persistence.
- Test against `gamelist_test`, never the development database.
- Convert Prisma `Decimal` and `Date` values to plain `number`/`string` before returning them from server actions.
- Paginate public and admin lists. Never load the full catalog, user list, or audit log.
- Add indexes for every documented query.
- Seeds must be idempotent. Never seed production with demo users/reviews.

### Admin audit

- Every admin mutation writes an `AdminAuditLog` entry.
- The log is insert-only; no update/delete UI.
- Where feasible, write the audit entry in the same transaction as the mutation.
- Action names are stable constants: `game.import`, `game.update`, `game.hide`, `game.unhide`, `user.ban`, `user.unban`, `user.role_change`, `review.hide`, `review.unhide`, `review.delete`.

---

## 7. Code Conventions

- TypeScript strict. No `any`; use `unknown` and Zod at boundaries.
- Prefer named exports for services/utilities. Use default exports only where Next.js requires them (pages, layouts, route handlers may use named HTTP exports).
- Files: kebab-case (`game-card.tsx`). Components: PascalCase (`GameCard`). Functions/variables: camelCase.
- Keep components focused. If a file grows past ~200 lines, split it.
- Use early returns and small functions.
- Comments explain **why**, not what. Do not narrate obvious code.
- Error handling uses a discriminated result for actions:

```ts
type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; message: string; fieldErrors?: Record<string, string[]> };
```

- Do not expose stack traces or database errors to clients. Log server-side; return a safe message.
- Dates: store UTC; format for display in the UI. `Date` values are not passed raw to client components.
- UI copy, code, comments, commit messages, and docs are **English**. Chat with the user is **Indonesian**.
- Do not add a new library for something the platform already provides.

---

## 8. Testing and Verification

### Required checks

Before claiming a task is done:

```powershell
npm run typecheck
npm run lint
npm run test
```

Before a phase gate or deploy:

```powershell
npm run build
```

Run E2E only when the frontend exists:

```powershell
npm run test:e2e
```

### Backend tests

- Unit: Zod schemas, RAWG mapper, stats calculations.
- Integration: services against `gamelist_test`.
- Auth: email/password register/login/logout, session, Google OAuth (mocked profile), generated username, unverified email rejection, no auto-link, banned user, role guard.
- IDOR: user B cannot update/delete user A's entry or review.
- Admin: non-admin denied, audit entry per mutation, last-admin guard, self-ban guard, hidden filters, no private notes.
- Privacy: public responses contain no email, notes, role, or ban fields.
- Google OAuth real consent is a manual smoke test with Google Cloud test users; never automate real Google login in CI.

### Frontend tests

- Component tests for forms, filters, and dialogs.
- Playwright user and admin flows when the UI exists.
- Accessibility checks: keyboard, labels, focus, contrast.

### Rules

- Never disable or delete a test to make a build pass.
- Never bypass auth in production code to simplify a test. Use test doubles in tests instead.
- Vitest needs an alias for `server-only`; the package throws outside the Next.js runtime.
- If a test is flaky, fix the cause or document it; do not retry-loop in CI.
- Report exact commands and results. "Should work" is not evidence.

---

## 9. Git Workflow

Follow the global AGENTS.md rules.

- Check `git status -sb` before starting.
- **Never commit straight to the default branch.** For the initial repository, run `git init`, then `git switch -c chore/foundation` before the first commit.
- Create a branch before staging: `feat/...`, `fix/...`, `chore/...`, `docs/...`.
- Stage explicit paths. Never `git add -A` or `git add .` blindly.
- Commit with an inline message:
  `git commit -m 'feat: add library service'`
- Push the branch with `git push -u origin <branch>`.
- If a remote exists, open a PR and report the URL. If not, say the work is local.
- Never force-push a shared default branch.
- Verify that the remote contains the commits before declaring a push successful.
- Do not commit secrets, `.env*`, `generated/`, `.next/`, `node_modules/`, test reports, or database dumps.

---

## 10. Scope and Product Rules

- **In scope:** MVP + Admin Core + Google Sign-In as defined in `docs/PRD.md`.
- **Admin Core only:** dashboard, game list/import/edit/hide, user list/ban/role, review hide/delete, audit log.
- **Out of scope:** social, forum, recommendations, report queue, bulk import UI, impersonation, permanent user deletion, granular moderator role, admin 2FA, admin analytics, avatar upload, email verification/password reset, manual Google account linking, additional social providers (GitHub/Discord), Steam/IGDB import, CSV export, mobile app, i18n, real-time, payments.
- Public catalog and public profiles are accessible to guests. Library, settings, and admin require auth/role.
- Rating is 1–10 integer. Statuses are `PLAYING`, `COMPLETED`, `ON_HOLD`, `DROPPED`, `PLAN_TO_PLAY`.
- One library entry per user+game; one review per user+game.
- Private notes never appear publicly. Admin never sees them.
- Hidden content is filtered centrally in services, not ad hoc in pages.

If a user asks for an out-of-scope feature, say it is out of scope, explain the impact, and ask whether to update the PRD/TODO first. Do not implement it quietly.

---

## 11. Environment and Commands

```powershell
# Database
docker compose up -d
npx prisma migrate dev
npx prisma studio

# Development
npm run dev

# Quality
npm run typecheck
npm run lint
npm run test
npm run build

# Data
npm run import:rawg -- --popular=500
npm run import:rawg -- --query="Hades"
npm run make:admin -- --email=you@example.com

# E2E (frontend phase)
npm run test:e2e
```

- Docker Desktop must be running before database commands.
- Local ports: Next.js `3000`, PostgreSQL host `5433` → container `5432`, Adminer host `8082` → container `8080`. Host ports `5432`/`8080` are used by other local projects; do not stop those containers.
- Use PowerShell syntax for env vars in one-off commands:
  `$env:DATABASE_URL="..."; npm run import:rawg -- --popular=500`
- Do not change the database port or credentials without updating `.env.example` and README.

---

## 12. Known Pitfalls

- **Next.js 16.4 Cache Components** are enabled by default for new apps. The MVP sets `cacheComponents: false`; do not add `use cache` until the optimization phase.
- **`params` and `searchParams` are Promises** in Next.js 15/16. Await them.
- **`proxy.ts` replaces `middleware.ts`** in Next.js 16. It is an optimistic redirect layer, not an authorization boundary. Always re-check in pages/actions.
- **Prisma 7 is different** from older tutorials: config file, driver adapter, required generator output, generated client import path.
- **Do not run `npm audit fix --force`.** Prisma 7.10.1 pins `effect@3.20.0`, which has a ReDoS advisory. The project overrides `effect` to `3.22.5`; `npm audit` is clean. Remove the override only when Prisma ships a patched dependency.
- **Better Auth admin plugin** uses lowercase `user`/`admin` roles by default. Do not create a conflicting Prisma enum without configuring the plugin.
- **Google OAuth** requires an exact redirect URI (`/api/auth/callback/google`) per environment and a matching `BETTER_AUTH_URL`. While the consent screen is in Testing, only added test users can sign in.
- **Google account linking is disabled by design.** Existing email/password accounts are unverified; do not enable auto-linking without email verification. Show the safe fallback message.
- **Google profile images** must come from `lh3.googleusercontent.com` (allowlisted); never accept arbitrary avatar URLs from the provider or user input.
- **`server-only` throws in Vitest and in plain Node scripts.** Alias it to an empty mock in `vitest.config.ts`, and have CLI scripts (`import-rawg`, `make-admin`) create their own Prisma client and load env directly instead of importing `lib/db.ts` or `lib/env.ts`.
- **Server Action serialization:** Prisma `Decimal` and `Date` are not plain JSON. Convert before returning.
- **`next/image` remote hosts** must be allowlisted; arbitrary admin image URLs will fail.
- **RAWG free tier** has a monthly quota and requires attribution. Bulk imports stay in the CLI; serverless requests must not run a 500-game import.
- **Better Auth rate limiting** may use in-memory storage by default; in serverless production, move to shared storage according to the docs.
- **Next.js security patches** matter. Stay on 16.4.5 or a newer patched 16.4.x/16.x LTS.
- **Windows paths:** use backslashes in PowerShell, forward slashes in source code and URLs.
- **Folder name `GameList` is uppercase**; npm package names must be lowercase. Scaffold in a temp folder or set `package.json` name to `gamelist`.

---

## 13. Definition of Done

A task is done only when:

- The implementation matches the task and the PRD.
- Server-side authorization and validation are present.
- Tests cover the happy path, validation, and authorization.
- `typecheck`, `lint`, and relevant tests pass.
- No secrets or private data leak to the client.
- `todo.md` is updated with evidence.
- The user receives a concise report: task ID, files changed, commands/results, next task.

A phase is done only when all tasks are checked, the phase acceptance criteria pass, and there are no regressions.

---

## 14. Communication

- Speak to the user in **Indonesian**; keep code, UI copy, docs, and commits in **English**.
- Before starting: "Mengerjakan `B-xx` — <short description>."
- After finishing: task ID, what changed, verification output, and the next task.
- If blocked or a decision is ambiguous, stop and ask. Do not guess on security, schema, or scope.
- Keep reports short. Do not dump entire files or logs; link paths and summarize results.
- Do not claim something works without command output or test evidence.

---

## 15. Forbidden Actions

- Do not use PHP, Laravel, Sanctum, or any non-JS backend.
- Do not start frontend feature work before the Backend Gate.
- Do not implement Admin Plus/Full or social features without an approved PRD change.
- Do not bypass `requireUser()`/`requireAdmin()` or ownership checks.
- Do not read `userId`, `role`, or ownership from client input.
- Do not expose email, private notes, or session data publicly.
- Do not disable auth or delete tests to make progress.
- Do not implement custom Google OAuth, token exchange, or automatic account linking without explicit approval.
- Do not accept Google profiles without a verified email.
- Do not use `dangerouslySetInnerHTML` for external content.
- Do not use `localStorage` for auth tokens.
- Do not commit secrets, `.env*`, generated clients, or build output.
- Do not use `git add -A` or force-push a shared branch.
- Do not edit `docs/PRD.md` or `AGENTS.md` without explicit user approval. `todo.md` may be updated as work progresses.
- Do not overwrite or revert user changes you do not understand. Investigate first; ask if unsure.
- Do not install a new dependency for a problem that the existing stack solves.

---

## 16. Start Here

1. Read `docs/PRD.md`.
2. Read `docs/architecture.md` and `docs/backend.md` for the relevant area.
3. Read `todo.md` and find **Current Focus**.
4. Read this file.
5. State the task you are starting.
6. Implement, verify, update `todo.md`, report.

First task: **`B-01` — Scaffold the Next.js application.**
