# Progress log

## Phase 0: Foundation (2026-11-09)

### Built
- Next.js 16.4.5 (App Router, TypeScript strict, `src/`, Tailwind CSS 4, ESLint, React Compiler) scaffolded with create-next-app.
- Packages installed at exact versions:
  - runtime: `@supabase/supabase-js` 2.119.0, `@supabase/ssr` 0.12.7, `zod` 4.6.7, `jose` 6.2.16, `resend` 6.37.0, `@react-email/components` 1.0.12, `pdf-lib` 1.17.1, `qrcode` 1.5.4, `jsbarcode` 3.12.3, `server-only` 0.0.1
  - dev: `vitest` 4.1.12, `tsx` 4.23.15, `dotenv` 18.0.10, `supabase` CLI 3.0.0, `@types/qrcode` 1.5.6
- Supabase SSR clients, following the official guide (`with-supabase` template):
  - `src/lib/supabase/client.ts`: browser client (auth UI only).
  - `src/lib/supabase/server.ts`: user-session server client (`server-only`).
  - `src/lib/supabase/proxy.ts`: `updateSession()`. It refreshes the session with `getClaims()`, forwards the cache headers (`Cache-Control`, `Expires`, `Pragma`) that `@supabase/ssr` sends with auth cookies, and redirects unauthenticated `/staff/*` requests to `/login?next=…`. If the Supabase env vars are missing, `/staff/*` fails closed.
  - `src/proxy.ts`: Next.js 16 proxy (exports `proxy`). Its matcher excludes static assets.
  - `src/lib/supabase/admin.ts`: secret-key client (`server-only`, `persistSession: false`, `autoRefreshToken: false`).
- `.env.example` lists every variable from SPEC §16. `.gitignore` ignores `.env*` but keeps `.env.example`.
- `vercel.json`: region `sin1` only. The cron job is added in Phase 7.
- `next.config.ts`: the security headers from SPEC §7.6 on every route, plus `poweredByHeader: false`.
- Root layout:
  - Inter + Noto Sans Bengali (`next/font/google`).
  - Calm teal/slate palette as Tailwind `@theme` tokens; every text pair is ≥ 4.5:1.
  - Visible `:focus-visible` ring and a skip-to-content link.
  - Persistent `<DemoBanner/>`.
  - `<html lang>` set from the `lang` cookie.
- i18n:
  - `src/lib/i18n/{en,bn}.json`.
  - `index.ts`: pure `t()`, `isLang()` and `normaliseLang()`.
  - `server.ts`: `getLang()` cookie reader.
  - `actions.ts`: `setLanguage` Server Action with zod validation.
  - `<LanguageToggle/>`: a plain form, so it works without JavaScript.
- Pages:
  - `/`: landing page with Staff login and Patient portal buttons and a privacy link.
  - Placeholders for `/login`, `/portal` and `/privacy`.
- Scripts and tests:
  - `package.json` scripts: `typecheck`, `test`, `seed`, `test:rls`, `db:types`.
  - `scripts/seed.ts` is a stub that refuses to run unless `DEMO_MODE=true`. `scripts/test-rls.ts` is a stub.
  - `vitest.config.ts` adds the `@/` alias and maps `server-only` to `tests/stubs/server-only.ts`.
  - `tests/i18n.test.ts`: dictionary key parity and `t()`.

### How to test manually
1. `npm run dev`, then open http://localhost:3000.
2. The landing page shows the demo banner, the app name, two large buttons and a privacy link.
3. Click **বাংলা**. All text switches to Bangla, and `<html lang="bn">` (check in DevTools). Click **English** to switch back.
4. Press Tab once. The "Skip to main content" link appears. Every control has a visible focus ring.
5. Open `/staff` with no session. You are redirected to `/login?next=/staff`.
6. `/login`, `/portal` and `/privacy` load without login.
7. In DevTools → Network, the response headers include CSP `frame-ancestors 'none'`, `X-Content-Type-Options`, `Referrer-Policy` and `Permissions-Policy`.
8. In DevTools device mode at 360 px width, nothing scrolls horizontally.

### Decisions
- **Cache Components is off.** create-next-app 16.4 enables `cacheComponents` and `partialPrefetching` by default. With them on, every `cookies()` read (Supabase session, `lang`) must sit behind `<Suspense>`, which conflicts with setting `<html lang>` from a cookie. Almost every page here is per-user. This can be revisited before Next.js 17, where the docs say Cache Components becomes the default.

### Repository layout
- The app lives in the `Meridian-Records-Portal/` folder of the repository. Run all npm commands from that folder, and set Vercel's **Root Directory** to `Meridian-Records-Portal`.

### Known issues
- `npm audit` reports 4 low-severity advisories in `deepmerge`, pulled in through `@react-email/components` → `@react-email/render` → `html-to-text`. No fix is available without a breaking change. Low risk: it only renders our own templates.
- The first Vercel deploy needs the student's accounts (GitHub + Vercel). See the Phase 0 handover notes.

## Phase 1: Database (2026-11-09)

### Built
- Supabase project `meridian-records-portal`, region Singapore (`ap-southeast-1`), ref `gjceaigrkihncalsdtdh` (moved to a new Supabase account on 2026-12-11, after the old free project was paused; migrations re-applied and data re-seeded). `supabase/config.toml` from `supabase init`. Linked, and the migrations below were applied with `supabase db push --remote`.
- Migrations in `supabase/migrations/`:
  - `20261109100000_schema.sql`: the `private` schema and all 16 tables from SPEC §6.
    - Check constraints for roles, statuses, channels, languages, sex, the Bangladeshi phone format, the Latin-only `full_name` and the verify-code format.
    - Sequences + BEFORE INSERT triggers for `patient_code` (`MD-YYYY-00000`) and `order_no` (`ORD-YYYY-000000`). The year is taken in Asia/Dhaka.
    - Indexes.
  - `20261109100100_rls.sql`:
    - `private.staff_role()`, `staff_branch()` and `is_staff()` (security definer, `search_path = ''`).
    - Explicit grants. `anon` has no table, sequence or function access.
    - RLS on every table, with policies following the SPEC §4 matrix.
  - `20261109100200_order_workflow.sql`:
    - Order status trigger (SECURITY INVOKER) with the "two kinds of caller" rule.
    - Guards on results, reports and kb_articles.
    - `create_order`, `release_order` and `amend_report` (all SECURITY INVOKER).
  - `20261109100300_audit.sql`:
    - `private.audit_row_change()` on the 8 tables listed in SPEC §7.3. It records changed column names only, plus status old→new.
    - `public.log_event()`, which accepts only the 4 staff read actions.
    - `audit_log` is append-only. A trigger refuses UPDATE/DELETE/TRUNCATE for every role, including the secret key.
  - `20261109100400_settings_mfa_storage.sql`: the `app_settings` row, restrictive aal2 policies on `audit_log` and `notifications`, and the private `reports` bucket (PDF only, 5 MB).
- `src/lib/database.types.ts` generated. The `db:types` script now uses `--remote`, because `--linked` is deprecated in Supabase CLI 3.

