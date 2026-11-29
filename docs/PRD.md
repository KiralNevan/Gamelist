# PRD — GameList

**Product:** GameList (working title)
**Tagline:** Track. Rate. Review. Discover.
**Version:** 1.2 — MVP + Admin Core + Google Sign-In
**Date:** 29 November 2026
**Status:** Draft for review
**Owner:** Solo developer (learning fullstack)
**Related:** [`docs/architecture.md`](architecture.md) · [`docs/backend.md`](backend.md) · implementation plan — `gamelist-nextjs-plan.md`

---

## 1. Executive Summary

GameList is a web application for tracking your gaming journey — what you are playing, what you have completed, what is on hold, what you dropped, and what you plan to play next. It is inspired by MyAnimeList, but built for games.

Users can sign in with email/password or Google, discover games, save them to a personal library, rate them from 1–10, log hours played, write reviews, and share a public profile with statistics. The game catalog is imported from RAWG into our own database, so browsing and search remain fast and do not depend on a live third-party API.

An internal **Admin Core** console lets a trusted operator manage the catalog, moderate reviews, manage users, and review an audit trail. It is deliberately scoped: powerful enough to operate the product, small enough to ship with the MVP.

**Product formula:**

> A complete game catalog + a simple personal library + a shareable public profile + a safe admin console.

---

## 2. Background & Problem

Modern gamers play across many platforms: Steam, Epic, PlayStation, Xbox, Switch, and mobile. As a result:

- Backlogs are scattered across stores and are hard to see as one list.
- Players forget which games they finished, dropped, or still want to play.
- Personal notes live in spreadsheets, Notion, or phone notes.
- Existing game sites focus on news and editorial reviews, not personal tracking.
- There is no easy way to show off a collection and taste in games.

**Opportunity:** a lightweight, fast, and enjoyable place to manage a cross-platform game library, with a public profile worth sharing — and a small admin console that keeps the data clean and the community safe.

---

## 3. Product Goals & Success Metrics

### 3.1 Goals

| ID | Goal |
|---|---|
| G1 | Become the single place to manage a cross-platform game library. |
| G2 | Let users find a game and add it to their library in under 30 seconds. |
| G3 | Give users a place to rate and review games, shareable through a public profile. |
| G4 | Show personal statistics that make progress feel tangible. |
| G5 | Give admins a safe, auditable way to manage games, users, and reviews. |
| G6 | Let users sign in with Google as a low-friction alternative to email/password. |

### 3.2 MVP Success Metrics

These targets are product hypotheses for a portfolio project, not business promises. Analytics instrumentation is added once the MVP is stable.

| Metric | Target | Measurement |
|---|---|---|
| Activation | ≥ 60% of new users add ≥ 1 game in their first session | `library_add` event after `sign_up` |
| Time to add | Median < 30 seconds from game detail to saved entry | Event timestamps |
| 7-day retention | ≥ 25% of users return within 7 days | `session_start` event |
| Engagement | Average ≥ 5 entries per active user | Database query |
| Review conversion | ≥ 20% of users with a `COMPLETED` entry write a review | Database query |
| Catalog coverage | 500 games at launch, including the 100 most popular | `Game` row count |
| Performance | LCP < 2.5s on mobile 4G for catalog and detail pages | Lighthouse / Web Vitals |
| Accessibility | Lighthouse Accessibility ≥ 90 | Audit |
| Security | No IDOR findings in tests; no secrets in the client bundle | Tests + review |
| Admin import success | ≥ 95% of single-game imports succeed | `AdminAuditLog` |
| Audit coverage | 100% of admin mutations are recorded | Tests + audit log |
| Privilege escalation | 0 findings in role tests | Automated tests |
| Google sign-in success | ≥ 95% of initiated Google flows complete | Auth events / provider logs |

**North Star (conceptual):** weekly users who update their library.

---

## 4. Target Users & Personas

### Persona 1 — Raka, "Backlog Collector"

- **Age:** 22, university student.
- **Platforms:** PC and Nintendo Switch.
- **Situation:** 80+ games in the backlog; buys during sales and forgets.
- **Goal:** know what to play next; track what has been completed.
- **Pain:** lists spread across Excel and store wishlists; forgets abandoned games.
- **Needs:** fast add flow, clear statuses, backlog filters, total hours.

### Persona 2 — Sinta, "Reviewer"

- **Age:** 24, content creator.
- **Platforms:** PS5 and PC.
- **Situation:** enjoys writing long reviews and sharing them.
- **Goal:** a shareable profile page; reviews that are easy to find.
- **Pain:** reviews are scattered across social media and buried in feeds.
- **Needs:** comfortable review editor, spoiler flag, clean public profile URL.

### Persona 3 — Dimas, "Casual Player"

