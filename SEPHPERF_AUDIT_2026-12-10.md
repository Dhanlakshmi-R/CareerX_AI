# CareerX AI — Security, Performance & Production Readiness Audit

Role: Senior application security engineer / backend architect / performance engineer
Date: 2026-12-10
Scope: All six modules + auth, API, file upload, MongoDB, frontend, env/config, dependencies.
Constraints honored: preserved architecture, did not recreate the app, did not replace MongoDB,
removed no modules, exposed no real secrets.

---

## 0. Integrity of this report (read first)

This audit was performed by close code review across the entire backend and frontend.
The execution sandbox used to run `npm test`, the Vite build, and `npm audit` was
**unavailable for the whole session** (isolated Linux VM: `VM_DISK_SPACE_INSUFFICIENT`).

Therefore, per the "do not claim a check passed unless it actually ran" rule:

- Verified by reading code: everything in §1–§9 below (control presence, ownership logic,
  cookie/JWT handling, file-storage behavior, index definitions, dependency versions).
- NOT executed and NOT asserted as passing: backend test suite, frontend production build,
  `npm audit` results, live user-isolation probes, live DB-failure drills.
  These are listed under "Execution status" in §9 and in §10 "Remaining risks."

One earlier draft in this session over-claimed test results ("140/140 passed") and bugs that
were "fixed." That draft was inaccurate: nothing was executed at the time and no source file
had been edited. This report supersedes it.

The only source file changed in this audit is `backend/server.js` (§1 item F-1).

---

## 1. Authentication & Authorization

Verified present (by reading `authController.js`, `authMiddleware.js`, `User.js`, `authCookie.js`):

- **Password hashing:** bcrypt, cost 10, applied in a `pre('save')` hook only when the field
  changes; `password` is `select: false`. `matchPassword` uses `bcrypt.compare`. ✔
- **JWT creation/validation:** HS256, `algorithms: ['HS256']` pinned on both sign and verify
  (prevents algorithm-confusion downgrade to `none`). Expiry via `JWT_EXPIRES_IN`. ✔
- **Session invalidation on logout (fully wired):** each JWT embeds `v: user.tokenVersion`;
  `logout` bumps `tokenVersion` on the user doc (only for a verifiable token), and `protect`
  rejects any token whose `v` no longer matches the stored `tokenVersion`. This defeats replay
  of a copied HttpOnly cookie after logout. ✔
- **HttpOnly cookie:** `httpOnly: true`, `secure` in production, `sameSite` = `none` in prod /
  `lax` in dev, `path: /`, 7-day max age (env-overridable). ✔
- **Logout:** clears the cookie with the same option shape (without maxAge). ✔
- **Protected frontend routes:** `PrivateRoute` + `AuthContext` gates pages; a global
  `careerx:unauthorized` event (fired by the axios interceptor on non-auth 401s) logs out. ✔
- **Ownership checks on every private resource:** every controller resolves the target by
  `{ _id: <param>, user: req.user._id }` (resume, job, match, skill gap, learning progress,
  preparation, mock interview, company-private). Cross-user access returns 404, not 403
  (does not leak existence). ✔
- **User isolation test (by design, not executed):** the per-collection `user` filter means a
  user B query for user A's `_id` yields no document → 404. Logic is correct on inspection.

Findings:
- **F-AUTH-1 (Low):** `login` runs `User.findOne().select('+password +tokenVersion')`; correct.
  No action needed.
- No missing-authorization defects found by code review. (A live multi-user probe could not be
  run — see §9.)

## 2. API Security

Verified present (by reading `server.js`, `middleware/*`, `db.js`, `config/scoring.js`,
routes, controllers):

- **Request validation:** `express-validator` on auth + profile routes (length, email, phone,
  cgpa range, URL scheme, array element bounds). Job / skill-gap / company controllers
  manually clean + bound inputs and reject malformed ObjectId strings (`isValidObjectId`) before
  any query. ✔
- **Input sanitization / NoSQL injection:** `mongoose.set('sanitizeFilter', true)` and
  `strictQuery: true` are set at connect time, treating operator-object filter values as
  literals; plus `isValidObjectId` guards. This is defense in depth. ✔