### Access matrix (default deny; `anon` has nothing)
| Table | select | insert | update | delete |
|---|---|---|---|---|
| branches, test_catalog, test_analytes, staff_profiles | all staff | – | – | – |
| patients | all staff | receptionist, own branch | receptionist, own-branch patients (code/branch/consent immutable) | – |
| orders | all staff | receptionist, own branch, `registered` | collector / lab / pathologist (transitions policed by trigger) | – |
| order_items | all staff | receptionist, only inside `create_order` | – | – |
| invoices | receptionist, manager | receptionist, only inside `create_order` | – | – |
| results | lab_technician, pathologist | lab_technician, order `in_lab` | lab_technician, order `in_lab` (correction needs reason) | – |
| reports | lab_technician, pathologist, manager | pathologist (`release_order` / `amend_report`) | pathologist, only released→superseded | – |
| kb_articles | staff: published; manager: all | manager | manager (version auto-increments) | – |
| app_settings | all staff | – | manager | – |
| notifications | manager (+ aal2 when enforced) | admin client only | – | – |
| audit_log | manager (+ aal2 when enforced) | triggers, `log_event`, admin client | nobody | nobody |
| portal_otps, portal_locks | – | admin client only | admin client only | admin client only |

### Decisions
- **Invoices and order items only through `create_order`.** The function is SECURITY INVOKER (SPEC), so a plain policy cannot tell that the call came from it. `create_order` sets a transaction-local flag (`meridian.create_order`), and the insert policies require it. Clients cannot set it, because `set_config` is not exposed by the Data API.
- **The trusted-server check** (`private.is_trusted_server()`) is SECURITY INVOKER, so `current_user` is the real caller. SQL Editor sessions (`postgres`) count as staff without a role, so they cannot move order statuses. The seed must use the secret key through the API.
- **Result flags (`L`/`N`/`H`) are computed by the database** from value and range, so the client cannot mislabel them.
- **Moving an order to `resulted` requires results**, and moving it to `released` requires a released report (`release_order`).
- **Barcode numbering continues per patient across orders** (`-S01`, `-S02`, then `-S03` on the next order), because `sample_barcode` is globally unique. An advisory lock per patient serialises numbering.
- **Audit history survives re-seeding**, because `audit_log` cannot be deleted by anyone. This is intended.

### How to test
- **Done:** all 5 migrations were run in a local PGlite database with Supabase stubs, with 79 scenario checks. They cover:
  - the 11 RLS cases from SPEC §18.1
  - every status transition, including re-test and amend
  - DB-set timestamps and the trusted-server path
  - audit minimisation and append-only
  - MFA aal2 enforcement
  - KB versioning

  All 79 passed. `supabase db lint --remote` reports no errors.
- **Manual:** Supabase dashboard → Table Editor. Every table shows "RLS enabled". Storage shows a private `reports` bucket.
- `npm run test:rls` against the live database comes in Phase 2, after the seed.

### Known issues
- The database password was generated randomly when the project was created and was not stored. To connect with a SQL client, reset it under Supabase → Project Settings → Database.
- `kpi_summary()` is deferred to Phase 9 (as planned).

## Phase 2: Seed data and RLS tests (2026-11-09)

### Built
- `scripts/lib/env.ts`: loads `.env.local` and creates the script's own admin and publishable clients. It does not import `src/lib/supabase/admin.ts`. Also holds the plus-address helper and the 6 demo staff accounts.
- `scripts/lib/demo-data.ts`:
  - 5 branches.
  - 12 tests with analytes and bilingual preparation text.
  - Fictional name lists, re-test and amendment reasons.
  - 10 bilingual Knowledge Hub articles from SPEC §10.
- `scripts/seed.ts` (`npm run seed`):
  - Refuses to run unless `DEMO_MODE=true`.
  - Wipes the demo tables (child first) and the `reports` bucket, deletes the 6 demo auth users, then recreates them with `email_confirm: true`.
  - Inserts with the secret key, so orders go in directly in their final status with realistic historical timestamps (SPEC 5.1).
  - Randomness comes from a fixed seed, so every run tells the same story.
  - Patient codes and order numbers come from the database sequences, so they keep increasing on each re-seed.
- `scripts/test-rls.ts` (`npm run test:rls`):
  - Signs in as each demo role with the publishable key and runs the 11 SPEC §18.1 cases plus 8 extras: back-dating, the secret-key trusted path both ways, manager results, direct invoice insert, anon RPC, pathologist → downloaded, portal_otps.
  - Writes `docs/test-results/rls.md` and exits non-zero on any FAIL.
  - Temporary rows created for a test are removed afterwards.
- `.env.local` was created locally (git-ignored, not committed).
  - Supabase keys were fetched with the CLI and written without being printed.
  - `OTP_SECRET`, `PORTAL_SESSION_SECRET`, `CRON_SECRET` and `SEED_DEMO_PASSWORD` were generated randomly.
  - `DEMO_INBOX` is the student's Gmail.

### Seeded data
| Item | Count |
|---|---|
| Branches / staff / tests | 5 / 6 / 12 |
| Patients (3 registered today, 2 with email + opt-in) | 30 |
| Orders: registered / collected / in_lab / resulted / released / downloaded | 4 / 3 / 5 / 5 / 17 / 26 (60) |
| Orders with a re-test (2 waiting in the lab) | 5 |
| Amended reports (v1 superseded, v2 released) | 2 |
| Results / report rows | 117 / 45 |
| KB articles (2 overdue for review) | 10 |

Seeded reports have `pdf_path = null`. The PDF is generated on first view or download (Phase 5).

### How to test
- `npm run seed`: prints a summary, the demo staff emails and the 2 portal demo patient codes (never the password).
- `npm run test:rls`: **19 of 19 passed** against the live database (see `docs/test-results/rls.md`).
- The seed was run twice in a row to confirm it can be repeated safely.
- **Demo password:** the `SEED_DEMO_PASSWORD` line in `.env.local`. It is the same for all 6 demo staff accounts.

### Known issues
- Each re-seed gives the portal demo patients new codes, because the sequences are not reset. Read the current codes from the seed output.
- Audit rows from earlier seeds and test runs stay in `audit_log`, which is append-only by design.

## Phase 3: Staff authentication and app shell (2026-11-09)

### Built
- **Auth pages** (Server Actions + zod, generic error messages):
  - `/login`: email + password. Already-signed-in staff are sent to `/staff`. Messages for idle sign-out, sign-out and no access. In demo mode it lists the demo account emails, never the password.
  - `/forgot-password`: `resetPasswordForEmail` with `redirectTo = <APP_URL>/auth/confirm?next=/reset-password`. Always the same answer, so it never reveals whether an account exists.
  - `/auth/confirm`: `verifyOtp({ type, token_hash })` per the Supabase SSR guide (recovery, invite, email). Also `exchangeCodeForSession(code)` for Supabase's default template. `next` is validated, so open redirects are blocked.
  - `/reset-password`: needs the session started by the email link. Rule: 10+ characters with upper and lower case letters and a number (the same rule is set in Supabase).
  - `/auth/signout` (GET for idle, POST for the button, 303 redirect).
