# Architecture — GameList

**Status:** Draft for review
**Version:** 1.0
**Date:** 29 November 2026
**Scope:** MVP + Admin Core + Google Sign-In
**Companions:** [`docs/PRD.md`](PRD.md) · [`docs/backend.md`](backend.md) · [`todo.md`](../todo.md)

---

## 1. Purpose

This document explains the system architecture: the major components, how requests move through them, where trust boundaries sit, and why the stack is shaped this way. It is the map. Concrete backend conventions, contracts, error handling, and security implementation belong in [`backend.md`](backend.md).

The build order is backend-first. See `todo.md` Phases 0–8 before any frontend work.

---

## 2. System Context

GameList is a single Next.js application backed by PostgreSQL. It integrates with two external services:

- **RAWG** for game metadata, imported into our own database.
- **Google Identity** for optional OAuth sign-in.

```mermaid
flowchart LR
  Guest["Guest"] --> App["Next.js 16 App Router"]
  User["User"] --> App
  Admin["Admin"] --> App

  App --> PG[("PostgreSQL 17")]
  App --> RAWG["RAWG API"]
  App --> Google["Google OAuth"]

  Dev["Developer CLI"] --> RAWG
  Dev --> PG

  App --- Vercel["Vercel"]
  PG --- Neon["Neon / managed Postgres"]
```

### Actors

| Actor | Description |
|---|---|
| Guest | Can browse the catalog and public profiles. Cannot write. |
| User | Authenticated via email/password or Google. Manages their own library and reviews. |
| Admin | A user with `role = "admin"`. Operates the Admin Core console. |
| Developer/operator | Runs migrations, RAWG imports, and admin bootstrap from the CLI. |
| External services | RAWG (catalog metadata), Google (OAuth identity). Treated as untrusted inputs and unreliable dependencies. |

---

## 3. Architectural Style

**One deployable application: a modular monolith.**

- Next.js App Router serves pages and handles mutations.
- Server Components read data directly through services and Prisma.
- Server Actions handle writes.
- The only route handler is the Better Auth endpoint (`/api/auth/[...all]`).
- There is no separate REST API, no CORS layer, and no client-side token storage.

### Why a monolith

| Concern | Monolith Next.js | Separate SPA + API |
|---|---|---|
| Auth | DB session, httpOnly cookie, same-origin | Token storage/CORS/refresh complexity |
| Latency | One server hop | Extra network hop |
| Deployment | One app | Two apps, two configs |
| Solo developer | Faster, fewer failure modes | More moving parts |
| Future mobile clients | Add route handlers later | Already available |

The product is a CRUD-heavy catalog with a small admin surface. A monolith is the right complexity level. If a mobile client or partner API is needed later, versioned route handlers can be added without re-architecting the domain layer.

---

## 4. Containers and Components

```mermaid
flowchart TB
  subgraph Browser["Browser (untrusted)"]
    Pages["Pages & Components"]
    Forms["Forms / Client Components"]
  end

  subgraph Next["Next.js server (trusted)"]
    RSC["Server Components\nread path"]
    SA["Server Actions\nwrite path"]
    RH["Route Handler\n/api/auth/[...all]"]
    Auth["Better Auth\nsessions + OAuth + admin plugin"]
    Svc["Domain services\nlib/services"]
    Val["Zod validation\nlib/validations"]
    Prisma["Prisma Client\n@prisma/adapter-pg"]
    Rawg["RAWG client\nlib/rawg"]
    Audit["Audit service\nlib/services/audit"]
  end

  subgraph Data["Data"]
    PG[("PostgreSQL 17")]
  end

  subgraph External["External"]
    RAWG["RAWG API"]
    Google["Google OAuth"]
  end

  Pages --> RSC
  RSC --> Svc
  Forms --> SA
  SA --> Auth
  SA --> Val
  SA --> Svc
  SA --> Audit
  Auth --> Prisma
  Svc --> Prisma
  Audit --> Prisma
  Prisma --> PG
  Rawg --> RAWG
  SA --> Rawg
  RH --> Auth
  Auth --> Google
```

### Component responsibilities

