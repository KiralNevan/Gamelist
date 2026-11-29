# Backend Contracts — GameList

**Date:** 29 November 2026
**Audience:** frontend implementation
**Sources of truth:** `docs/PRD.md`, `docs/backend.md`, `docs/architecture.md`

---

## 1. Auth

- Better Auth endpoints: `/api/auth/[...all]`.
- Session cookie: httpOnly, database-backed, managed by Better Auth.
- Frontend uses `authClient` (to be created in `lib/auth-client.ts`), not `localStorage` tokens.
- Page guards redirect; action guards return typed errors.

Demo accounts (development only):

| Email | Password | Role |
|---|---|---|
| `demo@gamelist.test` | `DemoPassword123!` | user |
| `admin@gamelist.test` | `AdminPassword123!` | admin |

Seed creates these accounts and a small demo library/reviews if the catalog has games.

---

## 2. Error Shape

Server Actions return:

```ts
type ActionResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      error: {
        code:
          | "VALIDATION_ERROR"
          | "UNAUTHENTICATED"
          | "FORBIDDEN"
          | "NOT_FOUND"
          | "CONFLICT"
          | "RATE_LIMITED"
          | "EXTERNAL_SERVICE_ERROR"
          | "INTERNAL_ERROR";
        message: string;
        fieldErrors?: Record<string, string[]>;
      };
    };
```

- `VALIDATION_ERROR` → show field errors inline.
- `UNAUTHENTICATED` → redirect to login.
- `NOT_FOUND` → 404/empty state; admin non-admins also receive this.
- `CONFLICT` → duplicate username/review, last-admin, self-ban.
- `RATE_LIMITED` → toast with retry hint.
- `EXTERNAL_SERVICE_ERROR` → RAWG unavailable.
- `INTERNAL_ERROR` → generic toast.

---

## 3. Read Services

### Catalog

| Function | Auth | Input | Returns |
|---|---|---|---|
| `listGames(query)` | Public | `q`, `genre`, `platform`, `sort`, `page` (validated) | `{ items, page, pageSize, total, totalPages }` |
| `getGameBySlug(slug)` | Public | slug | Game detail + community rating/count + public review count, or `null` |
| `listFilterOptions()` | Public | — | `{ genres, platforms }` |

Sort values: `popular`, `rawg_rating`, `newest`, `name`.
Page size: 24. Hidden games excluded.

### Library (owner)

| Function | Auth | Returns |
|---|---|---|
| `getUserLibrary(userId, { status?, q?, page? })` | Owner | Paginated entries including **private notes** |
| `getLibraryEntry(userId, gameId)` | Owner | Entry or `null` |
| `upsertLibraryEntry(userId, input)` | Owner | Plain entry |
| `deleteLibraryEntry(userId, entryId)` | Owner | `{ gameSlug }` |
| `toggleFavorite(userId, entryId)` | Owner | Plain entry |

`hoursPlayed` is a number or `null`; dates are `YYYY-MM-DD`; timestamps are ISO strings.

### Reviews

| Function | Auth | Returns |
|---|---|---|
| `getGameReviews(gameId, { page? })` | Public | Public reviews; 10/page; author rating included |
| `getUserReviews(userId, viewerId, { page? })` | Public/owner | Owner sees hidden reviews; others do not; hidden-game reviews excluded |
| `getReviewForGame(userId, gameId)` | Owner | Own review (including hidden) or `null` |
| `createReview(userId, input)` | Owner | Review |
| `updateReview(userId, reviewId, input)` | Owner | Review |
| `deleteReview(userId, reviewId)` | Owner | `{ gameSlug }` |

Review body: 20–5000 chars. Title ≤ 120 chars. One review per user+game.

### Stats and profiles

| Function | Auth | Returns |
|---|---|---|
| `getUserStats(userId, { now? })` | Public-safe | Counts, hours, average, distribution, top genres, completed this year, favorites |
| `getPublicProfile(username)` | Public | `id`, username, name, bio, image, createdAt; no email/role/banned |
| `getPublicLibrary(userId, { page? })` | Public | Status, rating, hours, favorite, game summary; no notes; hidden games excluded |
| `getPublicReviews(userId, viewerId, { page? })` | Public/owner | Public reviews; owner hidden visibility |

### Admin