- **`src/lib/auth/`:**
  - `roles.ts` (pure): roles, labels, role → screens (SPEC 11), `safeNextPath()`.
  - `idle.ts` (pure): 15-minute rule.
  - `staff.ts`: `getStaff()` (`getClaims()` → `staff_profiles` + branch; null if missing or inactive), `requireStaff()`, `requireRole(...)` (→ `/staff/forbidden`).
- **Staff shell** (`src/app/staff/layout.tsx`):
  - Guard, plus a header with name, role, branch badge and Sign out.
  - Role-based navigation that scrolls sideways at 360 px.
  - `/staff` home with the role's task cards, and a 403 page at `/staff/forbidden`.
- **Idle timeout** (SPEC 7.6):
  - `IdleTimeout` client component: warns at 14 minutes and signs out at 15.
  - Reports activity at most once a minute through the `touchActivity` Server Action, which refreshes an httpOnly `staff_last_active` cookie.
  - `requireStaff()` re-checks that cookie on every request, so a stale or missing cookie signs the user out even without JavaScript.
- **`/privacy`:** full bilingual notice (SPEC 7.5), with content in `src/lib/i18n/privacy.ts` (version `2026-11-v1`).
- **Supabase clients** now carry the generated `Database` type.
- **Supabase Auth config** (`supabase/config.toml`, pushed with `supabase config push`):
  - sign-ups disabled
  - minimum password length 10, with `lower_upper_letters_digits`
  - redirect URL `http://localhost:3000/**`
  - TOTP MFA kept enabled
  - The diff was reviewed first, so only these properties changed.

### How to test (manual)
1. `npm run dev`. Sign in as each demo account. Each role sees only its own menu items:
   - receptionist: Register, Search, Knowledge Hub
   - collector: Collection, …
   - lab: Lab worklist, …
   - pathologist: Review, …
   - manager: Dashboard, Audit log, …
2. The header shows the branch badge. North reception shows North (NOR).
3. Sign out → "You have signed out". Opening `/staff` after that → login.
4. Stay idle for 14 minutes → warning. At 15 minutes → signed out with "You were signed out for security…".
5. `/privacy` → switch to বাংলা.
6. Forgot password → generic confirmation message (see known issues for email delivery).

Automated smoke run against a production build: all 5 roles' menus, branch badges, `/login` redirect when signed in, idle sign-out (stale and missing cookie), anonymous `/staff/*` → login, bad email link → error, open-redirect blocked, privacy in both languages. All checks passed. Unit tests: 14 passing (`tests/auth.test.ts`, `tests/i18n.test.ts`).

### Known issues
- **Custom email templates are not active yet.** The Supabase free plan refuses template changes while the default email provider is used. The templates are ready (`supabase/templates/recovery.html`, `invite.html`), with their config commented out in `config.toml`. Turn them on in Phase 7, after Resend SMTP is connected. Until then the default reset email uses a `?code=` link, which `/auth/confirm` also handles. It only works in the same browser that asked for the reset.
- **Supabase's default email service is heavily rate-limited** and only delivers to project team members. Forgot-password emails may not arrive until Resend SMTP is set up (Phase 7).
- The navigation links to screens built in later phases (Register, Search, …), which show 404 until then.

## Phase 4: Registration, orders, invoice, barcode labels, cross-branch search (2026-11-09)

### Built
- **`/staff/register`** (receptionist):
  - One form: English name, age, sex, Bangladeshi mobile (accepts +880, spaces and dashes), optional email, language and preferred OTP channel.
  - Test picker with prices and a live total.
  - Required consent checkbox linking `/privacy`, and a separate optional email opt-in that starts unticked.
  - The Server Action validates with zod, inserts the patient with the user-session client (RLS, own branch, consent version `2026-11-v1`), then calls `create_order` (order + barcodes + invoice in one transaction).
  - It then redirects to `/staff/register?done=<orderId>`, a confirmation showing Patient ID, Order No, invoice total and samples, with **Print labels**, **Register another** and **Open patient record**. Refreshing the page does not register twice.
- **Duplicate guard (SPEC 5.2):** if the mobile number already exists, nothing is saved. A warning lists the matching record(s) with links, and the form keeps every typed value. "This is a different person: register anyway" re-submits the same data.
- **`/staff/labels/[orderId]`** (collector, receptionist):
  - One Code 128 label per sample (jsbarcode SVG), showing patient code, initials, sample barcode, test code, specimen and date (Dhaka).
  - Prints at 50 × 25 mm, one per page, using a CSS named page (`@page label`). The demo banner and staff header are hidden in print.
- **`/staff/search`** (all staff):
  - One box that detects the input type: Patient ID (full or prefix), mobile (full, or 4+ digits) or name (Latin, ILIKE with wildcards escaped).
  - Searches all five branches. Results show a branch badge, the latest order status and a masked phone, plus the server time.
  - It is a **POST Server Action, so the query text never appears in a URL or request log**. The audit row is `search` with `{ by, results }` only.
- **`/staff/patients/[id]`**, role-based:
  - receptionist and manager: demographics with full contact details, orders with status and invoice
  - lab technician and pathologist: results with flag shown as text (Low/Normal/High)
  - collector: masked contact details, status and labels link
  - Logs `view_patient`, and `view_results` when results are shown.
  - Receptionists get **New order**: pick tests only, then `create_order`, then the same confirmation. Barcodes continue per patient (S03, …).
- **Pure helpers with unit tests:**
  - `src/lib/format.ts`: masking, initials, Dhaka dates, `৳` with South Asian grouping, code regexes.
  - `src/lib/search.ts`: query classification, LIKE escaping.
  - `src/lib/orders.ts`: status labels and a TypeScript mirror of the transition table.
  - `src/lib/validation/patient.ts`.
- `src/lib/audit.ts`: `logStaffRead()` wrapper around `log_event`.

### Fixed during testing
- An empty **age** was accepted as 0 years, because `z.coerce.number('')` returns 0. Age is now parsed from the text strictly. A unit test covers it.

### How to test
- Unit tests: 29 passing.
- **Browser end-to-end run** (Chrome, 360 px, production build, live database): 25/25 checks passed.
  - Text errors on empty submit, and the live total.
  - Registration confirmation and 2 labels with S01/S02.
  - Duplicate warning that keeps typed values.
  - North reception finds the new Central patient by code, phone and name (about 0.1 s server time, 0.4 s end-to-end), with branch badge and masked phone.
  - New order: barcode S03, invoice total correct.
  - Collector, lab and manager views. Collector → register and manager → labels both give 403.
  - Audit: `search` rows contain only `{by, results}`, no phone or name anywhere in details; `view_patient`, `view_results` and the patient insert are logged.
  - The synthetic test patient was deleted afterwards. Its audit rows remain by design.
- **Manual:**
  1. As reception.central, register a patient with consent, then print labels.
  2. As reception.north, search the new Patient ID and time it with a stopwatch for the "before vs after" evidence.
  3. As manager, check the audit rows in Supabase → Table Editor → `audit_log`.