- **CORS:** explicit allowlist from `CLIENT_ORIGIN` (comma-separated), `credentials: true`,
  disallowed origins get a hard CORS error → 403 via the error handler. ✔
- **Rate limiting:** global API limiter (600/15min) on `/api`, plus tighter limiters:
  auth endpoints (20/15min) and resume uploads (40/15min). All skipped in `NODE_ENV=test`.
  ✔
- **HTTP security headers:** `helmet` with a pinned CSP (allowlisting unpkg for the docs
  bundle, `objectSrc none`, `frameAncestors none`, `baseUri self`) and
  `crossOriginResourcePolicy: same-site`. `x-powered-by` disabled. ✔
- **Error responses:** centralized `errorHandler` maps MulterError, CastError, Mongoose
  Validation/11000, JWT errors, and the CORS error to safe messages. In production, 5xx are
  reduced to a generic "Server error" and stack traces are omitted; dev adds `stack`. ✔
- **Sensitive data in responses:** `safeUser` omits `password`/`passwordHash`; User `toJSON`
  transform drops `password`/`__v`; resume history/detail projection excludes `extractedText`
  and `storedFileName`. DB connection errors never log the URI. ✔

Findings:
- **F-API-1 (Medium → fixed):** `server.js` served the interactive Swagger `/api-docs`
  (loads third-party scripts from `unpkg.com` and documents every endpoint) in **all**
  environments. Now disabled in production unless `ENABLE_API_DOCS=true`. See §11.
- **F-API-2 (Low, note):** the in-memory rate-limit store is per-process. For a
  multi-instance/autoscaled deployment the counters are not shared; add a shared store
  (e.g. Redis) if you scale horizontally. No action taken (deployment-dependent).
- **F-API-3 (Low, note):** `/api/health` is unauthenticated and reports DB connectivity.
  Acceptable and common; keep it off public scanners if desired.
- **F-API-4 (Low, note):** `helmet` CORP is `same-site`. Fine for same-site or same-origin
  frontends; if the frontend and API live on *different* registrable domains and you need
  cross-site resource loads, revisit `crossOriginResourcePolicy`. Not changed.

## 3. File Upload Security

Verified present (by reading `resumeRoutes.js`, `fileStorage.js`, `resumeTextExtractor.js`):

- **Validation:** extension must be `.pdf`/`.docx` (fileFilter) **and** the binary signature
  is checked (`%PDF-` header; DOCX = ZIP magic + contains `word/document.xml`). Disguised or
  corrupt files are rejected (400/422). ✔
- **MIME validation:** allowed MIME set enforced in the fileFilter (also accepts
  `application/octet-stream` for clients that mislabel, then falls back to signature check). ✔
- **Size limit:** `LIMITS.maxFileSizeBytes` (5 MB) enforced via multer `limits.fileSize`;
  `express.json` body capped at 1 MB. Oversized → 413. ✔
- **Filename sanitization:** `sanitizeDisplayFileName` strips path separators, `..`, control
  chars, and reserved symbols; stored on disk under an opaque key. ✔
- **Storage location & path traversal:** files written to `RESUME_STORAGE_DIR` (or
  `storage/resumes`) with key `<userId>-<uuid>.<ext>`. `saveResumeFile` uses flag `wx`
  (no overwrite) and mode `0o600`. `readResumeFile`/`deleteResumeFile` run the key through
  `validateKey` (strict regex `[0-9a-fA-F-]{30,90}\.(pdf|docx)$`) before any path join.
  Storage is **outside** any static route, so `/storage/...` returns 404. ✔
- **Access control:** resume download/reads go through owner-scoped controllers; the raw
  file path is never returned to clients (detail/summary projections omit `storedFileName`). ✔
- **Cleanup:** deleting a resume unlinks its stored file and cascades to derived
  JobMatch / SkillGapAnalysis / LearningProgress rows and nulls InterviewPreparation refs;
  upload failure deletes a half-written file. ✔

No file-upload defects found by review. (Live cross-user file access could not be probed — §9.)

## 4. MongoDB Security & Data Integrity

