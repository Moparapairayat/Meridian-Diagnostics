# Meridian Records Portal

Academic prototype for the OTHM Level 5 Extended Diploma in IT, unit "Managing Digital Information", Task 2, criterion 4.3: *implement an improvement to access of information and knowledge in an organisation*.

Meridian Diagnostics is a **fictional** five-branch diagnostic chain in Bangladesh. **All data is synthetic.** The app replaces triple data entry, hand-labelling, re-typing and WhatsApp report sharing with:

- one cross-branch patient record with role-based access (Row Level Security)
- an order workflow from registration to release: barcode labels, simulated analyser import, pathologist e-sign, re-test and amendment
- signed PDF reports in private storage
- an OTP patient portal (English / Bangla) for downloading those reports
- QR verification of every PDF report
- a bilingual **Knowledge Hub** (`/staff/knowledge`): procedures, test preparation and policies with an owner, a version and a review date, edited by managers only
- an audit trail in the database: every write is logged by triggers, and record views, searches, portal logins and downloads are logged by the app. Managers browse it at `/staff/audit`, with the notification log
- a manager **KPI report** (`/staff/dashboard`): median turnaround, portal delivery, re-test rate, amendments and registrations, per branch

See [Not built yet](#not-built-yet) for the parts of the specification that are still missing.

The full specification is in [`docs/SPEC.md`](docs/SPEC.md). The build log, with manual test steps for each part, is in [`docs/PROGRESS.md`](docs/PROGRESS.md).

## Live demo

**https://meridiandiagnostics.vercel.app**

- **Staff:** open *Staff sign in*, then *Demo sign-in*, and pick a role (receptionist ×2, sample collector, lab technician, pathologist, manager). The server signs you in to that shared demo account; no address or password is shown. Demo accounts cannot change their password.
- **Patient portal:** open *Patient portal*. A synthetic demo patient is already filled in. Choose **SMS (Demo)**, and the one-time code appears on screen in a "Demo SMS" box.
- **Report verification:** scan the QR code on any downloaded PDF, or enter its code at `/verify`.

## Suggested walkthrough (about 4 minutes)

1. **Reception (Central):** register a patient with consent. You get a patient ID, an invoice and barcode labels.
2. **Reception (North):** search the new patient ID. It is found across branches, with a branch badge.
3. **Collector → Lab → Pathologist:** mark the sample collected and send it to the lab, import results from the simulated analyser, then e-sign and release.
4. **Patient portal:** log in with the OTP, download the PDF and use *Show to your doctor*.
5. **Verify:** scan the PDF's QR code. The page shows "Valid report".
6. **Knowledge Hub:** search "fasting" (or "লেবেল"), open the article and switch to বাংলা. Owner, version and review date are shown beside it.
7. **Manager:** open the KPI report, then the Audit log to see every step above recorded.

## Not built yet

- **Manager MFA pages** (`/staff/mfa/*`), on purpose: the demo manager account is shared, so a visitor could enrol their own authenticator and lock everyone else out. Manager MFA is enforced in the database instead (restrictive policies on `audit_log`, `notifications`, `app_settings` and inside `kpi_summary`) and proven by `npm run test:rls` (cases 20–22). `require_manager_mfa` stays off in the demo.
- **Email in the live demo:** the email code and templates exist, but no Resend key is set on the live site, so no email is sent there. Use **SMS (Demo)** for the portal code. In demo mode email only ever goes to the demo inbox or addresses on `EMAIL_ALLOWLIST`.

## Tech stack

Next.js 16 (App Router, TypeScript), Tailwind CSS, Supabase (Postgres, Auth, Storage, RLS), pdf-lib, qrcode, jose, zod, Vitest. Hosted on Vercel in Singapore (`sin1`).

## Run locally

Requirements: Node.js 20.9 or newer and a Supabase project.

```bash
npm install
cp .env.example .env.local    # fill in the values (see the comments in the file)
npx supabase link             # link your Supabase project
npx supabase db push          # apply supabase/migrations
npm run seed                  # demo data (needs DEMO_MODE=true)
npm run dev                   # http://localhost:3000
```

## Checks

| Command | What it does |
|---|---|
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript (`tsc --noEmit`) |
| `npm run test` | Unit tests (Vitest) |
| `npm run test:rls` | Row Level Security tests for every role → [`docs/test-results/rls.md`](docs/test-results/rls.md) |
| `npm run build` | Production build |

## Documents

| File | What it is |
|---|---|
| [`docs/SPEC.md`](docs/SPEC.md) | Full specification |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Architecture diagram and explanation |
| [`docs/ERD.md`](docs/ERD.md) | Database tables and relationships |
| [`docs/SECURITY.md`](docs/SECURITY.md) | Security controls checklist, with where each one lives in the code |
| [`docs/TEST_PLAN.md`](docs/TEST_PLAN.md) | Test plan (automated results and manual steps) |
| [`docs/SUS.md`](docs/SUS.md) | System Usability Scale questionnaire and scoring |
| [`docs/TRACEABILITY.md`](docs/TRACEABILITY.md) | Task 1 improved process (Figure 4) mapped to the prototype |
| [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md) | Live demo script |
| [`docs/PROGRESS.md`](docs/PROGRESS.md) | Build log with manual test steps |
| [`docs/test-results/rls.md`](docs/test-results/rls.md) | Latest RLS test run |

## Project layout

```
src/app/         routes: staff area, patient portal, verify, privacy, cron
src/components/  UI components
src/lib/         auth, OTP, PDF, audit, i18n, validation, Supabase clients
supabase/        SQL migrations (schema, RLS, workflow, audit, settings, KPI)
scripts/         seed and RLS test scripts
tests/           unit tests
docs/            specification, progress log, RLS test results
```

## Security notes

- RLS is enabled on every table (default deny). Each Server Action and Route Handler re-checks the user's role.
- Secrets are kept out of the repository. `.env.example` lists only the variable names.
- Emails never contain health data. They only point to the secure portal.
- A password can only be changed from a real emailed reset link (a short-lived signed cookie set by `/auth/confirm`).
- A "Demo – synthetic data only" banner is shown on every page.
- The shared demo staff accounts repair themselves: if a demo sign-in fails because someone changed the password through the Auth API, the server restores it (and removes any MFA factor). The daily cron does the same.
- The Supabase Free plan has no automatic backups. A production deployment would use a paid tier with daily backups.