### Known issues
- No screen to edit demographics yet. The database already allows receptionists to edit their own branch's patients (SPEC 4).
- Next.js keeps background prefetch requests open for links to screens not built yet (Knowledge Hub etc.). Direct navigation returns 404 instantly. This goes away once those screens exist.

## Phase 5: Collection, lab, pathologist review, PDF reports (2026-11-09)

### Built
- **`/staff/collection`** (sample collector):
  - "To collect" list: Print labels → Mark collected.
  - "Collected, ready for the lab" list: Send to lab.
  - Transitions use the user-session client (`src/lib/order-actions.ts`) with `.eq('status', from)`, so a double click is harmless. Trigger and RLS rejections are shown as plain text (`src/lib/db-errors.ts`).
- **`/staff/lab`** (lab technician):
  - `in_lab` worklist from all branches, with re-tests listed first.
  - The order view has **Import from analyser (simulated)**: `src/lib/analyser.ts` gives about 15% of values out of range, half low and half high, rounded to the analyte's decimals, without rounding back onto the boundary. Values are upserted on (order item, analyte), so a re-import after a re-test replaces them.
  - Per-value **Correct** needs a reason, and sets source `manual_correction`. The database recomputes the flag.
  - **Submit results** only when every analyte has a value; it moves the order to `resulted`.
  - Opening an order with values logs `view_results`.
- **`/staff/review`** (pathologist):
  - "To review" list. The order view shows values with L/N/H in text and the abnormal count.
  - **E-sign & release** (confirm step).
  - **Request re-test** (reason required; resulted → in_lab, retest_count + 1).
  - After an action the page shows the outcome: re-test reason, or report version, verification code and View PDF.
  - "Released" tab: View PDF and **Amend** (reason required).
- **Release order of operations (SPEC 11.2)** in `review/actions.ts`:
  1. `requireRole('pathologist')`
  2. load the data with the user session
  3. build the PDF
  4. upload `reports/<order_id>/v1.pdf` with the admin client
  5. `release_order()` with the user session
  6. delete the file if step 5 fails

  Amend works the same way with `v<n+1>.pdf` and `amend_report()`. The old version is superseded, and the order status does not change.
- **PDF** (`src/lib/pdf/report.ts`, pdf-lib, English, Helvetica):
  - A4 with header, branch, patient and order block, and Dhaka times.
  - One table per test, with abnormal values in bold and L (low)/H (high).
  - Page breaks for long reports.
  - "Electronically signed by …" and a QR code to `/verify/<code>` with the code printed beside it.
  - Diagonal "DEMO - SYNTHETIC DATA" watermark.
  - An "AMENDED REPORT - version n" banner plus the reason.
  - All text is sanitised to WinAnsi, so Bengali can never crash it.
- **`src/lib/pdf/ensure.ts`:**
  - `ensureReportPdf()` generates and stores a missing PDF on first view (for seeded reports). The portal will use it in Phase 6.
  - Also `signedReportUrl()` (60 s), `uploadReportFile()` and `removeReportFile()`.
  - It uses the admin client, so callers must authorise first.
- **`/staff/reports/[reportId]/pdf`** (lab technician, pathologist): role check, RLS check on the report row, generate if missing, `view_report` audit, then a 303 redirect to a 60-second signed URL (`no-store`). Lab and pathologist also get View PDF links on the patient record.
- **Email hooks:** `TODO(phase 7)` comments mark where `report_ready` (release) and `retest_requested` (re-test) will be sent.

### How to test
- Unit tests: 35 passing. New in `tests/lab.test.ts`: analyser distribution (11–19% out of range over 4,000 values), decimals, flags, verify-code format and uniqueness, multi-page A4 PDF, Bengali text that does not crash the PDF.
- **Browser end-to-end run** (Chrome, production build, live database): 31/31 checks passed.
  - register → collect → send to lab (collector → lab page is 403)
  - import 5 values → correct one with a reason → submit
  - re-test blocked without a reason; with a reason → in_lab, retest_count 1, lab sees the reason → re-import replaces values → submit
  - e-sign & release → report v1, verify code, PDF in the private bucket
  - View PDF → 303 to signed URL → PDF served; anonymous → login; receptionist → 403
  - amend → v1 superseded, v2 with a new PDF and code, order still released
  - a seeded report's PDF is generated on first view
  - audit has every status move with the right role, `view_report`, and the result correction, with no result values or re-test text in details
  - The test patient and its files were removed afterwards.
- `npm run test:rls`: 19/19 still pass.
- **Manual:**
  1. Run collect → import → request re-test → import → sign.
  2. Open the PDF and scan the QR code. It opens `/verify/<code>`, which is built in Phase 6.

### Known issues
- "Amend" issues a new signed version (new PDF, verify code, reason). Result values cannot change after release, because RLS only lets the lab write while an order is `in_lab`. This matches the SPEC data model.
- The QR code points to `NEXT_PUBLIC_APP_URL` (localhost during development). Set it to the Vercel URL in production.

## Phase 6: Patient portal (OTP) and public report verification (2026-11-12)

### Built
- **`src/lib/otp/otp-core.ts`** (pure, unit-tested):
  - 6-digit codes from `crypto.randomInt`.
  - The database stores only `HMAC-SHA256(OTP_SECRET, otpId:code)`; codes are compared with `timingSafeEqual`.
  - Rules: expiry, a 60-second resend cooldown, at most 3 codes per 15 minutes, and a lock on the 5th failed attempt.
  - IP addresses are hashed, never stored raw.
- **`src/lib/otp/otp.ts`** (server-only, admin client):
  - **Request:** finds the patient by Patient ID + phone, checks `portal_locks` and the issue limits, inserts `portal_otps` (5-minute expiry), sends the code, and writes a `notifications` row (`otp_code`, masked recipient, no code).
  - **Verify:** the code is single use (an atomic `used_at` claim). Failed attempts are counted within the window, and the 5th one creates a 15-minute `portal_locks` row.
  - Audit rows (actor `patient`): `portal_login`, `portal_otp_failed`, `portal_locked`.
  - Phase 7 TODOs: the lockout email to managers and the login alert.
- **Senders** (`src/lib/otp/senders/`), behind the `OtpSender` interface:
  - `DemoSmsSender` returns the code for on-screen display only when `NEXT_PUBLIC_DEMO_MODE=true`.
  - `EmailOtpSender` is a stub until Phase 7.
  - If Email is chosen but there is no email with opt-in, or (until Phase 7) email cannot be delivered, the code goes by Demo SMS. The page says so inside the Demo SMS box.
- **`src/lib/portal/session.ts`** (jose HS256, `PORTAL_SESSION_SECRET`):
  - `portal_session` holds `{sub: patient_id, sid}`. It is httpOnly, secure, `sameSite=lax`, `path=/portal` and lasts 15 minutes.
  - A signed `portal_pending` cookie carries the step between "send code" and "enter code". It exists **whether or not the details matched** (`patientId: null`), so the page itself never reveals a match.