| Component | Responsibility | Must not do |
|---|---|---|
| Pages / Server Components | Read data, render UI, set metadata, enforce page-level auth | Contain business rules or write directly |
| Client Components | Forms, dialogs, optimistic UI, URL updates | Trust client-side authorization |
| Server Actions | Auth check, Zod validation, call service, revalidate, return result | Contain complex business logic or raw queries |
| Domain services | Business rules, ownership, transactions, query composition | Read cookies/headers or redirect |
| Zod schemas | Parse and normalize input at boundaries | Mutate domain state |
| Prisma | Type-safe persistence | Be imported into client components |
| Better Auth | Credentials, Google OAuth, sessions, admin plugin | Be bypassed by custom auth code |
| RAWG client | Fetch/retry/map external metadata | Be called from the browser or on every page view |
| Audit service | Insert-only admin action log | Store private notes or full review bodies |

### Dependency direction

```text
app/ ──> lib/actions ──> lib/services ──> lib/db
app/ ──> lib/services
lib/actions ──> lib/auth-guard ──> lib/auth
lib/services ──> lib/db
lib/services ──> lib/rawg (admin import only)
```

Rules:

- Services never import `next/headers`, `redirect`, or UI code.
- Client components never import `lib/db`, `lib/auth`, or `lib/services` that touch Prisma.
- `server-only` guards the database and auth modules.
- Services accept `userId` or `actor` from the caller; they never read cookies themselves. This keeps them testable and prevents trust leaks.

---

## 5. Directory Structure

```text
GameList/
├─ app/
│  ├─ (auth)/login/page.tsx
│  ├─ (auth)/register/page.tsx
│  ├─ (main)/layout.tsx
│  ├─ (main)/page.tsx
│  ├─ (main)/games/page.tsx
│  ├─ (main)/games/[slug]/page.tsx
│  ├─ (main)/library/page.tsx
│  ├─ (main)/users/[username]/page.tsx
│  ├─ (main)/settings/page.tsx
│  ├─ admin/layout.tsx
│  ├─ admin/page.tsx
│  ├─ admin/games/...
│  ├─ admin/users/...
│  ├─ admin/reviews/page.tsx
│  ├─ admin/audit/page.tsx
│  └─ api/auth/[...all]/route.ts
├─ components/
│  ├─ ui/                 # shadcn
│  ├─ layout/
│  ├─ games/
│  ├─ library/
│  ├─ reviews/
│  ├─ profile/
│  └─ admin/
├─ lib/
│  ├─ auth.ts             # Better Auth server instance
│  ├─ auth-client.ts      # Better Auth React client
│  ├─ auth-guard.ts       # getCurrentUser / requireUser / requireAdmin
│  ├─ db.ts               # Prisma client + adapter, server-only
│  ├─ env.ts              # Zod-validated environment
│  ├─ errors.ts           # AppError + error codes + mapping
│  ├─ audit.ts            # Admin audit action constants/types
│  ├─ validations/        # Zod schemas
│  ├─ services/           # games, library, reviews, stats, profiles, admin, audit
│  ├─ actions/            # "use server" entry points
│  ├─ rawg/               # client + mapper
│  └─ utils.ts
├─ prisma/
│  ├─ schema.prisma
│  ├─ migrations/
│  └─ seed.ts
├─ scripts/
│  ├─ import-rawg.ts
│  └─ make-admin.ts
├─ tests/
│  ├─ unit/
│  ├─ integration/
│  └─ mocks/
├─ e2e/
├─ generated/prisma/      # Prisma 7 output, gitignored
├─ docker-compose.yml
├─ docker/postgres/init.sql
├─ prisma.config.ts
├─ proxy.ts
├─ next.config.ts
├─ vitest.config.ts
├─ playwright.config.ts
└─ .env.example
```

---

## 6. Data Architecture

PostgreSQL is the source of truth. RAWG is an upstream provider, not a runtime dependency for reads.

