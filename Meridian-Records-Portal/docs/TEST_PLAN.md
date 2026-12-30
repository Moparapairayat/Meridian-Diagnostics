# Test plan

SPEC 18.2. All data is synthetic.

- **Automated** rows were run by script. The unit-test results below are from 30 Dec 2026 (109 tests in 10 files, all passing). RLS rows come from `npm run test:rls`, whose latest run is in [`test-results/rls.md`](test-results/rls.md).
- **Manual** rows are filled in by the student after running the steps on the live site. Save each screenshot in `docs/evidence/` with the file name given.

How to run the automated checks: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run test:rls`, `npm run build`.

## Automated

| ID | Area | Steps | Expected | Actual | Pass/Fail | Evidence |
|---|---|---|---|---|---|---|
| A1 | Unit tests | `npm run test` | All pass | 109 of 109 passed (30 Dec 2026) | Pass | terminal output |
| A2 | Lint and types | `npm run lint`, `npm run typecheck` | No errors | No errors (30 Dec 2026) | Pass | terminal output |
| A3 | Build | `npm run build` | Build succeeds | Succeeded (30 Dec 2026) | Pass | terminal output |
| A4 | OTP rules (unit) | `tests/otp.test.ts` | HMAC storage, 5-minute expiry, 60-second resend, 3 codes per 15 minutes, lock on the 5th wrong attempt | As expected | Pass | `tests/otp.test.ts` |
| A5 | Email content (unit) | `tests/email.test.ts` | `report_ready` email has no test names or result values | As expected | Pass | `tests/email.test.ts` |
| A6 | Knowledge Hub rules (unit) | `tests/knowledge.test.ts` | Search input cleaned; overdue rule; form validation; HTML shown as text | As expected | Pass | `tests/knowledge.test.ts` |
| R1–R11 | RLS minimum set | `npm run test:rls` | SPEC 18.1 cases 1–11 all PASS | | | `test-results/rls.md` |
| R20–R22 | Manager MFA in the database | `npm run test:rls` | aal1 manager cannot switch MFA off or read the audit log while MFA is on | | | `test-results/rls.md` |
| R23–R24 | KPI function | `npm run test:rls` | Receptionist denied; manager gets 6 aggregate rows | | | `test-results/rls.md` |
| R25–R26 | Knowledge Hub in the database | `npm run test:rls` | Drafts hidden from staff; only managers write; edit makes version 2 | | | `test-results/rls.md` |

## Manual

| ID | Area | Steps | Expected | Actual | Pass/Fail | Evidence |
|---|---|---|---|---|---|---|
| M1 | Register once | Demo sign-in as Receptionist (Central) → Register a patient with consent | Patient ID `MD-…`, invoice and barcode labels shown | | | `m1-register.png` |
| M2 | Cross-branch search | Demo sign-in as Receptionist (North) → search the new Patient ID; time it with a stopwatch | Found with the Central branch badge, in under 5 seconds (old process: phone call to the other branch) | | | `m2-search.png` |
| M3 | Workflow | Collector → collected → send to lab; Lab → import; Pathologist → e-sign & release | Status moves step by step; PDF created | | | `m3-release.png` |
| M4 | Re-test loop | Pathologist → Request re-test with a reason | Order returns to the lab worklist marked "Re-test" | | | `m4-retest.png` |
| M5 | OTP portal login | `/portal` → SMS (Demo) → enter the code | Signed in; report list shown | | | `m5-portal.png` |
| M6 | OTP expiry | Request a code, wait 5 minutes, enter it | "Code expired" | | | `m6-expired.png` |
| M7 | OTP single use | Sign in with a code, log out, try the same code | Refused | | | `m7-single-use.png` |
| M8 | OTP lockout | Enter a wrong code 5 times | Locked for 15 minutes; `portal_locked` in the audit log | | | `m8-lockout.png` |
| M9 | OTP resend | Ask for a new code at once | Blocked for 60 seconds | | | `m9-resend.png` |
| M10 | Email delivery (if a Resend key is set) | Choose Email on `/portal` | Code arrives; the screen shows a masked address only (`r***@…`) | | | `m10-email.png` |
| M11 | `report_ready` email | Release a report for a patient with email opt-in | Email says a report is ready, with no test names or results | | | `m11-email.png` |
| M12 | QR verification | Scan the QR code on the PDF | "Valid report", patient initials only | | | `m12-verify.png` |
| M13 | Bangla | Switch `/portal` and a Knowledge Hub article to বাংলা | All text in Bangla; Bangla numbering in steps | | | `m13-bangla.png` |
| M14 | Knowledge Hub search | Search "fasting", then "লেবেল" | Matching articles in both languages | | | `m14-kb-search.png` |
| M15 | Knowledge Hub control | Open an article | Owner, version, last updated, review date; overdue badge where due | | | `m15-kb-article.png` |
| M16 | Knowledge Hub editing | As Manager → Edit an article → change the text → Save | Version goes up by 1; "Changed" row in the audit log | | | `m16-kb-edit.png` |
| M17 | Knowledge Hub access | As Lab technician, open `/staff/knowledge/new` | "You do not have access to this page" | | | `m17-kb-forbidden.png` |
| M18 | KPI report | As Manager → KPI report, switch 7 / 30 / 90 days | Tiles and branch table change; "Prototype figures from synthetic data" | | | `m18-kpi.png` |
| M19 | Audit entries | As Manager → Audit log → filter Action = Opened patient record, then Portal download, then Wrong portal code | Rows for the steps above | | | `m19-audit.png` |
| M20 | Role menus | Sign in as each role | Each role sees only its own screens | | | `m20-roles.png` |
| M21 | Idle timeout | Leave a staff page for 15 minutes | Signed out with "Signed out for security" | | | `m21-idle.png` |
| M22 | Mobile 360 px | Chrome DevTools, 360 × 800: Knowledge Hub, KPI report, portal, lab worklist | No sideways scrolling of the page (wide tables scroll inside their card) | | | `m22-mobile.png` |
| M23 | Keyboard only | Use Tab / Shift+Tab / Enter only: sign in, search, open an article | Visible focus on every control; everything reachable | | | `m23-keyboard.png` |

Note: a local PostgreSQL 16 run of all migrations on 30 Dec 2026 found and fixed a recursion error in the `app_settings` policy (see `SECURITY.md`). The same local run confirmed the KPI figures by hand on a small data set (median turnaround, delivery, re-test and amendment rates).