- **Age:** 19, student.
- **Platforms:** mobile and PC.
- **Situation:** plays only 5–10 games per year.
- **Goal:** track the game currently being played without friction.
- **Pain:** tracking apps feel too complex.
- **Needs:** the simplest possible flow; one-tap Google sign-in; optional fields stay optional.

### Persona 4 — Bagas, "Admin / Operator"

- **Age:** 27, developer/operator.
- **Role:** internal admin, not a public customer.
- **Situation:** maintains the catalog, handles bad metadata, moderates reviews, and manages accounts.
- **Goal:** keep the catalog accurate and the community safe without editing the database by hand.
- **Pain:** manual SQL edits are error-prone and leave no trail.
- **Needs:** a safe admin console, destructive actions behind confirmations, clear audit history, and strict role separation.

### Priority

1. **Raka** — primary MVP user.
2. **Sinta** — user who creates public content.
3. **Dimas** — casual user; the flow must stay simple for them.
4. **Bagas** — internal operator; the admin console must be safe before it is convenient.

---

## 5. Scope

### 5.1 In Scope — MVP + Admin Core

- Registration, login via email/password or Google, logout, and database-backed sessions.
- Profile: username, display name, bio, initials avatar.
- Catalog: home, search, genre/platform filters, sorting, pagination, game detail.
- Library: status, 1–10 rating, hours played, private notes, favorite, start/finish dates.
- Reviews: one review per user per game, edit/delete, spoiler flag, public review list.
- Public profile: public library, reviews, statistics.
- Statistics: counts by status, total hours, average rating, rating distribution, top genres, completed this year.
- RAWG catalog import via CLI (500 games) and single-title import via the admin UI.
- **Admin Core:** role-based access, dashboard, game management (import one title, edit metadata, hide/unhide), user management (list, search, ban/unban, change role), review moderation (hide/unhide/delete), and an immutable audit log.
- Responsive layout, dark theme, baseline accessibility, and security baseline.
- Documentation for setup and deployment.

### 5.2 Out of Scope — MVP

- Follow/friends, activity feed, likes/comments on reviews.
- Forum and discussions.
- Game recommendations.
- User-facing review reports and a report moderation queue.
- Bulk import from the admin UI or a background job queue.
- Admin impersonation of users.
- Permanent user deletion.
- Granular moderator role (only `user` and `admin`).
- Admin two-factor authentication (deferred hardening; see FR-ADM-17).
- Admin analytics dashboards.
- Avatar upload.
- Email verification and password reset.
- Additional social providers (GitHub, Discord, etc.) and manual Google account linking.
- Steam/IGDB import.
- CSV export.
- Mobile app.
- Internationalization (i18n).
- Real-time updates.
- Content moderation beyond hide/delete.
- Payments.

The items above are backlog for phase 2 and must not delay the MVP.

---

## 6. User Journeys

### 6.1 First-time visitor

1. Lands on the home page.
2. Sees popular games and recent releases.
3. Opens a game detail page.
4. Clicks "Add to library".
5. Is asked to register/login (redirected back to the game).
6. Chooses a status, gives a rating, saves.
7. Lands on `/library` and sees the first entry.

**Success:** the user saves an entry without confusion and without losing the game context.

### 6.2 Returning user

1. Logs in.
2. Opens `/library`.
3. Filters "Playing" or "Plan to Play".
4. Changes a game's status to "Completed".
5. The system records the finish date.
6. The user writes a review.

### 6.3 Discovery

1. Opens `/games`.
2. Searches by title, selects a genre/platform, sorts by rating.
3. Opens a detail page.
4. Adds the game to the library or reads reviews.

### 6.4 Sharing

1. Opens `/users/{username}`.
2. Sees public statistics and library.
3. Copies the profile URL to share.

### 6.5 First-time visitor via Google

1. Lands on the home page or a game detail page.
2. Clicks "Continue with Google".
3. Chooses a Google account and grants the `openid`, `email`, and `profile` scopes.
4. Better Auth creates the account with a Google-verified email and a generated unique username.
5. The user is redirected to the intended page or `/library`.
6. The user can change the generated username in Settings.

**Success:** a new user reaches a signed-in state in under 30 seconds without creating a password.

### 6.6 Admin — import a game

1. Admin logs in and opens `/admin`.
2. Opens `/admin/games/import`.
3. Searches RAWG by title.
4. Selects the correct result and previews the metadata.
5. Confirms the import.
6. The game is created or updated idempotently.
7. The action appears in `/admin/audit`.

**Success:** a missing title is added in under two minutes, with no duplicate and a full audit record.

### 6.7 Admin — moderate a review