- **`/portal`** (bilingual, mobile-first):
  - Patient ID + mobile + channel, with "SMS (Demo)" and "Email (if registered)" always shown. The answer is always "If the details match, a code has been sent".
  - The code step shows the masked destination, the Demo SMS box, a 60-second resend countdown, and "start again".
  - Public test-preparation guidance from `test_catalog.prep_*` in the visitor's language.
  - On login, the `lang` cookie is set to the patient's registered language if none was chosen.
- **`/portal/reports`:** only this patient's released/downloaded orders with the current report version (amended marked), test names, and logout. **`/portal/logout`** clears the cookies.
- **`/portal/reports/[orderId]/download`:**
  - Re-checks the session and that the order belongs to this patient.
  - Uses the shared `ensureReportPdf()` from Phase 5, then a 60-second signed URL (303, `no-store`).
  - The first download sets the order to `downloaded`, which the trusted-server rule allows.
  - Audit `portal_download` with `{report_version, first}`.
- **`/verify/[code]`** (public, bilingual; logic in `src/lib/portal/verify.ts`):
  - Shows Valid / Superseded / Not valid, test names, report date, version, signing pathologist and branch, and patient **initials only**. It never shows results or full details.
  - Rate limit: 30 checks per 10 minutes per IP hash.
  - Audit `verify_report` (actor `public`, `{result, ip_hash}`).
- **i18n:** 61 new English and Bangla keys for the portal and verify page.

### How to test
- Unit tests: 43 passing. New in `tests/otp.test.ts`: generation (with leading zeros), HMAC bound to the OTP id, right/wrong/malformed codes, expiry, 60-second cooldown, 3 per 15 minutes, lock at 5, IP hashing.
- **Browser end-to-end run** (Chrome at 360 px, Bangla, production build, live database): 33/33 checks passed.
  - Bangla portal with both channels and prep guidance; no horizontal scroll.
  - Non-matching details get the same screen with no code.
  - Demo SMS code, and the database holds only the hash.
  - A wrong code is rejected, the right one logs in, and a used code cannot be reused.
  - Cookie flags are correct, and the session lasts 15 minutes or less.
  - Download: 303 to a signed URL, the PDF is served, the order becomes `downloaded`. Another patient's order is refused; no session goes back to the portal.
  - The email choice falls back to Demo SMS.
  - The 5th wrong code locks the account; even the right code is refused while locked; the lock lasts 15 minutes.
  - Logout works.
  - Verify: valid in Bangla, initials only with no name or results; superseded flagged; unknown code is "Not valid"; rate limit works.
  - Audit: the four portal actions (actor patient) and `verify_report` (actor public), with no code, phone, name or raw IP anywhere.
  - Every send appears in `notifications`, masked.
- `npm run test:rls`: 19/19 still pass.
- **Manual (on a phone):**
  1. Open `/portal`, switch to বাংলা, and log in with SMS (Demo).
  2. Download the PDF.
  3. Enter a wrong code 5 times and check it locks.
  4. Scan the PDF's QR code and check the verify page opens.

### Known issues
- **Demo-mode caveat (SPEC 8.1):** the Demo SMS box appears only when the Patient ID and phone match, so demo mode reveals whether a pair is valid. Production would use a real SMS gateway and show nothing on screen. Rate limits are not reported on the first screen, so that does not leak a match.
- The email OTP channel delivers by Demo SMS until Resend is connected in Phase 7.
- The E2E run set some seeded `released` orders to `downloaded`. That is expected portal behaviour; `npm run seed` resets it.
- **Windows note:** if a terminal opens the project as `d:\…` (lower-case drive), Vitest loads itself twice and every suite fails with "Cannot read properties of undefined (reading 'config')". Run the commands from `D:\meridian\Meridian-Records-Portal`.

## Phase 7: Email (Resend), notifications, daily cron (2026-11-12)

**Status: integrated but not yet switched on.** `RESEND_API_KEY` and `EMAIL_FROM` are still empty by choice, so OTP codes stay on Demo SMS for now. Every email path runs and records a `notifications` row (`failed`, error `email not configured`). Filling the two variables turns email on with no code change.

### Built
- **`src/lib/email/send.ts`** (server-only), following the Resend Next.js guide:
  - `resend.emails.send({ from, to, subject, react: Template(props), tags }, { idempotencyKey })`.
  - Never throws into the user flow; the SDK returns `{data, error}`, and network errors are caught.
  - Always writes a `notifications` row: masked recipient, sent/failed, provider id, short error name.
  - Never stores or logs the body, the code or the full address.
  - `emailConfigured()` reports whether both variables are set.
- **React Email templates** (`src/lib/email/templates/`), simple accessible HTML with a "DEMO" label:
  - Patient templates use the patient's language (bn/en): `otp_code`, `registration_confirmation`, `report_ready`, `portal_login_alert`.
  - Staff templates are in English: `retest_requested`, `kb_review_due`, `otp_lockout_alert`.
  - Content strictly per SPEC 9. `report_ready` contains no test names, results, diagnoses or attachments, only "a report is ready" and the portal link.
- **`src/lib/email/notify.ts`:** one function per event. Each picks recipients (patients only with email + opt-in; lab technicians and managers via `notify_email`), chooses the language, sets an idempotency key, and never throws.
- **Wired hooks**, all sent with `after()` from `next/server` after the response:
  - registration → `registration_confirmation`
  - release and amend → `report_ready`
  - re-test → `retest_requested` to every active lab technician
  - successful portal login → `portal_login_alert`
  - lockout → `otp_lockout_alert` to every active manager, with a masked patient code (`MD-2026-***23`)
- **`EmailOtpSender`** (synchronous, so a failure is known at once). The portal uses email only when the patient has email + opt-in **and** email is configured; otherwise Demo SMS, with a note in the Demo SMS box. A failed email send also falls back to Demo SMS. When email is used, the code screen shows the masked address.
- **`/api/cron/daily`** (GET):
  - `Authorization: Bearer ${CRON_SECRET}` is checked with `timingSafeEqual`; otherwise 401.
  - Runs a tiny keep-alive query.
  - Sends `kb_review_due` to the owner of each published article with `review_date <= today` (Dhaka), at most once per article per day (checked in `notifications` by `ref_id`). Returns counts only.
- **`vercel.json`:** `crons: [{ "path": "/api/cron/daily", "schedule": "0 22 * * *" }]` (about 04:00 in Dhaka).
- `format.ts`: `maskPatientCode()`.

### How to test
- Unit tests: 50 passing. New in `tests/email.test.ts`:
  - `report_ready` in bn and en contains no test names, codes, analyte names, units or digits outside the portal link, and no attachment.
  - `otp_code` contains the code **exactly once**, plus the 5-minute expiry and "ignore if not you" (both languages).
  - Registration, login alert and staff emails stay within SPEC 9.
  - The lockout alert shows only the masked code.
- **Live checks** (production build, live database, no Resend key): 13/13 passed.
  - Cron: 401 without or with a wrong secret. One `kb_review_due` row per overdue article (2). A second run the same day sends nothing.
  - Registration with email + opt-in → `registration_confirmation` after the response, masked recipient.
  - Portal email choice → Demo SMS with a note, and no email OTP attempted.
  - Login → `portal_login_alert`.
  - 5 wrong codes → `otp_lockout_alert` to the manager.
  - Pathologist re-test → `retest_requested` to the lab technician.
  - Release → `report_ready` to the patient.
  - `notifications` hold no phone, full email, code or name.
