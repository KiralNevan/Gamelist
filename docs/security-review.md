# Security Review — Backend Gate

**Date:** 29 November 2026
**Scope:** MVP backend + Admin Core + Google sign-in configuration
**Status:** Reviewed; no critical findings. Known deferred items listed below.

---

## 1. Summary

| Check | Result |
|---|---|
| Automated tests | ✅ 92 passed |
| Dependency audit | ✅ 0 vulnerabilities (including the Prisma `effect` override) |
| `NEXT_PUBLIC_*` secrets | ✅ None |
| Secrets in `next.config.ts` `env` | ✅ None |
| Unauthenticated Server Actions | ✅ None; all action files call a guard |
| Unauthenticated API routes | ✅ Only the Better Auth route handler exists |
| IDOR tests | ✅ User B cannot mutate user A's library/review |
| Admin authorization | ✅ Non-admins get 404; actions re-check role |
| Last-admin / self-ban guards | ✅ Blocked and tested |
| Hidden content leakage | ✅ Filtered in public services; tested |
| Private notes / email exposure | ✅ Not selected in public DTOs; tested |
| `dangerouslySetInnerHTML` | ✅ None |
| Proxy matcher | ✅ `/library`, `/settings`, `/admin` |
| Security headers / CSP | ✅ Implemented and verified in production (`F-52`) |

---

## 2. Authentication

- Better Auth database sessions; no JWT in `localStorage`.
- Cookie is httpOnly by Better Auth defaults; Secure in production, SameSite=Lax.
- Email/password registration and login; Google OAuth configured.
- Role and banned fields are forced on user creation:
  - `role = "user"` (admin promoted only via CLI/admin action).
  - `banned = false`.
- Email and username are normalized to lowercase on creation.
- Banned users are rejected at sign-in and by the app guards.
- Session revocation on ban is implemented atomically with the ban update.
- Google account auto-linking is disabled while email/password accounts are unverified.
- Google profile mapping rejects unverified emails.

**Deferred:** email verification, password reset, admin 2FA, and real Google consent smoke (F-02/F-53A).

---

## 3. Authorization

- Page guards: `requireUser()`, `requireAdmin()`.
- Action guards: `requireUserForAction()`, `requireAdminForAction()`.
- Every Server Action re-checks the session; a page-level check is never the only check.
- Ownership-scoped mutations use `id + userId`; count 0 means not found.
- Admin actions are separate from public actions and audit every mutation.
- Last active admin cannot be banned/demoted; admins cannot ban/demote themselves.
- Admin routes are expected to return 404 to non-admins.

Files audited:

```text
lib/actions/library.ts        → requireUserForAction
lib/actions/reviews.ts        → requireUserForAction
lib/actions/admin/games.ts    → requireAdminForAction
lib/actions/admin/users.ts    → requireAdminForAction
lib/actions/admin/reviews.ts  → requireAdminForAction
```

---

## 4. Route Handlers and Proxy

- Only route handler: `app/api/auth/[...all]/route.ts` (Better Auth, intentionally public).
- `proxy.ts` matcher:
  - `/library/:path*`
  - `/settings/:path*`
  - `/admin/:path*`
- Proxy redirects guests, and for `/admin` it checks the database session role
  and returns an HTTP 404 for signed-in non-admins. Pages and actions still
  perform the authoritative checks with `requireAdmin()` /
  `requireAdminForAction()`.

No other `/api/*` routes exist. Future routes must add auth, validation, rate limiting, and audit where applicable.

---

## 5. Secrets and Dependencies

- `.env` and `.env.test` are gitignored.
- No `NEXT_PUBLIC_*` variables exist in the repository.
- `next.config.ts` has no `env` block; secrets cannot be bundled through it.
- Server-only values: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_SECRET`, `RAWG_API_KEY`.
- `GOOGLE_CLIENT_ID` is public by nature but configured server-side.
- `npm audit` is clean. `effect@3.22.5` overrides the vulnerable transitive version pinned by Prisma; do not run `npm audit fix --force`.

---

## 6. Injection / XSS / CSRF

- Prisma parameterizes queries.
- The only raw SQL is the advisory lock (`SELECT pg_advisory_xact_lock(424242)`), a tagged template with no user input.
- React escapes output. No `dangerouslySetInnerHTML`.
- RAWG descriptions are stored/displayed as plain text.
- Server Actions use built-in origin checks.
- Better Auth handles OAuth state/PKCE and auth endpoint CSRF.
- `next`, `callbackURL`, and future redirects must remain same-origin relative paths.

---

## 7. Privacy and Hidden Content

- Public profile select excludes email, role, banned, and session data.
- Public library excludes notes and hidden games.
- Public reviews exclude hidden reviews and reviews on hidden games.
- Owner queries may include their hidden review (with a badge); admin queries may include hidden content.
- Admin user detail may show email; admin list does not.
- Admin never sees private notes.
- Audit metadata contains IDs, actions, reasons, and usernames; not notes or review bodies.
- Analytics (when added) must not send PII.

---

## 8. Rate Limiting

- Better Auth rate limiting protects auth endpoints.
- Admin RAWG search/import/refresh are rate-limited per admin.
- Current limiter is in-memory. In serverless production, replace it with a shared store (Redis/Upstash) or accept per-instance limits as a documented limitation.
- Review/library custom limits are not enabled yet; monitor abuse before adding.

---

## 9. Audit Coverage

Tested actions:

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

- Audit log is insert-only in the app.
- Mutation + audit run in the same transaction.
- Last-admin protection uses an advisory lock to avoid concurrent demotions.

---

## 10. Known Deferred Items

| Item | Status | Target |
|---|---|---|
| Security headers + CSP | Implemented; CSP is production-only so Turbopack HMR works in development | F-52 |
| Shared-store rate limiting | In-memory only | Production hardening |
| Email verification | Disabled | Phase 2 |
| Password reset | Not implemented | Phase 2 |
| Admin 2FA | Not implemented | Post-MVP |
| Real Google OAuth consent | Manual smoke pending | F-02 / F-53A |
| Avatar upload | Not implemented | Phase 2 |
| Permanent user deletion | Not implemented | Phase 2 |

---

## 11. Commands / Evidence

```powershell
npm run test        # 92 passed
npm run typecheck   # pass
npm run lint        # pass
npm run build       # pass
npm audit           # 0 vulnerabilities
```

Manual checks:

- `NEXT_PUBLIC_`/`dangerouslySetInnerHTML` grep → no matches.
- Server Action grep → every `"use server"` file imports a guard.
- API route scan → only `app/api/auth/[...all]/route.ts`.
- `.env` git check → ignored.
- `proxy.ts` matcher → library, settings, admin.

---

## 12. Recommendation

**Backend Gate: PASS with known deferred items.** No critical or high-severity findings remain in the implemented backend. Proceed to frontend only after the user signs off on the deferred list.