1. Admin opens `/admin/reviews`.
2. Searches by game, author, or content; filters hidden reviews.
3. Reads the review and chooses "Hide" with a reason.
4. The review disappears from public pages.
5. The author still sees it with a "Hidden by moderator" badge.
6. The action is recorded in the audit log.

### 6.8 Admin — manage a user

1. Admin opens `/admin/users`.
2. Searches for a user and opens the detail page.
3. Bans the user with a reason and optional duration, or changes their role.
4. Existing sessions are revoked for a ban; the user cannot sign in.
5. The action is recorded in the audit log.

---

## 7. Functional Requirements

Priority: **Must** = required for MVP, **Should** = important but can follow, **Could** = nice to have, **Won't** = not in this MVP.

### 7.1 Authentication & Account

| ID | Requirement | Priority | Acceptance Criteria |
|---|---|---|---|
| FR-AUTH-01 | Users can register with name, username, email, and password. | Must | Username is unique; password is at least 10 characters; the user is signed in after registration; errors are shown per field. |
| FR-AUTH-02 | Users can log in with email and password. | Must | Invalid credentials show a generic message; a database session is created; the user is redirected to their intended page. |
| FR-AUTH-03 | Users can log out. | Must | The session is removed from the database; the cookie is cleared; the user is redirected home. |
| FR-AUTH-04 | `/library` and `/settings` require login. | Must | Guests are redirected to `/login?next=...` and returned after login. |
| FR-AUTH-05 | Users can edit their name, username, and bio. | Must | Username stays unique; changes appear on the public profile immediately. |
| FR-AUTH-06 | Users can change their password. | Should | Current password is required; the new password is at least 10 characters; other sessions are revoked or kept according to the technical decision. |
| FR-AUTH-07 | Avatar upload. | Won't | MVP uses initials-based avatars. |
| FR-AUTH-08 | Account deletion. | Won't | Deferred; requires a data-retention policy. |
| FR-AUTH-09 | Users can sign in with Google. | Must | "Continue with Google" on login and register; only verified Google emails; a database session is created; cancellation/failure shows a safe message; no automatic account linking. |
| FR-AUTH-10 | Google users get a unique username. | Must | Generate a 3–30 character username from the Google name/email; resolve collisions with a numeric suffix; the user can change it in Settings. |
| FR-AUTH-11 | Safe handling when a Google email already exists. | Must | Do not auto-link to an unverified email/password account; show a generic message asking the user to sign in with their password; log the case with a correlation ID. |
| FR-AUTH-12 | Manual Google linking in Settings. | Won't | Deferred to phase 2; requires email verification first for safe linking. |
| FR-AUTH-13 | Additional social providers (GitHub, Discord, etc.). | Won't | Google only for MVP; the Account table is provider-agnostic for future work. |

### 7.2 Game Catalog

| ID | Requirement | Priority | Acceptance Criteria |
|---|---|---|---|
| FR-CAT-01 | Home shows popular games and recent releases. | Must | At least 12 games per section; cards show cover, title, year, and primary genre. |
| FR-CAT-02 | Users can search games by title. | Must | Case-insensitive partial match; 300ms debounce; a clear empty state. |
| FR-CAT-03 | Users can filter by genre/platform and sort results. | Must | Filters combine; sorting options are popular, RAWG rating, newest, and name; the UI labels the rating source explicitly; state is stored in the URL. |
| FR-CAT-04 | Catalog pagination. | Must | 24 games per page; previous/next controls; active page indicator. |
| FR-CAT-05 | Game detail page. | Must | Shows cover, background, title, release date, genres, platforms, description, screenshots, community rating, RAWG rating (labeled separately), review count, and recent reviews. |
| FR-CAT-06 | Guests can browse the catalog and game details. | Must | No forced redirect; the add-to-library CTA prompts login. |
| FR-CAT-07 | RAWG attribution. | Must | The footer links to RAWG on every page that displays game data. |
| FR-CAT-08 | Catalog contains at least 500 games. | Must | Idempotent import; no duplicate `rawgId` or slug; the 100 most popular games are covered. |
| FR-CAT-09 | Users can request a new game. | Won't | Admins can import a single title via the admin UI; public requests are deferred. |

### 7.3 Personal Library