| Function | Auth | Returns |
|---|---|---|
| `listAdminGames({ q?, page? })` | Admin | Games with counts and hidden state |
| `getAdminGame(id)` | Admin | Full admin detail + counts |
| `searchRawgGames(query)` | Admin | Up to 5 RAWG results |
| `importRawgGame(adminId, rawgId)` | Admin | Imported game detail; audited |
| `updateAdminGame(adminId, id, input)` | Admin | Updated detail; audited |
| `refreshGameFromRawg(adminId, id)` | Admin | Refreshed detail; audited |
| `setAdminGameHidden(adminId, id, hidden, reason?)` | Admin | Detail; audited |
| `listAdminUsers({ q?, page? })` | Admin | Users; **no email** |
| `getAdminUser(id)` | Admin | User detail; **email included**; no notes |
| `banAdminUser(adminId, userId, { reason, durationDays? })` | Admin | User; sessions revoked; audited |
| `unbanAdminUser(adminId, userId)` | Admin | User; audited |
| `changeAdminUserRole(adminId, userId, role)` | Admin | User; last-admin/self guards; audited |
| `listAdminReviews({ q?, hidden?, page? })` | Admin | Reviews including hidden |
| `hideAdminReview(adminId, reviewId, reason)` | Admin | `{ gameSlug, authorUsername }`; audited |
| `unhideAdminReview(adminId, reviewId)` | Admin | `{ gameSlug, authorUsername }`; audited |
| `deleteAdminReview(adminId, reviewId)` | Admin | `{ gameSlug, authorUsername }`; audited |
| `listAuditLogs({ page?, action?, targetType? })` | Admin | Paginated, read-only audit rows |

Admin pages and actions must call `requireAdmin()` / `requireAdminForAction()`.

---

## 4. Server Actions

### Library

| Action | Input |
|---|---|
| `saveLibraryEntry(input)` | `{ gameId, status, rating?, hoursPlayed?, notes?, isFavorite?, startedAt?, finishedAt? }` |
| `deleteLibraryEntry(entryId)` | entry id |
| `toggleFavorite(entryId)` | entry id |

### Reviews

| Action | Input |
|---|---|
| `createReview(input)` | `{ gameId, title?, body, containsSpoilers? }` |
| `updateReview(reviewId, input)` | `{ title?, body, containsSpoilers? }` |
| `deleteReview(reviewId)` | review id |

### Admin games

| Action | Input |
|---|---|
| `searchAdminRawgGames(input)` | `{ query }` |
| `importAdminRawgGame(input)` | `{ rawgId }` |
| `updateAdminGame(input)` | `{ gameId, name?, description?, coverUrl?, backgroundUrl?, releasedAt?, metacritic? }` |
| `hideAdminGame(input)` | `{ gameId, reason }` |
| `unhideAdminGame(input)` | `{ gameId }` |
| `refreshAdminGame(input)` | `{ gameId }` |

### Admin users

| Action | Input |
|---|---|
| `banAdminUser(input)` | `{ userId, reason, durationDays? }` |
| `unbanAdminUser(input)` | `{ userId }` |
| `changeAdminUserRole(input)` | `{ userId, role: "user" \| "admin" }` |

### Admin reviews

| Action | Input |
|---|---|
| `hideAdminReview(input)` | `{ reviewId, reason }` |
| `unhideAdminReview(input)` | `{ reviewId }` |
| `deleteAdminReview(input)` | `{ reviewId }` |

---

## 5. Frontend Notes

- Catalog filters use URL search params; **rating sort means RAWG rating**, not community rating.
- Do **not** display notes from public profile/library DTOs; they are absent by design.
- Do not display email outside admin user detail.
- Hidden review owner view should show a “Hidden by moderator” badge.
- Admin actions need confirmation dialogs; review delete is permanent.
- Use `toast` for `ActionResult` errors; map `fieldErrors` to forms.
- Public pages can be server-rendered; library/settings/admin dynamic.
- All mutations must go through the provided Server Actions; do not add client-side ownership checks as security.

---

## 6. Commands

```powershell
npm run db:up
npm run db:migrate
npm run import:rawg -- --popular=500
npx prisma db seed
npm run make:admin -- --email=you@example.com
npm run test
npm run build
```

---

## 7. Known Limitations

- Email verification/password reset not implemented.
- Google consent smoke is manual (F-02/F-53A).
- Admin rate limit is in-memory; production needs shared storage.
- Security headers/CSP are frontend Phase 14.
- No reports, bulk admin import, impersonation, or user deletion.
- Demo seed requires a catalog import before entries/reviews are created.