- `npm run test:rls`: 19/19 pass.

### To switch email on later (needs the student's accounts)
1. Resend → Domains → add `notify.<your-domain>`. Add the DNS records Resend shows, then Verify. Optionally add DMARC `_dmarc.notify` = `v=DMARC1; p=none;`.
2. Resend → API Keys → create one with **Sending access** for that domain only.
3. In `.env.local` and Vercel, set:
   - `RESEND_API_KEY`
   - `EMAIL_FROM="Meridian Diagnostics (Demo) <no-reply@notify.<your-domain>>"`
4. Resend → Integrations → Connect to Supabase, so staff reset and invite emails go through Resend SMTP. Then un-comment the two `[auth.email.template.*]` blocks in `supabase/config.toml` and run `npx supabase config push`. The free plan only allows custom templates once custom SMTP is connected.
5. In Vercel, set `CRON_SECRET` (the same value as `.env.local`).

### Known issues
- Without a verified domain, Resend only delivers to the account owner, so the plus-address demo accounts need the domain.
- The live checks above left `failed` rows in `notifications`. They are expected and show in the manager's notification log (Phase 9).

## UI redesign: "Calm Clinical" (2026-12-11)

### What changed
- Design tokens: warm off-white canvas, deep teal ink, Fraunces / Noto Serif Bengali display font.
- `/` now redirects to `/portal`. The patient portal is the front door, and the staff sign-in link sits in its footer.
- Test preparation moved from the portal home to its own page, `/portal/preparation`.
- Auth pages (`/login`, `/forgot-password`, `/reset-password`, `/portal`) use one centred card (`components/auth/AuthShell.tsx`):
  - white form panel on the left
  - a teal hero on the right with decorative, fictional product cards (hidden from screen readers and below `lg`)
- Staff area: white sidebar, top bar with search, an Overview dashboard (stat cards, pipeline, orders by branch, latest orders), and restyled worklists, patient record, search, register and labels.
- Verify and privacy pages restyled.

### Deviation from the spec
- The "Demo – synthetic data only" banner (SPEC 7.6) was removed at the client's request. The PDF watermark, the auth footer text and the "(Demo)" labels in emails still mark the data as synthetic.

### Known issues
- The lab detail page still overflows a little at 360 px. This needs a live `in_lab` order to debug.
- The Supabase Free project pauses after about a week without traffic. Restore it in the dashboard; once deployed, the daily cron keeps it awake.

## Portal demo prefill (2026-12-11)
- In demo mode (`NEXT_PUBLIC_DEMO_MODE=true`) the portal login form opens already filled with the first seeded demo patient (found by the `DEMO_INBOX` `+patient1` address), with the note "Demo: a synthetic patient is filled in." Press Continue, choose SMS (Demo), type the code shown on screen.
- With demo mode off, or if the lookup fails or takes longer than 1.2 s, the form is empty as before.
- `DEMO_INBOX` must also be set on Vercel for the prefill to work there.
- The second demo patient (English) can still be typed in by hand; their code is printed by `npm run seed`.

## Staff overview redesign (2026-12-11)
- `/staff` now follows a card dashboard layout in the light "Calm Clinical" theme: four gradient stat tiles (teal, gold, coral, deep teal), an "Order activity" line chart of orders per day for the last 14 days (hover or arrow keys show each day; a hidden table carries the numbers for screen readers), an "Order pipeline" ring chart with a legend, a Mon–Sun strip with orders per day, the role's next four queue items, orders today by branch, and the latest orders table.
- Sidebar: General / Work / Reference sections, gold count badges on Collection, Lab worklist and Review, and a Log out row. Top bar: "Hello, <name>" greeting and a rounded search link.
- Only counts, codes, names and statuses are shown; no result values (data minimisation). Revenue, appointments and doctor lists from the reference design were left out because they are outside the spec.
- How to test: sign in as each demo role and open `/staff` at 360 px, 1024 px and 1440 px; check there is no sideways scroll, the badges match the worklists, and arrow keys move the chart marker.

## One-click staff demo sign-in (2026-12-11) — replaced on 2026-12-17, see "Demo security hardening"
- In demo mode the "Demo accounts" list on `/login` now signs in with one click: it fills the demo email and the shared demo password and submits. The password is shown in the list so an assessor can also type it.
- The password comes from `SEED_DEMO_PASSWORD`, which is therefore public in demo mode and must be a throwaway demo password (the six demo staff users were updated to it with the admin API, no re-seed). Set `SEED_DEMO_PASSWORD` and `DEMO_INBOX` on Vercel too.
- Trade-off: on a public demo deployment anyone with the link can sign in as any demo role, including manager. Acceptable only because all data is synthetic; with `NEXT_PUBLIC_DEMO_MODE` off the helper disappears.
- Follow-up (same day): the stat tiles now use fuller brand colours (teal, gold, coral with ink text; deep teal with white text; all checked >= 5.5:1), the "Overview" row was removed (a screen-reader-only h1 remains), and the role's main task moved into the top bar as a button (from 1280 px) next to a bell that shows how many orders wait in the role's work screen and links to it.

## Staff dashboard v3 (2026-12-11)
- `/staff` rebuilt as a clean white "hospital dashboard" in the brand colours: period switch (7 / 14 / 30 days, `?range=`), four KPI cards with change vs the previous period (new patients, orders, reports released, portal downloads), an orders calendar with month navigation (`?m=YYYY-MM`, never past the current month) and today / released / in-progress tiles, a this-week area chart, top tests, a branch summary with per-branch trend and share-of-orders bar, today's activity timeline, and an all-time totals strip.
- Sidebar: "Dashboard" item, a "Need help?" card linking to the Knowledge Hub and a "Secure by design" note. The manager's KPI page link is now labelled "KPI report" so it is not confused with the dashboard.
- Still aggregates, names, codes, statuses and times only: no result values, no revenue (payments are out of scope), no staff photos.
- Trend directions are given in text (screen-reader "Up/Down") as well as colour; the chart and calendar have text alternatives.
- Icons (same day): the dashboard and staff sidebar now use Phosphor duotone icons (`@phosphor-icons/react`, imported from `/dist/ssr` in Server Components) on glossy brand-gradient tiles (`IconTile` in `src/components/ui/dashboard.tsx`), instead of plain line icons. Icons are decorative (`aria-hidden`); every number and label is still in text.

## PDF report redesign (classic lab report layout)
- `src/lib/pdf/report.ts` now draws a conventional printed lab report:
  - letterhead with the Meridian logo, branch and department, and a double rule
  - a ruled patient box (`label : value`) with name, ID, age/sex, branch, report version, order no. and all four times (Asia/Dhaka)
  - one plain ruled table per test, with the specimen and sample ID beside the test name
  - abnormal values printed in bold with an `H`/`L` flag, plus a notes line explaining the flags
  - an amendment notice near the top on amended versions
  - "End of report", a QR code with the verification code on the left, and a signature line (Electronically signed, pathologist, time) on the right
  - continuation pages repeat a small header and the test name; every page has a footer with page numbers