| ID | Requirement | Priority | Acceptance Criteria |
|---|---|---|---|
| FR-LIB-01 | Users can add a game to their library. | Must | One entry per user per game; status is required; the entry appears in `/library` immediately. |
| FR-LIB-02 | Library statuses. | Must | `PLAYING`, `COMPLETED`, `ON_HOLD`, `DROPPED`, `PLAN_TO_PLAY`; definitions are explained in the UI. |
| FR-LIB-03 | 1–10 rating. | Must | Integer 1–10; optional; displayed as `8/10`; rejected outside the range. |
| FR-LIB-04 | Hours played. | Should | One decimal place (e.g. 12.5); minimum 0; optional. |
| FR-LIB-05 | Private notes. | Must | Maximum 2000 characters; visible only to the owner; never shown on public profiles. |
| FR-LIB-06 | Favorite. | Should | Toggle on game detail and in the library; filterable. |
| FR-LIB-07 | Start/finish dates. | Should | Optional; finish date cannot be earlier than start date. |
| FR-LIB-08 | Edit and delete entries. | Must | Owner only; confirmation before deletion; changes appear immediately. |
| FR-LIB-09 | Library view. | Must | Status tabs, search, sorting, and a summary at the top. |
| FR-LIB-10 | Empty state. | Should | Explains how to add the first game with a CTA to the catalog. |

### 7.4 Reviews

| ID | Requirement | Priority | Acceptance Criteria |
|---|---|---|---|
| FR-REV-01 | Users can write a review. | Must | Optional title (max 120 chars); body 20–5000 chars; spoiler flag; the review appears immediately. |
| FR-REV-02 | One review per user per game. | Must | A second attempt opens edit mode instead of creating a duplicate. |
| FR-REV-03 | Users can edit and delete their own review. | Must | Other users cannot; confirmation before deletion. |
| FR-REV-04 | Spoiler reviews are warned. | Should | Content is hidden behind a `<details>`/toggle with a clear label. |
| FR-REV-05 | Public review list on the game page. | Must | Paginated 10 per page; newest first; shows author name, rating (if any), and date. |
| FR-REV-06 | Likes/comments on reviews. | Won't | Phase 2. |
| FR-REV-07 | User-facing review reports. | Won't | Admin Core provides manual moderation; a report queue is phase 2. |

### 7.5 Public Profile & Statistics

| ID | Requirement | Priority | Acceptance Criteria |
|---|---|---|---|
| FR-PRO-01 | Public profile at `/users/{username}`. | Must | Shows name, username, bio, initials avatar, and join date. |
| FR-PRO-02 | Public library. | Must | Shows status, rating, hours, and favorite; **never private notes**. |
| FR-PRO-03 | Public reviews. | Must | Paginated list of the user's reviews. |
| FR-PRO-04 | Statistics. | Must | Count by status, total hours, average rating, rating distribution, top 5 genres, completed this year, and favorites. |
| FR-PRO-05 | Data privacy. | Must | Email, private notes, and session data are never returned publicly. |
| FR-PRO-06 | Share profile. | Should | Copy-link button; Open Graph metadata for social previews. |
| FR-PRO-07 | Follow users. | Won't | Phase 2. |

### 7.6 Data & Import

| ID | Requirement | Priority | Acceptance Criteria |
|---|---|---|---|
| FR-DATA-01 | Import the catalog from RAWG. | Must | CLI script; idempotent; retries on 429/5xx; progress logs; final summary. |
| FR-DATA-02 | Import 500 popular games. | Must | Completes in one run; API quota stays safe; genres/platforms are populated. |
| FR-DATA-03 | Import a specific title via CLI. | Should | `--query="Hades"` searches and imports that title. |
| FR-DATA-04 | Refresh existing metadata. | Should | Updates existing games without creating duplicates; available via CLI and the admin single-game refresh. |
| FR-DATA-05 | Admin single-title import from the UI. | Must | See FR-ADM-05. |
| FR-DATA-06 | Bulk import from the UI. | Won't | 500-game imports stay in the CLI; a background job queue is phase 2. |

### 7.7 Admin & Moderation