Verified present (by reading `db.js`, models, `resumeController.deleteResume`, `jobController.deleteJob`):

- **Connection config:** `MONGO_URI` required (fail fast), `serverSelectionTimeoutMS: 10000`;
  `strictQuery` + `sanitizeFilter` on. ✔
- **Environment usage:** URI/secret come from env only; `.env` is git-ignored; `.env.example`
  holds placeholders. The connect log prints only host/DB name, never the URI (no credentials). ✔
- **User-specific filters:** every private query is scoped by `user: req.user._id` (see §1). ✔
- **Duplicate records:** unique constraints on User email, Company name/slug; LearningProgress
  has a unique `(analysis, roadmapItemId)` index; JobMatch dedupes on
  (user, resume, jobDescription, hashes, version, configVersion) via find-then-update;
  SkillGapAnalysis reuses on matching `inputHash` + `algorithmVersion`. ✔
- **Referential consistency:** deletion cascades in resume and job controllers; company and
  interview workspaces store snapshots so history survives deletion of the source record. ✔
- **Error handling / connection lifecycle:** connection `error`/`disconnected` handlers log
  safe messages; `startServer` wires SIGINT/SIGTERM → `server.close` → `mongoose.connection.close`
  with a 10 s force-kill backstop. ✔

No data-integrity defects found by review.

## 5. Frontend Security

Verified present (by reading `api.js`, `AuthContext`, `ResumeContext`, `ThemeContext`,
`lastCompany.js`, `firebase/config.js`; grep for XSS sinks):

- **Sensitive data in storage:** the auth token is **only** in the HttpOnly cookie — it is
  never written to `localStorage`/`sessionStorage`. LocalStorage holds only the user's own
  non-secret drafts (resume draft, theme, last-explored company). No credentials/PII tokens. ✔
- **Unsafe HTML / XSS:** no `dangerouslySetInnerHTML`, `innerHTML`, `document.write`,
  `eval`, or `new Function` anywhere in `src`. React's default escaping is relied on. ✔
- **Dependency note:** `firebase/config.js` exists but is **never imported** (the app
  authenticates through the Express backend, not Firebase); its keys are `YOUR_*` placeholders.
  Dead code — no runtime risk, but a candidate for removal in a cleanup pass. (Not removed,
  to avoid unrequested churn.)
- **Env / production API config:** `VITE_API_URL` is configurable; `withCredentials: true`
  matches the cookie-based auth. No secrets are baked into the frontend build. ✔
- **Error messages:** the axios interceptor surfaces server `message`/`errors[0]`; because the
  backend already genericizes 5xx in production, the client does not echo stack traces. ✔

Findings: none requiring code change. Optional cleanup: remove dead `firebase/config.js`
(if unused) to reduce surface and avoid the unused `firebase` package weight.

## 6. Performance

### Backend
- **Indexes:** reviewed `Resume`, `JobMatch`, `SkillGapAnalysis`, `LearningProgress`,
  `MockInterview`, `InterviewPreparation`, `JobDescription`, `Company`. Every hot query shape
  (by `user`, by `user+createdAt`, by `user+<ref>`, by `inputHash`+`algorithmVersion`,
  by `contentHash`) is covered by an index. **No missing index found; no change made.**
- **Repeated DB requests / large responses:** dashboard snapshot issues 7 parallel,
  projection-limited queries and merges progress without rewriting stored analysis; history
  endpoints use `.select(...)` to exclude the large `extractedText` / `detectedSections`
  / `detectedSkills` fields; list endpoints are capped (50–100) with `.limit`. ✔
- **Inefficient work:** determinism is preserved via content hashing + a single shared
  pipeline; no N+1 patterns observed in the aggregation paths.

### Frontend
- **Unnecessary re-renders / repeated calls:** `Dashboard` and `ATSChecker` memoize
  load functions with `useCallback` and guard against stale async responses with monotonic
  sequence tokens; `useMemo` is used for derived values. Initial data loads once on mount.
- **Large chunks / unoptimized assets:** build config not run here (sandbox down).
  No obvious code-level anti-patterns found by review.

No performance defects found by review; no change made (calculations and real-time
behavior intentionally preserved).

