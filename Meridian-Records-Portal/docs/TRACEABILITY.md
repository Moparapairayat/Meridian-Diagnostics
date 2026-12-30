# Traceability: Task 1 improved process → prototype

How each step of the improved process in the Task 1 report (Figure 4) is carried out in the Meridian Records Portal (SPEC 19). All data is synthetic.

| Figure 4 step / element | Where it happens in the prototype | Status |
|---|---|---|
| Register once: unique patient ID created | `/staff/register`; the database trigger generates `patient_code` (`MD-YYYY-NNNNN`) | Built |
| Invoice generated automatically | `public.create_order()` creates the order, items, barcodes and invoice in one transaction | Built |
| Collect sample; barcode label from patient ID | `/staff/collection`, printable labels at `/staff/labels/[orderId]` | Built |
| Send sample to lab | Status `collected` → `in_lab` (checked by the status trigger) | Built |
| Analyser sends result to system automatically | `/staff/lab` → "Import from analyser (simulated)" | Built (simulated) |
| Review and e-sign in system; result OK? | `/staff/review` → E-sign & release | Built |
| No: re-test (rework loop) | `resulted` → `in_lab`, `retest_count` + reason; `retest_requested` notification | Built |
| Release report to portal | E-sign → PDF in private storage, QR verify code; `report_ready` notification | Built |
| Log in with one-time password and download report | `/portal` (SMS demo or email OTP) → signed-URL download | Built (SMS is a demo) |
| Single patient record, searchable across all five branches | `/staff/search` (code, phone or name; branch badge) | Built |
| Role-based access | Row Level Security on all 16 tables + role-based menus and server checks | Built |
| Audit log: every access recorded | Triggers record every write; the app records views, searches, portal logins and downloads; managers browse it at `/staff/audit` | Built |
| Codified knowledge (SOPs, preparation, policies) | Knowledge Hub `/staff/knowledge`: bilingual articles with owner, version, review date and an overdue badge | Built |
| Pilot KPIs (Task 1, section 2.4) | `/staff/dashboard` from `public.kpi_summary()` | Built |
| Daily backup | Not on the Supabase Free plan. A production deployment would use a paid tier with daily backups. | Out of scope (stated) |
| Arrive or book online | Existing booking channel | Out of scope |
| Retired: Excel sheets, paper registers, WhatsApp | No spreadsheet export of patient lists, no WhatsApp sharing; emails carry no health data | Built (by design) |

## Task 2 criteria

| Criterion | Evidence in the prototype |
|---|---|
| 4.1 Existing approaches to collection, formatting, storage and dissemination | Replaced steps above; downtime SOP in the Knowledge Hub keeps a paper fallback |
| 4.2 Strategy | Capture once (register), standardise (codes, barcodes, controlled articles), centralise (one database with RLS), share securely (portal + OTP, QR verify) |
| 4.3 Implement an improvement to access to information and knowledge | Cross-branch search and patient portal (information); Knowledge Hub (knowledge); audit log and KPI report (control and measurement) |