| ID | Requirement | Priority | Acceptance Criteria |
|---|---|---|---|
| FR-ADM-01 | Admin role and bootstrap. | Must | Roles are `user` and `admin` (Better Auth admin plugin defaults); public registration always creates `user`; the first admin is created via a CLI script; role is never accepted from a public form. |
| FR-ADM-02 | Admin access control. | Must | `/admin/*` returns 404 for non-admins; every admin page calls `requireAdmin()`; every admin server action re-checks the role; `proxy.ts` is only an optimistic redirect. |
| FR-ADM-03 | Admin dashboard. | Must | Shows counts for users, games, hidden games, library entries, reviews, hidden reviews, and banned users; lists the 10 most recent audit entries; quick links to main admin sections. |
| FR-ADM-04 | Admin game list and search. | Must | Server-side pagination and search by title; shows hidden status, RAWG ID, release year, and entry/review counts. |
| FR-ADM-05 | Import one game from RAWG via the admin UI. | Must | Search RAWG, preview a result, confirm import; idempotent by `rawgId`; rate-limited; writes an audit entry. |
| FR-ADM-06 | Edit game metadata. | Must | Admin can edit name, description, cover/background URLs (allowlisted hosts), release date, genres, platforms, and Metacritic score; slug stays immutable to avoid broken links; changes are validated and audited. |
| FR-ADM-07 | Hide/unhide a game. | Must | Hidden games are excluded from the catalog, search, home, public profiles, and public review lists; owners still see their own library entry with a "Hidden" badge; admins see everything; action is audited. |
| FR-ADM-08 | Admin user list, search, and detail. | Must | Paginated list with search by username/email; detail shows username, name, email (admin-only), role, ban status, join date, entry/review counts; **private notes are never shown**. |
| FR-ADM-09 | Ban/unban users. | Must | Ban requires a reason and optional duration; banned users cannot sign in; existing sessions are revoked; admins cannot ban themselves; action is audited. |
| FR-ADM-10 | Change user role with last-admin guard. | Must | Admin can promote/demote between `user` and `admin`; cannot demote themselves; cannot demote or ban the last active admin; action is audited. |
| FR-ADM-11 | Review moderation. | Must | Admin can hide/unhide a review with a reason, or permanently delete it after confirmation; hidden reviews are excluded from public pages; the author sees a "Hidden by moderator" badge on their own view; every action is audited. |
| FR-ADM-12 | Audit log. | Must | Every admin mutation records actor, action, target type, target ID, metadata (before/after or reason), IP, user agent, and timestamp; the log is insert-only; `/admin/audit` supports filtering and pagination. |
| FR-ADM-13 | User-facing report queue. | Won't | Phase 2; Admin Core handles moderation manually. |
| FR-ADM-14 | Bulk import from the admin UI. | Won't | CLI remains the bulk path; a job queue is a separate subsystem. |
| FR-ADM-15 | Admin impersonation. | Won't | High-risk; deferred. |
| FR-ADM-16 | Permanently delete users. | Won't | Ban is the MVP mechanism; deletion needs a data-retention policy. |
| FR-ADM-17 | Admin two-factor authentication. | Won't | Post-MVP hardening; strongly recommended before a broad public launch. Not required to ship Admin Core. |
| FR-ADM-18 | Admin analytics dashboard. | Won't | Phase 2; audit log and database queries are enough for MVP. |

---

## 8. Non-Functional Requirements

### 8.1 Security

