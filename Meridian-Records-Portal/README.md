# Meridian Records Portal

Academic prototype for the OTHM Level 5 Extended Diploma in IT, unit "Managing Digital Information", Task 2, criterion 4.3: *implement an improvement to access of information and knowledge in an organisation*.

Meridian Diagnostics is a **fictional** five-branch diagnostic chain in Bangladesh. **All data is synthetic.** The app replaces triple data entry, hand-labelling, re-typing and WhatsApp report sharing with:

- one cross-branch patient record with role-based access (Row Level Security)
- an OTP patient portal for downloading signed reports
- QR verification of every PDF report
- a bilingual (English / Bangla) Knowledge Hub
- a full audit trail

The full specification is in [`docs/SPEC.md`](docs/SPEC.md). The build log, with manual test steps for each part, is in [`docs/PROGRESS.md`](docs/PROGRESS.md).

## Live demo

**https://meridiandiagnostics.vercel.app**

- **Staff:** open *Staff sign in*. In demo mode the login page lists the six demo accounts (receptionist ×2, sample collector, lab technician, pathologist, manager). Click one to sign in. The shared demo password is shown on the same page.
- **Patient portal:** open *Patient portal*. A synthetic demo patient is already filled in. Choose **SMS (Demo)**, and the one-time code appears on screen in a "Demo SMS" box.
- **Report verification:** scan the QR code on any downloaded PDF, or enter its code at `/verify`.

## Suggested walkthrough (about 3 minutes)

1. **Reception (Central):** register a patient with consent. You get a patient ID, an invoice and barcode labels.
2. **Reception (North):** search the new patient ID. It is found across branches, with a branch badge.
3. **Collector → Lab → Pathologist:** mark the sample collected and send it to the lab, import results from the simulated analyser, then e-sign and release.
4. **Patient portal:** log in with the OTP, download the PDF and use *Show to your doctor*.
5. **Verify:** scan the PDF's QR code. The page shows "Valid report".
6. **Knowledge Hub:** search "fasting" and open the article.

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

## Project layout

```
src/app/         routes: staff area, patient portal, verify, privacy, cron
src/components/  UI components
src/lib/         auth, OTP, PDF, audit, i18n, validation, Supabase clients
supabase/        SQL migrations (schema, RLS, workflow, audit, settings)
scripts/         seed and RLS test scripts
tests/           unit tests
docs/            specification, progress log, RLS test results
```

## Security notes

- RLS is enabled on every table (default deny). Each Server Action and Route Handler re-checks the user's role.
- Secrets are kept out of the repository. `.env.example` lists only the variable names.
- Emails never contain health data. They only point to the secure portal.
- The Supabase Free plan has no automatic backups. A production deployment would use a paid tier with daily backups.
