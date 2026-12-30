# Security checklist

SPEC section 7 as a checklist. Each ticked item says where the control lives. Unticked items are open, with the reason.

## 7.1 Row Level Security

- [x] RLS enabled on every table in `public` (16 of 16): `supabase/migrations/20261109100100_rls.sql`
- [x] Default deny; only the policies in the SPEC 4 matrix exist: same file
- [x] Helper functions in the `private` schema, `security definer`, `set search_path = ''`: `private.staff_role()`, `private.staff_branch()`, `private.is_staff()`, `private.manager_mfa_required()`
- [x] Calls wrapped as `(select …)` in policies for performance
- [x] `results`: read only by lab technician and pathologist; insert only by lab technician on `in_lab` orders
- [x] Receptionists insert patients and orders only for their own branch (`with check`)
- [x] No views over protected tables (so no `security_invoker` risk)
- [x] `anon` has no table access; portal and verify page use the admin client on the server only
- [x] `kb_articles`: all staff read published, managers read drafts and write, nobody deletes
- [x] `app_settings`: staff read, managers update (aal2 while MFA is enforced): `20261230090000_fix_settings_policy_recursion.sql`
- [x] `portal_otps`, `portal_locks`: no client policies (admin client only)
- [x] `notifications`: manager read + restrictive aal2 policy; writes by the admin client only

## 7.2 Secrets

- [x] Secrets only in `.env.local` (git-ignored) and Vercel environment variables; `.env.example` lists names only
- [x] Only `NEXT_PUBLIC_*` values: Supabase URL, publishable key, app URL, demo flag
- [x] The secret key is used only in `src/lib/supabase/admin.ts` (server-only) and `scripts/`
- [x] Logs record error codes only: no emails, passwords, OTP codes, query text or personal data
- [x] Demo staff password and addresses never reach the browser (`src/app/login/actions.ts` `demoSignIn`)

## 7.3 Audit log

- [x] Write trigger on patients, orders, results, reports, invoices, kb_articles, staff_profiles and app_settings: `private.audit_row_change()` in `20261109100300_audit.sql`
- [x] `details` holds only changed column names and status moves (data minimisation)
- [x] Reads logged by the app: `view_patient`, `search` (kind + count, never the query), `view_results`, `view_report`, `portal_login`, `portal_download`, `portal_otp_failed`, `portal_locked`, `verify_report`: `src/lib/audit.ts`, `src/lib/audit-admin.ts`
- [x] Append-only: insert/update/delete/truncate revoked, plus an immutability trigger that also blocks the service role
- [x] Managers read it at `/staff/audit` (filters by date, role, action, record type; notification log tab)

## 7.4 Manager MFA

- [x] Database enforcement: restrictive aal2 policies on `audit_log` and `notifications` while `require_manager_mfa` is on
- [x] An aal1 manager cannot switch MFA off (restrictive policy on `app_settings`; fixed on 30 Dec 2026, see below)
- [x] `kpi_summary()` checks aal2 while MFA is enforced
- [ ] MFA pages (`/staff/mfa/setup`, `/staff/mfa/verify`): **not built on purpose.** The demo manager account is shared; a visitor could enrol an authenticator and lock others out. `require_manager_mfa` stays off in the demo. Evidence: `npm run test:rls` cases 20–22.

## 7.5 Consent and privacy

- [x] Required consent checkbox on registration; `consent_given_at` and `consent_version` stored: `src/app/staff/register/RegisterForm.tsx`
- [x] Separate optional email opt-in, unticked by default
- [x] Public bilingual privacy notice: `/privacy`

## 7.6 Other controls

- [x] 15-minute idle sign-out (client timer + server re-check): `src/components/staff/IdleTimeout.tsx`, `src/lib/auth/staff.ts`
- [x] Security headers (CSP `frame-ancestors 'none'`, `nosniff`, referrer policy, permissions policy): `next.config.ts`
- [x] zod validation in every Server Action; generic error messages
- [x] Server authorisation with `getClaims()` (verified JWT), never `getSession()`
- [x] Open-redirect protection on `next` parameters: `safeNextPath()` in `src/lib/auth/roles.ts`
- [x] Password change only from a real emailed link (signed 10-minute cookie): `src/lib/auth/reset-gate.ts`
- [x] Demo banner on every page: `src/components/DemoBanner.tsx`
- [x] Demo mode email allowlist: `src/lib/email/allowlist.ts`
- [x] Shared demo accounts self-heal (password reset + MFA factors removed) on a failed demo sign-in and daily: `src/lib/auth/demo-heal.ts`
- [x] Knowledge Hub articles rendered without raw HTML (`src/lib/knowledge/markdown.ts`); search input stripped to letters, digits, spaces and hyphens before the database filter
- [x] No backup claim: the Free plan has no automatic backups; production would use a paid tier

## Fixes found by review

| Date | Problem | Fix |
|---|---|---|
| 17 Dec 2026 | Demo login page showed the demo addresses and shared password | Role buttons; credentials stay on the server |
| 17 Dec 2026 | Any signed-in user could open `/reset-password` | Signed reset cookie from `/auth/confirm` required |
| 17 Dec 2026 | Demo mode could email any address | Allowlist |
| 30 Dec 2026 | The 17 Dec `app_settings` aal2 policy queried its own table, so PostgreSQL raised "infinite recursion detected in policy" on **every** update of `app_settings` | New migration reads the setting through a `security definer` helper; tested on a local PostgreSQL 16 with all migrations |
| 30 Dec 2026 | A visitor could change a shared demo password through the Auth API and break the demo | Self-healing demo accounts |