- Every mutation requires authentication and checks data ownership (`userId`).
- No IDOR: user A cannot update or delete user B's entries or reviews.
- Sessions use **httpOnly + Secure + SameSite** cookies; no tokens in `localStorage`.
- All input is validated server-side with Zod; client validation is UX only.
- Login, registration, and Google OAuth initiation are rate-limited.
- Secrets (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_SECRET`, `RAWG_API_KEY`) stay server-side.
- **Google OAuth:** implemented only through Better Auth; state + PKCE; exact redirect URIs per environment; `trustedOrigins` is an allowlist; only verified Google emails are accepted.
- **Account linking:** automatic linking is disabled while email/password accounts are unverified; an existing email produces a safe, non-enumerating message.
- **Open redirects:** `next` and `callbackURL` must be same-origin relative paths; absolute URLs and `//` are rejected.
- Security headers: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and HSTS in production.
- CSP starts in report-only mode, then is enforced.
- Dependencies are audited (`npm audit`, Dependabot).
- External HTML is never rendered; RAWG descriptions are treated as plain text.
- **Admin authorization:** `/admin/*` returns 404 for non-admins; every admin action re-checks the role; the Better Auth admin plugin enforces role checks at its endpoints.
- **Last-admin protection:** the system cannot demote or ban the last active admin; admins cannot demote or ban themselves.
- **Admin audit:** every admin mutation is recorded in an insert-only audit log.
- **Admin content visibility:** hidden games/reviews are excluded from all public queries; admins can see them.
- **Admin data access:** admins can see a user's email in the admin detail page, but never private notes.
- **Rate limiting:** RAWG search/import actions are rate-limited per admin.
- **Admin pages:** `/admin/*` is `noindex` and is not linked from public navigation.
- **No impersonation** in this MVP.

### 8.2 Privacy

- Email is never shown on public profiles.
- Private notes are never sent to public pages.
- Admin email visibility is limited to `/admin/users/[id]`; it is not exposed in public APIs or client bundles.
- Audit metadata contains IDs, actions, reasons, and diffs — never private notes or full review bodies.
- Google profile data is limited to `openid`, `email`, and `profile`; the name, verified email, and image may be stored for display.
- OAuth tokens are handled by Better Auth and never exposed to client JavaScript.
- Analytics does not send PII.
- Account deletion is not available in the MVP; this is documented as a risk.

### 8.3 Performance

- LCP < 2.5s on mobile 4G for catalog and detail pages.
- 24 games per page; never load the entire catalog.
- Database indexes for search, filters, library queries, and audit queries.
- Images use `next/image` with responsive sizes.
- Detail query < 300ms against the local database.
- Admin lists use server-side pagination; no client-side loading of all users/audit rows.

### 8.4 Accessibility

- Target WCAG 2.1 AA.
- Keyboard navigation for dialogs, dropdowns, tabs, forms, and admin tables.
- Explicit form labels and visible focus rings.
- Sufficient contrast in the dark theme.
- `prefers-reduced-motion` is respected.
- Alt text for game covers and screenshots.

### 8.5 SEO

- Game and public profile pages have title, description, and Open Graph metadata.
- Auth, library, settings, and **all `/admin/*` pages** are `noindex`.
- Sitemap and robots.txt in the polish phase; admin routes are excluded.

### 8.6 Reliability

- Clear error states for failed pages.
- Failed mutations do not wipe form data.
- Production database backups (Neon point-in-time recovery).
- No seed data in production except the catalog.
- Audit log writes are part of the same transaction as the admin mutation where possible; if not, a failed audit write fails the action.

### 8.7 Compatibility

- Chrome, Firefox, Safari, and Edge (last two versions).
- Mobile 360px minimum width.
- Dark theme by default; light theme is not in the MVP.

### 8.8 Maintainability

- TypeScript strict mode.
- Business logic in testable services; server actions stay thin.
- Role and ownership checks have automated tests.
- Lint, typecheck, and build must pass before deployment.

---

## 9. Information Architecture

### 9.1 User-Facing Routes

| Route | Access | Purpose |
|---|---|---|
| `/` | Public | Landing, popular games, recent releases |
| `/games` | Public | Browse, search, filter, pagination |
| `/games/[slug]` | Public | Game detail, reviews, library panel |
| `/login` | Guest | Login with email/password or Google |
| `/register` | Guest | Registration with email/password or Google |
| `/library` | Authenticated | Personal library + statistics |
| `/users/[username]` | Public | Public profile, library, reviews, statistics |
| `/settings` | Authenticated | Edit profile, change password, log out |
| `/api/auth/*` | Internal | Better Auth: credentials, Google callback, sessions |

### 9.2 Admin Routes

| Route | Access | Purpose |
|---|---|---|
| `/admin` | Admin | Dashboard and recent audit entries |
| `/admin/games` | Admin | Game list, search, hidden status |
| `/admin/games/import` | Admin | Search RAWG and import one title |
| `/admin/games/[id]` | Admin | Edit metadata, refresh from RAWG, hide/unhide |
| `/admin/users` | Admin | User list and search |
| `/admin/users/[id]` | Admin | User detail, ban/unban, change role |
| `/admin/reviews` | Admin | Review moderation (hide/unhide/delete) |
| `/admin/audit` | Admin | Filterable, read-only audit log |

**Primary navigation:** Home · Games · My Library · Profile · Settings.
**Admin entry:** shown in the user menu only when `role === "admin"`.

---

## 10. Data Model — Product View

```text
User 1 ─── N Session
User 1 ─── N Account       (password + Google provider)
User 1 ─── N LibraryEntry N ─── 1 Game
User 1 ─── N Review       N ─── 1 Game
User 1 ─── N AdminAuditLog (as actor)
Game N ─── N Genre
Game N ─── N Platform
```

| Entity | Key Fields | Notes |
|---|---|---|
| User | username, name, email, emailVerified, bio, image, role, banned, banReason, banExpires | Email is private; username is public and unique; Google users have verified email; password users are unverified in the MVP |
| Account | providerId, providerAccountId, userId, password | Managed by Better Auth; stores the credential record and Google provider link |
| Game | slug, name, description, cover, background, screenshots, releasedAt, metacritic, rawgRating, popularity, isHidden, hiddenAt, hiddenById | Metadata from RAWG; hidden games are excluded from public surfaces |
| Genre / Platform | name, slug | Used for filters |
| LibraryEntry | status, rating, hoursPlayed, notes, isFavorite, startedAt, finishedAt | Unique per user+game; notes are private |
| Review | title, body, containsSpoilers, isHidden, hiddenAt, hiddenById, moderationReason | Unique per user+game; hidden reviews are excluded publicly |
| AdminAuditLog | adminId, action, targetType, targetId, metadata, ipAddress, userAgent, createdAt | Insert-only; no private notes or full review bodies |

**Privacy rules:** `notes`, `email` (except admin detail), and session data must never enter public responses. Admin queries must use explicit `select` and must not expose private notes.

---

## 11. UX Principles

1. **Add a game in at most 3 clicks** from the game detail page.
2. **Statuses must be clear** — explain `Playing`, `Completed`, `On Hold`, `Dropped`, and `Plan to Play` with tooltips/help text.
3. **Never force optional fields** — rating, hours, and dates may stay empty.
4. **Immediate feedback** — toast on success/failure; optimistic updates for status and favorite.
5. **Mobile-first** — most gamers browse from a phone.
6. **Dark theme** — a game-catalog feel that remains readable and accessible.
7. **No dark patterns** — no fake notifications; no forced login to browse the catalog.
8. **User data belongs to the user** — private notes are clearly labeled "Only you can see this".
9. **Admin actions are deliberate** — destructive actions require confirmation and a reason; audit history is visible; no accidental one-click bans or deletions.
10. **Admin speed matters** — server-side search and pagination keep admin lists fast as data grows.

---

## 12. Analytics

Tool: Vercel Analytics or Plausible (choose at deploy). No PII.

| Event | Properties | Purpose |
|---|---|---|
| `sign_up` | method (`password` or `google`) | Activation |
| `login` | method (`password` or `google`) | Retention |
| `auth_failure` | provider, reason_code (no email) | Reliability |
| `search` | query_length, result_count | Catalog quality |
| `game_view` | game_slug, source | Engagement |
| `library_add` | game_slug, status | Activation |
| `library_status_change` | from, to | Engagement |
| `review_publish` | game_slug, has_spoiler | Content |
| `profile_view` | is_owner | Sharing |

**Admin actions are not sent to analytics.** They are recorded in `AdminAuditLog`. Analytics never receives emails, usernames, review bodies, or private notes.

---

## 13. Release Plan

| Version | Content | Phase |
|---|---|---|
| v0.1 — Internal | Foundation, auth (email/password + Google), catalog, RAWG import | Phases 0–2 |
| v0.5 — Beta | Library, reviews, public profile, statistics | Phases 3–4 |
| v0.9 — Admin Core | Roles, dashboard, game/user management, review moderation, audit log | Phase 5 |
| v1.0 — Public MVP | Polish, security hardening, testing, deploy | Phases 6–7 |

**Estimated effort:** 67–87 hours total (MVP 50–64 hours + Admin Core 14–18 hours + Google OAuth 3–5 hours). Add a 20% buffer for learning and debugging.

### Launch Criteria

- [ ] All **Must** requirements are met.
- [ ] Security checklist passes; IDOR tests are green; no `NEXT_PUBLIC_*` secrets.
- [ ] Security headers and CSP are enforced; admin routes are `noindex`.
- [ ] Admin authorization tests pass: a normal user cannot access `/admin` or admin actions.
- [ ] The last-admin guard is tested; admins cannot ban or demote themselves.
- [ ] Every admin mutation produces an audit entry.
- [ ] Hidden games/reviews are excluded from public queries.
- [ ] 500 games are imported and RAWG attribution is visible.
- [ ] `npm run build`, lint, typecheck, and critical tests are green.
- [ ] Lighthouse Accessibility ≥ 90; LCP < 2.5s on mobile.
- [ ] Register → add game → review → public profile works end to end.
- [ ] Email/password and Google sign-in both work; Google users get a unique username; an existing account fails linking safely.
- [ ] Admin can import a game, edit metadata, hide a review, and ban a user.
- [ ] Production database has backups.
- [ ] README documents setup and deployment.

---

## 14. Risks & Assumptions

| Risk | Impact | Mitigation |
|---|---|---|
| RAWG data quality/completeness | Some games are missing or metadata is wrong | Import 500 popular games; admin single-title import and edit; clear attribution |
| RAWG quota (20,000/month) | Import fails midway | Import once, store locally, retry with delay; admin import is rate-limited |
| Google OAuth misconfiguration | Google sign-in fails or loops | Exact redirect URIs per environment; test users; manual smoke test; clear error logging |
| Google account squatting/linking | A user cannot use Google with an email already registered | No automatic linking while emails are unverified; safe message; email verification in phase 2 |
| Google provider outage | Google sign-in unavailable | Email/password remains available; show a safe fallback message |
| Game cover licensing | Copyright issues if published | Use RAWG URLs + attribution; do not claim ownership |
| Scope creep | MVP never ships | Social/forum/recommendations/reports/bulk admin are explicitly out of scope |
| Solo developer time | Estimates slip | Small phases, definition of done per phase, 20% buffer |
| Admin attack surface | Privilege escalation | Role checks at every layer; 404 for non-admins; audit; last-admin guard; 2FA later |
| Admin lockout | No one can administer the app | Last-admin guard; no self-ban/self-demote; bootstrap script documented |
| Accidental destructive action | Data loss | Confirmation dialogs, required reasons, soft hide before hard delete, audit log |
| Hidden content leaks | Hidden games/reviews appear publicly | Centralize public query filters; tests for every public query |
| Admin sees private data | Privacy violation | Explicit select; never include `notes`; email only in admin detail |
| Moderation workload | Spam/abuse stays visible | Admin Core hide/delete; a report queue is phase 2 |
| Bulk import in serverless | Timeout/failed job | Bulk stays in CLI; UI imports one title at a time |
| Admin 2FA absent | Compromised admin account | Strong password + rate limit now; 2FA before broad launch |
| Email verification/password reset absent | Spam accounts, locked-out users | Documented MVP limitation; phase 2 |
| Serverless rate limits | Inconsistent auth limits | Better Auth rate limit; move to shared storage in production |
| Cold starts | Slow pages | Neon connection pooling; monitor Web Vitals |
| Product name not final | Branding changes | Use "GameList" as a working title |

### Assumptions

- Users are willing to create an account to save a library.
- 500 popular games are enough to validate the MVP.
- RAWG data may be used for a non-commercial project with attribution.
- One library per user is enough; multi-list is out of scope.
- A single admin role is enough; granular moderator permissions are not needed yet.

---

## 15. Open Questions

1. Final product name and domain — keep "GameList" or choose another?
2. Final UI language — English for MVP; is Indonesian needed later?
3. Are hours played public or private? MVP: public; per-field privacy is deferred.
4. Are email verification and password reset required before a broad public launch?
5. Deploy now or after all phases are complete?
6. Is CSV export needed for library backups?
7. Can a review be written without a library entry? MVP: yes.
8. Do public profiles need a private mode? MVP: all profiles are public.
9. Should admin 2FA be mandatory before launch, or is it post-launch hardening?
10. Is admin email visibility acceptable, or should it be masked?
11. Should hidden games remain visible to their owners with a badge? MVP: yes.
12. Is permanent review deletion needed, or is soft hide enough for every case?
13. Should Google account linking be added in Settings before email verification exists?
14. Are additional social providers (GitHub, Discord) needed later?
15. Should Google profile images be displayed, or always use initials?
16. Should Google sign-in be the primary CTA on the register page, or equal to email/password?

---

## 16. Appendix

### 16.1 Status Definitions

| Status | Meaning |
|---|---|
| `PLAYING` | Currently playing. |
| `COMPLETED` | Main story finished; 100% achievements are not required. |
| `ON_HOLD` | Paused temporarily, with the intention to continue. |
| `DROPPED` | Abandoned with no intention to continue. |
| `PLAN_TO_PLAY` | Backlog; want to play someday. |

### 16.2 Rating

- Scale 1–10, integer.
- 1 = very bad, 10 = masterpiece.
- Rating is optional; a status can be set without a rating.
- Community rating is the average of user library ratings, not RAWG's rating. The RAWG rating is displayed separately with a clear label.

### 16.3 Roles & Moderation

**Roles**

| Role | Capabilities |
|---|---|
| `user` | Manage their own profile, library, and reviews. |
| `admin` | Everything a user can do, plus the Admin Core console. |

**Moderation actions**

| Action | Effect | Reversible? |
|---|---|---|
| Hide review | Removed from public pages; author sees a badge | Yes (unhide) |
| Delete review | Permanently removed | No |
| Hide game | Removed from catalog/public profiles; owners keep their entry with a badge | Yes (unhide) |
| Ban user | Cannot sign in; sessions revoked; data retained | Yes (unban) |
| Change role | Promote/demote between `user` and `admin` | Yes, except the last admin |

**Admin audit actions:** `game.import`, `game.update`, `game.hide`, `game.unhide`, `user.ban`, `user.unban`, `user.role_change`, `review.hide`, `review.unhide`, `review.delete`.

### 16.4 Authentication Providers

| Provider | Status | Notes |
|---|---|---|
| Email/password | MVP | Username chosen at registration; email unverified in MVP |
| Google | MVP | Verified email; generated unique username; no automatic linking to unverified accounts |
| GitHub/Discord/etc. | Out of scope | Account table is provider-agnostic; add later |

**Google linking policy:** automatic linking is disabled while email/password accounts are unverified. An existing email produces a safe message asking the user to sign in with their password. Manual linking in Settings is phase 2.

### 16.5 References

- MyAnimeList — inspiration for library structure and public profiles.
- RAWG API — game metadata source.
- Better Auth — authentication, Google OAuth, and admin plugin.
- Next.js 16 — framework.
- Prisma 7 — ORM.
- Google Identity — OAuth 2.0 web server flow and consent screen.

### 16.6 Revision History

| Version | Date | Changes |
|---|---|---|
| 1.0 | 29 Nov 2026 | Initial MVP draft |
| 1.1 | 29 Nov 2026 | Added Admin Core; PRD translated to English |
| 1.2 | 29 Nov 2026 | Added Google Sign-In, username provisioning, and account-linking policy |

---

> This document is the source of truth for **what** to build. For **how** to build it, see the implementation plan.