- The diagonal "DEMO - SYNTHETIC DATA" watermark is kept, and the report is still English only.
- The logo is embedded from `src/lib/pdf/logo-data.ts` (base64 copies of `public/images/logo*.png`), so no files are read at runtime on Vercel. Regenerate that file if the logo changes.
- `src/lib/pdf/data.ts` also loads `test_catalog.specimen` and `order_items.sample_barcode`.
- **Manual test:** release an order as the pathologist, or open a report whose PDF has not been generated yet. Check the layout at A4, then scan the QR code.
- **Known issue:** PDFs that are already stored keep the old design. Only newly released or amended reports (and seeded reports with `pdf_path = null`) use the new layout.

## Patient portal dashboard and "My details"
- New `src/components/portal/PortalShell.tsx` gives signed-in patients a dashboard layout:
  - laptop (lg+): a sidebar with the patient's initials, name and ID, links to My reports, My details, Test preparation and Privacy notice, a "Secure session" note and Log out
  - phone/tablet: a top bar (logo, language toggle, log out) with scrollable tabs
- `/portal/reports` was redesigned:
  - a welcome card with three counts: reports, not downloaded yet, latest report date
  - report cards showing the tests as chips, release time, branch, version, a New/Downloaded status, the amended note, and the Download button
  - a help column: how to check a report is genuine (QR), the privacy note (no reports by email or WhatsApp), and the preparation link
- New `/portal/profile` ("My details") is a **read-only** view of the patient's own record:
  - personal details
  - contact and notifications: phone and email are **masked**
  - registration and consent: branch, date, consent time and version
  - corrections stay with reception (SPEC 4). This page is a small, read-only addition to SPEC 8.1, for the patient's right to see their own data.
  - Opening the page writes an audit row `portal_view_profile` (actor `patient`, no personal fields in `details`).
- `patientReports` now also loads the branch name, and `patientProfile()` was added in `src/lib/portal/patient.ts`. Both strings files (en/bn) have the new keys.
- **Manual test:**
  - Log in to `/portal` with the demo patient.
  - Check the sidebar at 1280px and the tabs at 360px.
  - Open My details and confirm the phone and email are masked.
  - As manager, `/staff/audit` should show `portal_view_profile`.
  - Toggle বাংলা.
- **Known issue (older):** the global "Demo – synthetic data only" banner (SPEC 7.6) is not rendered in `src/app/layout.tsx`. The `demo.banner` text exists but no component uses it.

### Portal layout simplified (follow-up)
- Feedback was that the card-heavy layout looked templated, so it was simplified:
  - **Shell:**
    - a plain sidebar with the active item marked by a left bar
    - a white top bar with a breadcrumb ("Patient portal / My reports") and the patient's initials, first name and ID on the right
    - content is centred (`max-w-5xl`)
    - phones get underline tabs
  - **My reports:**
    - the welcome hero, stat boxes and help cards were removed
    - there is now a page title, a short notice when some reports are not downloaded yet, and one table (Report / Released / Status / Download) that stacks into rows on phones
    - the help ("Is your report genuine?", privacy, preparation link) is plain text under a divider
  - **My details:** flat sections with a tinted heading row, and the notes as a plain list underneath.

## Patient portal "report wallet" and the new verify page
**Portal (`/portal/reports`, `/portal/profile`)**
- **No sidebar any more.** There is one quiet top bar: logo, tabs (My reports / My details / Test preparation), session timer, language toggle, initials and name, and Log out. On phones the tabs and timer sit on a second row. Patients visit rarely and mostly on phones, so the page is a single column.
- **State-aware heading.** It reads "Your report is ready" when the newest report has not been downloaded, otherwise "Your latest report", above today's date.
- **Featured latest report:**
  - `ReportPaper` is a paper-like preview (logo, test names, signature line, QR) that turns over to show the verification side. Amended reports show a second sheet behind, and the flip is off with reduced motion.
  - The details show tests, signed by, signed on, order, branch and the verification code.
  - Actions: Download PDF, **Show to your doctor**, and Check online (`/verify/<code>` in a new tab).
  - **Show to your doctor** (`DoctorMode`) is a full-screen dialog with a large QR and the code, so a doctor can check the report from the patient's phone. No results are shown.
- **`DownloadButton`** opens the existing download route in a new tab and tells the patient "Opening your PDF…" and then "Opened in a new tab". On phones it is also pinned to the bottom of the screen.
- **Earlier reports** are a plain list grouped by year.
- **`SessionTimer`** is a ring that shows the minutes left in the 15-minute session (from the JWT `exp`). It warns at 2 minutes and goes back to `/portal?expired=1` at zero; the server still enforces the expiry.
- **Bangla dates and digits:** in Bangla mode, dates and numbers use Bangla months and digits (`formatDateLang`, `formatDateTimeLang`, `formatNumberLang` in `src/lib/format.ts`).
- `patientReports` also returns `verify_code` and the signer's name; `requirePatient` also returns `sessionExpiresAt`.
- `loading.tsx` shows a skeleton in the shape of the page.

**Verify (`/verify/[code]`, new `/verify`)**
- A large seal and verdict (Valid / Superseded / Not valid), the code shown in two groups (`ABCDE-23456`), and the time of the check.
- Report details: test chips, signer, branch, date, version and initials, as before. Still no results or patient details.
- "What this check confirms" and "What it never shows" appear for valid and superseded reports only. Invalid codes get typing help (10 characters, no 0 or 1).
- A "Check another code" form posts with GET to `/verify?code=…`, which redirects to `/verify/<code>`.

**Manual test**
- Portal at 360px and 1280px: flip the paper, open and close Show to your doctor (Esc works), click Download, and toggle বাংলা to see the Bangla dates.
- Verify with a current code, a superseded code and a wrong code, then type a code into the form.

## Staff dashboard: mobile and laptop responsive
- **KPI cards** (`KpiCard`) use container queries: the icon sits above the number in narrow cards and beside it in wider ones. Mini stats hide their icon when space is tight.
- **Orders overview** spans the full width on tablets. Its mini stats switch between 3 columns and 1 column depending on the space.
- **Branch summary** shows rows on phones, 3 columns from `sm` and all 5 branches from `md`.
- **Totals strip** has 2, 3 or 6 columns (6 from 1400px), and its labels are not truncated.
- **Header:** the search pill truncates its text instead of wrapping. The greeting, action button, date chip and avatar name appear only at the widths they fit.
- **Manual test:** open `/staff` as manager and reception at 360, 768, 1024, 1366 and 1440px. There should be no horizontal scrolling and no clipped labels.