```mermaid
erDiagram
  User ||--o{ Session : has
  User ||--o{ Account : has
  User ||--o{ LibraryEntry : owns
  User ||--o{ Review : writes
  User ||--o{ AdminAuditLog : acts
  Game ||--o{ LibraryEntry : appears_in
  Game ||--o{ Review : receives
  Game }o--o{ Genre : tagged
  Game }o--o{ Platform : available_on

  User {
    string id PK
    string username UK
    string email UK
    string role
    boolean banned
    string bio
    string image
  }
  Game {
    string id PK
    int rawgId UK
    string slug UK
    string name
    boolean isHidden
    datetime releasedAt
  }
  LibraryEntry {
    string id PK
    string userId FK
    string gameId FK
    string status
    int rating
    decimal hoursPlayed
    boolean isFavorite
  }
  Review {
    string id PK
    string userId FK
    string gameId FK
    string body
    boolean containsSpoilers
    boolean isHidden
  }
  AdminAuditLog {
    string id PK
    string adminId FK
    string action
    string targetType
    string targetId
    json metadata
  }
```

### Data principles

- **Local catalog:** game rows are imported once and read locally. Search/filter/pagination run in PostgreSQL.
- **Idempotent import:** `Game.rawgId` is unique; imports upsert.
- **Ownership:** `LibraryEntry` and `Review` are unique per user+game.
- **Privacy:** `notes`, `email`, and session data never enter public DTOs.
- **Moderation:** `isHidden` is filtered centrally in services, not in individual pages.
- **Audit:** admin mutations write an insert-only `AdminAuditLog`.
- **Constraints:** rating 1–10 and hours ≥ 0 are enforced by database check constraints in addition to Zod.
- **PostgreSQL types:** event timestamps use `timestamptz`; date-only fields use `date`; strings use `text` + length checks; audit metadata uses `jsonb`.
- **FK indexes:** foreign keys are indexed explicitly because PostgreSQL does not do it automatically.