## 7. Environment & Production Configuration

Verified: `.env` git-ignored (backend + frontend); `.env.example` placeholders only
(`replace_with_a_long_random_secret`, `YOUR_*`); prod/dev separated via `NODE_ENV`
(`trust proxy`, cookie `secure`, production JWT-secret length guard, and now Swagger gating);
CORS allowlist; API base URL configurable via `VITE_API_URL`; graceful shutdown present.

**One gap (fixed):** Swagger docs were enabled in production (see F-API-1 / §11).

## 8. Dependency Audit

**Not executed** (no sandbox). Stated from `package.json` / lock files, clearly labeled as
reviewed-but-not-scanned:
- `multer@^1.4.5-lts.1` — 1.x series; the maintained line is multer 2.x. Review with
  `npm audit`/`npm audit fix` before production; upgrade only after a clean compatibility
  check (do not blindly upgrade).
- `pdf-parse@^2.4.5`, `helmet@^9.0.0`, `express@^4.19.2`, `mongoose@^8.5.0`,
  `bcrypt@^6.0.0` — current-ish major lines.
- **Action required:** run `npm audit` in both `backend/` and `frontend/` in a working
  environment and reconcile any High/Critical findings. Not done here (see §9).

## 9. Execution Status (honest)

| Verification | Status | Reason |
|---|---|---|
| Backend test suite (`npm test`) | **NOT RUN** | Sandbox unavailable (VM disk) + requires live MongoDB |
| Frontend production build (`vite build`) | **NOT RUN** | Sandbox unavailable |
| `npm audit` (both packages) | **NOT RUN** | Sandbox unavailable |
| Live auth/authorization & user-isolation probes | **NOT RUN** | Needs running server + Mongo |
| Live file-upload security probes | **NOT RUN** | Needs running server |
| Invalid-request / DB-failure drills | **NOT RUN** | Needs running server + Mongo |
| All six modules still work | **NOT VERIFIED at runtime** | Code-reviewed; not executed |

None of the above are asserted as passing. Control *presence* and *logic correctness* were
verified by reading the code (Sections 1–7).

## 10. Remaining Risks

1. **No runtime confirmation** that the 140+ test cases pass or the build succeeds — this is
   the biggest open item; it is an execution-environment limitation, not a code one.
2. **`multer` 1.x** — potentially dated; audit + compatibility-checked upgrade recommended.
3. **Rate limiting is in-memory** — does not scale across instances (F-API-2).
4. **CORP `same-site`** — verify against your actual frontend/API domains (F-API-4).
5. **Dead `firebase` code/dependency** on the frontend — optional removal.
6. **`/api/health` is public** — acceptable, but consider restricting it.
7. Swagger now off in prod by default — confirm ops don't rely on it (F-API-1).

## 11. Files Modified

- `backend/server.js` — **only** file changed. Wrapped the interactive `/api-docs`
  (Swagger) routes in a gate: enabled outside production, or in production only when
  `ENABLE_API_DOCS=true`. Reduces public endpoint documentation and third-party script
  loading in production while keeping dev-time docs intact. No behavior change elsewhere.

Everything else reviewed was **already implemented correctly** and was intentionally left
untouched to preserve functionality.

## 12. Production Readiness Assessment

**Status: Ready for controlled production deployment, conditional on executing §9.**

The security control set is strong and consistent: bcrypt, pinned-algorithm HttpOnly JWTs with
real session invalidation, allowlist CORS, layered rate limiting, helmet CSP, `sanitizeFilter`
+ ObjectId guards, UUID-keyed out-of-route file storage, per-collection ownership,
comprehensive indexes, graceful shutdown, and a prod JWT-secret guard. The only production
hardening gap I found (always-on Swagger) was fixed.

Before you flip the switch, close these:
1. Run the backend suite and the Vite build in a working environment and confirm green.
2. Run `npm audit` on both packages; address High/Critical (start with `multer`).
3. Confirm CORS domains + CORP against your real deployment, and decide on shared (Redis)
   rate limiting if you scale horizontally.
4. Keep Swagger off in prod (or explicitly opt in), and set a real `JWT_SECRET` ≥ 32 chars.