## Demo security hardening (2026-12-17)
- **Demo sign-in without exposing anything.** `/login` no longer lists demo addresses or shows the demo password. In demo mode a "Demo sign-in" panel shows one button per role ("Sign in as Manager (demo)" …). Each button posts only a role key to the `demoSignIn` Server Action (zod enum of six keys), which builds the address from `DEMO_INBOX` and signs in with `SEED_DEMO_PASSWORD` on the server. `LoginForm` lost its `demoAccounts`/`demoPassword` props. Checked: the HTML and the RSC payload of `/login` contain neither the inbox nor the password.
- **Password change only from a real emailed link.** `/auth/confirm` sets a signed httpOnly cookie `pw_reset_ok` (jose HS256, 10 minutes, `path=/reset-password`, bound to the user id) after a `recovery` or `invite` link, or after the PKCE code flow with `next=/reset-password`. The `/reset-password` page and `updatePassword` require it (cookie `sub` must equal the session user) and delete it on success. A signed-in session alone can no longer open the password form. Signed with `PORTAL_SESSION_SECRET` under its own audience, so no new variable.
- **Demo accounts keep their password.** In demo mode the six demo staff accounts cannot change their password (`updatePassword` refuses, the page shows "Password locked"), and `forgot-password` sends them no email while answering exactly as for any other address.
- **Demo banner restored** (SPEC 7.6): `src/components/DemoBanner.tsx`, rendered in the root layout on every page, bilingual (`demo.banner`), ink on white text (>= 13:1), hidden only when printing labels. The shells no longer use `min-h-dvh` (the body flex column fills the screen), so the banner adds no extra scroll. The site title is now "Meridian Records Portal (Demo)".
- **Email allowlist in demo mode.** `sendEmail` only sends to `DEMO_INBOX`, its plus-addresses, or addresses in the new `EMAIL_ALLOWLIST` (comma-separated). Anything else is not sent and gets a `notifications` row with status `failed` and error `not on demo allowlist`. Pure logic in `src/lib/email/allowlist.ts`, unit-tested.
- **Migration `20261217100000_settings_update_aal2.sql`:** a restrictive update policy on `app_settings`: while `require_manager_mfa` is true, updates need `aal2`, so an aal1 manager cannot switch MFA off. `test-rls` cases 20–22 (manager may update while MFA is off; aal1 manager cannot switch it off while enforced; aal1 manager cannot read `audit_log` while enforced). The script restores the original setting in a `finally` block.
- **README** now lists only features that exist, with a "Not built yet" section (Knowledge Hub, audit page, KPI dashboard, MFA pages, live email).
- Tests: `tests/demo-security.test.ts` (demo addresses and the allowlist). 84 unit tests pass.

### How to test
1. `/login` → *Demo sign-in* → *Sign in as Manager (demo)* → lands on `/staff`. View the page source: no email address or password.
2. Signed in, open `/reset-password` directly → sent back (no reset cookie).
3. `/forgot-password` with a demo staff address → same "check your email" message, no email sent.
4. Every page shows the "Demo – synthetic data only" bar; switch to Bangla on `/portal` and it is translated.
5. `npx supabase db push`, then `npm run test:rls` → cases 20–22 PASS.

### Known issues
- App checks cannot stop a signed-in demo user from calling the Supabase Auth API directly (`updateUser` with the publishable key and their session). Mitigations, not built: a daily cron that resets the demo passwords, or the Supabase "Secure password change" setting.
- The previous demo password was public (on the old login page and in this file's git history). Rotate `SEED_DEMO_PASSWORD` after deploying.
- MFA pages and a settings screen do not exist yet, so the new policy is proven only by `test-rls`.

## Knowledge Hub, audit log, KPI report and demo upkeep (2026-12-30)
- **Knowledge Hub (SPEC 10).** `/staff/knowledge`: GET search (title and body, English and Bangla; the term is cleaned to letters, digits, spaces and hyphens by `kbSearchTerm` before the PostgREST `or` filter, never logged), category chips, cards with owner, version, review date, "Review overdue" and "Draft" badges. `/staff/knowledge/[slug]`: English/বাংলা toggle (`?lang=bn`), document-control panel (owner, version, last updated, next review), overdue warning. Managers: `/new` and `/[slug]/edit` (zod, review date today or later, slug fixed after creation; version, `updated_at` and the audit row come from the existing triggers). Articles are rendered by a small Markdown subset parser (`src/lib/knowledge/markdown.ts`) into React elements, so raw HTML in an article shows as text. Bangla steps are numbered ১, ২, ৩. Seeded downtime SOP rewritten to be complete (start, paper registration fields, labelling, results, back-entry with search first, who to call): run `npm run seed` to load it.
- **KPI report (SPEC 12).** Migration `20261230100000_kpi_summary.sql`: `public.kpi_summary(p_days)`, `security definer`, managers only, aal2 while manager MFA is enforced, aggregates only (one row per branch + `ALL`). `/staff/dashboard`: 7 / 30 / 90 days, five tiles, per-branch table with CSS bars, definitions, "Prototype figures from synthetic data". Clear messages when the function is missing (run `db push`) or MFA blocks it.
- **Audit log viewer (SPEC 11).** `/staff/audit`: newest first, 50 per page, filters (date range in Dhaka days, role, action, record type; all whitelisted), actor names and branch codes, readable details (changed fields and status moves only), Notifications tab (masked recipients). Shows a warning instead of an empty table when MFA hides the log.
- **Bug fix: migration `20261230090000_fix_settings_policy_recursion.sql`.** The 17 Dec policy "settings update needs aal2 when enforced" queried `app_settings` inside a policy on `app_settings`, so PostgreSQL raised *infinite recursion detected in policy* on every update (test-rls case 20 would fail). The current value is now read through `private.manager_mfa_required()` (security definer). Checked on a local PostgreSQL 16 with all migrations: aal1 manager may update while MFA is off, cannot switch it off while on, aal2 can; receptionist cannot.
- **Demo upkeep.** `src/lib/auth/demo-heal.ts`: if a demo sign-in fails with `invalid_credentials`, the server resets that demo account's password to `SEED_DEMO_PASSWORD`, deletes its MFA factors and retries once. The daily cron restores all six. Demo mode only; logs error codes only.
- **test-rls** cases 23–26 (KPI function denied to a receptionist, aggregates for a manager; drafts hidden from staff, only managers write, edit bumps the version).
- **Docs:** `TEST_PLAN.md`, `SUS.md`, `SECURITY.md`, `TRACEABILITY.md`, `DEMO_SCRIPT.md`, `ARCHITECTURE.md`, `ERD.md`. README updated (only the MFA pages and live email remain "not built").
- Tests: 109 unit tests pass (new: `tests/knowledge.test.ts`, `tests/manager.test.ts`, demo account list). Lint, typecheck and build pass. All new pages checked at 360 px and 1440 px with no page-level horizontal scroll.

### How to test
1. `npx supabase db push` (applies the recursion fix and `kpi_summary`), then `npm run seed`, then `npm run test:rls` → all cases PASS.
2. Any role → Knowledge Hub → search "fasting", then "লেবেল" → open an article → switch to বাংলা.
3. Manager → New article → save → Edit → change the text → version goes up; Audit log shows the "Changed" row.
4. Manager → KPI report → switch 7 / 30 / 90 days.
5. Manager → Audit log → filter by action; open the Notifications tab.

### Known issues
- Manager MFA pages are not built on purpose (shared demo account). MFA is enforced in the database and covered by test-rls.