Detailed schema, migrations, and serialization rules are in [`backend.md`](backend.md#4-database-and-prisma).

---

## 7. Request Flows

### 7.1 Read flow — Server Component

```mermaid
sequenceDiagram
  participant U as User
  participant P as Server Component
  participant S as Service
  participant Pr as Prisma
  participant DB as PostgreSQL

  U->>P: GET /games?q=hades
  P->>P: await searchParams
  P->>S: listGames(filters)
  S->>Pr: findMany + select + pagination
  Pr->>DB: SQL
  DB-->>Pr: rows
  Pr-->>S: entities
  S-->>P: DTO (plain JSON)
  P-->>U: HTML + RSC payload
```

Rules:

- Pages **await** `params` and `searchParams` (Promises in Next.js 15/16).
- Services return plain DTOs; Decimal/Date are converted before crossing to client components.
- Public queries select explicit fields and exclude hidden content.

### 7.2 Write flow — Server Action

```mermaid
sequenceDiagram
  participant U as User
  participant C as Client Component
  participant A as Server Action
  participant G as Auth Guard
  participant V as Zod
  participant S as Service
  participant Pr as Prisma
  participant DB as PostgreSQL

  U->>C: Submit form
  C->>A: action(input)
  A->>G: requireUser()
  G-->>A: user
  A->>V: parse(input)
  V-->>A: validated data
  A->>S: service(user.id, data)
  S->>Pr: update/delete with ownership scope
  Pr->>DB: SQL
  DB-->>Pr: row/count
  Pr-->>S: entity
  S-->>A: DTO
  A->>A: revalidatePath(...)
  A-->>C: { ok: true, data }
  C-->>U: Toast + UI update
```

Server Actions are public HTTP endpoints. They must re-check auth and ownership even if the page already did.

### 7.3 Email/password authentication

```mermaid
sequenceDiagram
  participant U as User
  participant F as Auth Form
  participant B as Better Auth
  participant DB as PostgreSQL

  U->>F: email + password
  F->>B: signIn.email(...)
  B->>DB: verify account + password hash
  DB-->>B: user
  B->>DB: create session
  B-->>F: Set-Cookie httpOnly
  F-->>U: Redirect to /library
```

### 7.4 Google OAuth

```mermaid
sequenceDiagram
  participant U as User
  participant A as Next.js
  participant B as Better Auth
  participant G as Google
  participant DB as PostgreSQL

  U->>A: Click "Continue with Google"
  A->>B: signIn.social(provider=google)
  B->>G: Redirect with state + PKCE
  G->>U: Consent screen
  G->>B: Callback with code
  B->>G: Exchange code for tokens
  G-->>B: Verified profile
  B->>DB: Create/link user + session
  B-->>A: Set-Cookie httpOnly
  A-->>U: Redirect to callbackURL
```

**MVP policy:**

- Google sign-in is available on login and register pages.
- New Google users get a unique generated username; they can change it in Settings.
- Automatic account linking is **disabled** because email/password accounts are not email-verified in the MVP.
- If a Google email matches an existing email/password account, the user sees a safe message: sign in with the password instead.
- Manual "Connect Google" in Settings is deferred (phase 2).
- Only Google is enabled; the Account table is provider-agnostic, so GitHub/Discord can be added later.

Details and failure cases are in [`backend.md`](backend.md#5-authentication).

### 7.5 Admin single-game import

```mermaid
sequenceDiagram
  participant Adm as Admin
  participant A as Server Action
  participant G as Guard
  participant R as RAWG Client
  participant S as Admin Game Service
  participant DB as PostgreSQL
  participant Aud as Audit

  Adm->>A: import(rawgId)
  A->>G: requireAdmin()
  G-->>A: admin
  A->>R: fetchGameDetail(rawgId)
  R-->>A: mapped metadata
  A->>S: importGame(admin.id, metadata)
  S->>DB: upsert game + genres/platforms
  S->>Aud: record("game.import")
  A->>A: revalidatePath
  A-->>Adm: result
```

### 7.6 CLI bulk import

```text
Developer
  └─ npm run import:rawg -- --popular=500
       ├─ load .env (RAWG_API_KEY, DATABASE_URL)
       ├─ fetch list pages (13 requests)
       ├─ fetch details (500 requests)
       ├─ upsert games/genres/platforms
       ├─ retry on 429/5xx with backoff
       └─ print summary
```

Bulk import is intentionally outside the web request path. Serverless functions have time limits and RAWG quotas; a 500-game import belongs in a CLI process.

---

## 8. Authentication Architecture

```mermaid
flowchart LR
  Browser -->|httpOnly cookie| Next["Next.js server"]
  Next -->|getSession| BA["Better Auth"]
  BA -->|session row| PG[("PostgreSQL")]
  BA -->|OAuth| Google["Google"]
```

- **Provider:** Better Auth, database sessions.
- **Methods:** email/password and Google OAuth.
- **Session storage:** `Session` table; cookie holds an opaque token.
- **Cookie:** httpOnly, Secure in production, SameSite=Lax.
- **Expiry/rotation:** configured in Better Auth; logout and ban revoke sessions.
- **Roles:** `user` and `admin` via the Better Auth admin plugin.
- **Admin bootstrap:** CLI only (`make-admin`), never a public route.
- **Rate limiting:** login, registration, and OAuth initiation.
- **Trusted origins:** localhost and the exact production origin.
- **Callbacks:** exact Google redirect URIs per environment.

**Why no JWT in localStorage:** a single XSS could exfiltrate a long-lived token. An httpOnly cookie is not readable by JavaScript, and sessions can be revoked server-side.

---

## 9. Authorization Architecture

Authorization is enforced in layers. The UI is never the security boundary.

```mermaid
flowchart TB
  Req["Request"] --> Proxy["proxy.ts\noptimistic redirect"]
  Proxy --> Page["Page / Server Component\nrequireUser / requireAdmin"]
  Page --> Action["Server Action\nrequireUser / requireAdmin again"]
  Action --> Service["Service\nownership scope + role rules"]
  Service --> DB["Database\nunique + FK + check constraints"]
```

| Actor | Catalog | Own library | Own reviews | Public profile | Admin console |
|---|---|---|---|---|---|
| Guest | Read | — | — | Read | — |
| User | Read | CRUD own | CRUD own | Read | — |
| Admin | Read + manage | CRUD own | CRUD own | Read | Admin Core |

**Core rules:**

- Ownership-scoped queries use `where: { id, userId }`.
- Admin routes return 404 for non-admins.
- Admin cannot see private notes.
- Last active admin cannot be banned or demoted; admins cannot ban/demote themselves.
- Hidden games/reviews are excluded centrally from public queries.
- Admin mutations are audited.

See [`backend.md`](backend.md#6-authorization) for code patterns.

---

## 10. External Integrations

### 10.1 RAWG

| Concern | Decision |
|---|---|
| Key | Server-only `RAWG_API_KEY`; never `NEXT_PUBLIC_` |
| Usage | CLI bulk import; admin single-title search/import |
| Runtime reads | Local PostgreSQL only |
| Quota | 20,000 requests/month; import ~500 games once |
| Retry | 429/5xx with backoff; honor `Retry-After` |
| Attribution | Footer link to RAWG |
| Failure | Admin sees a safe error; CLI logs and continues |

### 10.2 Google Identity

| Concern | Decision |
|---|---|
| Scopes | `openid`, `email`, `profile` only |
| Flow | Authorization Code + state + PKCE via Better Auth |
| Secrets | Client secret server-only; client ID is public by nature |
| Redirects | Exact URIs per environment |
| Linking | No automatic linking in MVP; manual linking later |
| Failure | Cancel/denied/state errors map to a safe login message |

### 10.3 Database and hosting

- Local: PostgreSQL 17 in Docker.
- Production: Neon/Supabase PostgreSQL with pooling; Vercel for the app.
- Connection pooling is required because serverless functions create short-lived connections.
- Migrations run outside the build step (`prisma migrate deploy`).

---

## 11. Trust Boundaries and Threat Model

```mermaid
flowchart LR
  subgraph Untrusted["Untrusted"]
    Browser["Browser input"]
    External["RAWG / Google responses"]
  end
  subgraph Trusted["Trusted server"]
    Next["Next.js server code"]
    DB[("PostgreSQL")]
  end
  Browser -->|validate + authorize| Next
  External -->|validate + map| Next
  Next -->|parameterized queries| DB
```

| Threat | Impact | Mitigation |
|---|---|---|
| IDOR | User edits another user's data | Ownership scope in every mutation; IDOR tests |
| OAuth account takeover | Attacker links to a victim account | Auto-linking disabled; verified provider data only; safe error |
| Account squatting | Attacker registers victim's email/password first | Documented MVP limitation; email verification in phase 2; Google sign-in fails safely |
| Privilege escalation | Normal user reaches admin actions | `requireAdmin()` in layout + every action; 404 for non-admins; role tests |
| Admin lockout | No active admin remains | Last-admin guard; no self-ban/self-demote |
| Session theft | Account takeover | httpOnly/Secure/SameSite cookie; HTTPS; revoke on ban/logout |
| XSS | Script execution, data theft | React escaping; no raw HTML; CSP |
| CSRF | Unwanted mutations | Server Actions origin checks; Better Auth state/CSRF handling |
| Open redirect | Phishing via `next`/`callbackURL` | Allow only same-origin relative paths |
| SSRF | Server fetches internal URLs | Fixed external hosts; image host allowlist |
| Quota abuse | RAWG quota exhausted | Admin-only import; rate limits; bulk via CLI |
| Enumeration | Email/username discovery | Generic login errors; admin 404; no email in public |
| Brute force | Credential guessing | Better Auth rate limits; 10-char minimum |
| Secret leak | Full compromise | Env-only secrets; no client bundle; redacted logs |

Security implementation details are in [`backend.md`](backend.md#10-security).

---

## 12. Error Handling Architecture

Errors are classified at the boundary and translated into safe, consistent results.

```text
Zod ──────────────> VALIDATION_ERROR (400)
Auth guard ───────> UNAUTHENTICATED (401) / FORBIDDEN (403) / NOT_FOUND (404 for admin)
Service ──────────> CONFLICT (409) / NOT_FOUND (404)
Rate limiter ─────> RATE_LIMITED (429)
External client ──> EXTERNAL_SERVICE_ERROR (502/503)
Unexpected ───────> INTERNAL_ERROR (500)
```

- Server Actions return a discriminated `ActionResult<T>`; they do not leak stack traces.
- Route handlers return `{ error: { code, message, fields? } }` with an HTTP status.
- Pages use `error.tsx` / `not-found.tsx`.
- Every error is logged with a correlation ID; the client sees a generic message and, when safe, a correlation ID.
- Prisma, Better Auth, Google, and RAWG errors are mapped to the taxonomy above.

Detailed mapping and examples are in [`backend.md`](backend.md#9-error-handling).

---

## 13. Performance and Scalability

- **Pagination everywhere:** 24 games/page; 10 reviews/page; 20–25 admin rows/page.
- **Indexes:** game search/popularity, library by user/status, review by game/date, audit by actor/date.
- **Explicit selects:** avoid loading notes, email, and large text for public lists.
- **Images:** `next/image`, remote host allowlist, responsive sizes.
- **No persistent data cache in MVP:** `cacheComponents: false`; pages are dynamic where auth/cookies are involved. Caching is an optimization phase.
- **Serverless:** pooled Postgres connections; no long-running import in a request.
- **Scale path:** add `pg_trgm` indexes, read replicas, `use cache`/ISR, and a queue when data grows.

### 13.1 Caching layers

| Layer | MVP | Later |
|---|---|---|
| React request memoization | Yes: `cache()` for `getCurrentUser` and repeated per-request reads | Same |
| Next.js Data Cache | No | `use cache` + tags for public data |
| Full Route Cache / ISR | No for DB-backed pages | Home and game detail with measured TTL |
| Client Router Cache | Framework default | Tune `staleTimes` only if navigation feels stale |
| CDN | Static assets and optimized images only | Public HTML only after cache safety is proven |
| PostgreSQL | Indexes, connection pooling | Read replicas if measured |
| Better Auth cookie cache | Off | Short-lived only; never for role/ban decisions |

**Why no data cache in MVP:** the catalog is only ~500 rows, queries are indexed, and correctness matters more than shaving milliseconds. Caching private or hidden data adds invalidation bugs that are harder to debug than a fast query.

### 13.2 Future cache candidates

| Surface | Suggested TTL | Tags | Never cache |
|---|---|---|---|
| Home popular/recent | 5–15 min | `home`, `games:popular`, `games:new` | User-specific header state |
| Game detail public metadata | 1 hour | `game:{slug}` | `my_entry`, session, private notes |
| Public profile header/library/stats | 1–5 min | `user:{username}` | Email, notes, role/ban fields |
| Public review list | 1–5 min, optional | `reviews:{gameSlug}` | Hidden review bodies for non-owners |
| Search/filter results | Not initially | — | Arbitrary query combinations |
| Library / settings / admin / auth | — | — | Always private/no-store |

### 13.3 Invalidation rules

- Server Actions call `revalidatePath()` for affected pages even before persistent caching exists; this keeps the Router Cache and RSC payload fresh.
- When tags are introduced, mutations call `revalidateTag()` for every affected surface.
- Admin hide/unhide must invalidate home, catalog, game detail, and public profiles; a stale cache must not leak hidden content.
- CLI bulk imports run outside the Next.js process. Use a short TTL for catalog surfaces or a protected internal revalidation endpoint; do not assume `revalidateTag()` runs in the CLI.
- Cached functions must not call `cookies()` or `headers()`. Cache only public, user-independent data.
- Cache keys must include every filter (`q`, genre, platform, sort, page). Never share a cache entry across users.

### 13.4 Security rules for caching

- No private data in a shared cache. Auth/session/library/admin responses are `private, no-store`.
- Better Auth cookie caching is off (or very short) so bans and role changes take effect immediately. Admin actions re-check the database.
- `Vary: Cookie` is not a substitute for keeping authenticated HTML out of shared caches.
- Test cache invalidation for hidden games/reviews and admin edits before enabling caching.

---

## 14. Observability and Operations

- **Audit log:** every admin mutation, insert-only.
- **Application logs:** structured JSON with action, user ID, error code, duration, correlation ID; secrets and PII redacted.
- **Analytics:** product events only; no PII.
- **Backups:** managed Postgres point-in-time recovery.
- **Migrations:** `migrate dev` locally, `migrate deploy` in CI/operations.
- **Health checks:** database connectivity and auth endpoint smoke tests.
- **Error monitoring:** optional Sentry/Logtail later.

---

## 15. Testing Strategy

| Layer | Tool | Focus |
|---|---|---|
| Unit | Vitest | Zod schemas, RAWG mapper, stats |
| Integration | Vitest + test Postgres | Services, ownership, roles, privacy, audit |
| E2E | Playwright | Register/login/library/review/profile/admin flows |
| Manual | Google Cloud test users | Google consent, cancel, mismatch cases |

OAuth automation is limited by Google's consent UI. The backend tests mock the provider callback; a manual smoke test is required before launch. See [`backend.md`](backend.md#14-testing-the-backend).

---

## 16. Deployment Topology

### Local

```mermaid
flowchart LR
  Dev["Developer machine"] --> Next["next dev :3000"]
  Next --> Docker["Docker Postgres host :5433"]
  Next --> GoogleTest["Google OAuth (test users)"]
  Dev --> RAWG["RAWG API"]
  Dev --> Adminer["Adminer host :8082"]
```

### Production

```mermaid
flowchart LR
  User["Users"] --> Vercel["Vercel\nNext.js"]
  Vercel --> Neon[("Neon Postgres\npooled")]
  Vercel --> Google["Google OAuth"]
  Vercel --> RAWG["RAWG API\nadmin import only"]
  CI["CI"] -->|migrate deploy| Neon
```

Environment-specific values:

- `BETTER_AUTH_URL` must match the deployed origin exactly.
- Google authorized redirect URI: `https://<domain>/api/auth/callback/google`.
- `DATABASE_URL` uses the pooled connection string in production.
- Secrets are set in Vercel, never committed.

---

## 17. Architecture Decisions

| ID | Decision | Rationale | Trade-off |
|---|---|---|---|
| ADR-01 | Next.js monolith | Fewer moving parts; same-origin auth | Coupled deploy |
| ADR-02 | Server Components read, Server Actions write | Minimal client JS; direct DB access | Actions must re-check auth |
| ADR-03 | Database sessions, httpOnly cookies | Revocable; XSS-resistant | DB lookup per request |
| ADR-04 | Local catalog, RAWG import | Fast reads; quota-safe | Manual refresh |
| ADR-05 | Admin Core only | Safe, shippable operations | Reports/impersonation deferred |
| ADR-06 | Google OAuth, no auto-linking | Convenience without takeover risk | Existing users cannot link yet |
| ADR-07 | CLI bulk import, no queue | No extra infrastructure | Bulk import is operator-only |
| ADR-08 | Prisma 7 + adapter-pg | Type safety; serverless-friendly | Newer, fewer tutorials |
| ADR-09 | Cache Components off in MVP | Predictable dynamic behavior | No caching optimization yet |
| ADR-10 | Insert-only audit log | Accountability | Extra writes |
| ADR-11 | PostgreSQL-native types and FK indexes | Correct time zones, safe strings, fast joins | Slightly more migration work |

---

## 18. Future Evolution

- Email verification and password reset.
- Manual Google linking in Settings.
- GitHub/Discord providers (Account table already supports multiple providers).
- Admin 2FA, report queue, impersonation (with strict audit).
- Background import queue (Inngest/Trigger.dev).
- IGDB behind a `GameSource` interface.
- Cache Components/ISR for public pages.
- Social features and recommendations.
- Avatar uploads via object storage.

None of these are MVP scope. Adding them requires a PRD/TODO update.

---

## 19. References

- [`docs/PRD.md`](PRD.md)
- [`docs/backend.md`](backend.md)
- [`todo.md`](../todo.md)
- [`AGENTS.md`](../AGENTS.md)
- Next.js 16 App Router documentation.
- Better Auth documentation (database sessions, Google provider, admin plugin).
- Prisma 7 documentation.
- RAWG API documentation.
