# Live demo script

SPEC 20, updated for the current demo (role buttons for staff sign-in, SMS demo codes). Live site: https://meridiandiagnostics.vercel.app

## Before the presentation (10 minutes earlier)

1. Open the live site in a private window and check the black "Demo – synthetic data only" bar is at the top.
2. Staff sign in → Demo sign-in → Manager. Open the KPI report once (this also wakes the database).
3. Keep three tabs ready: Staff sign in, `/portal`, `/verify`.
4. Have the phone ready to scan a QR code.

## Short demo for the 10-minute presentation (about 2 minutes)

1. **Search across branches (information access).** Demo sign-in → *Receptionist (North)* → Search a Central Patient ID. Point at the branch badge: "one record, visible from every branch".
2. **Knowledge Hub (knowledge access).** Search "fasting" → open the article → switch to **বাংলা**. Point at the owner, version and review date, and the "Review overdue" badge on the labelling SOP.
3. **Patient portal.** `/portal` → **SMS (Demo)** → type the code from the Demo SMS box → download the PDF.
4. **Verify.** Scan the QR code on the PDF → "Valid report".
5. **Control.** Demo sign-in → *Manager* → Audit log: the search, the portal login and the download you just did are all there.

## Full walkthrough (about 4 minutes, for the viva)

1. *Receptionist (Central)*: register a patient with consent → Patient ID, invoice, barcode labels.
2. *Receptionist (North)*: search the new Patient ID → found instantly.
3. *Sample collector* → collected → send to lab. *Lab technician* → Import from analyser. *Pathologist* → E-sign & release (or Request re-test to show the rework loop).
4. `/portal` in Bangla → SMS (Demo) → OTP → download the PDF.
5. Scan the QR code → "Valid report".
6. Knowledge Hub → search "fasting" → open → Bangla.
7. *Manager* → KPI report (7 / 30 / 90 days) → Audit log (filter by action) → Notifications tab.

## If something goes wrong

- **Email is slow or not set up:** use **SMS (Demo)**. The code appears on screen.
- **A demo sign-in fails once:** click it again. The server repairs the shared demo account by itself.
- **The site is slow on the first click:** the free database was asleep; wait 10 seconds.
- **No internet:** show the screenshots in the slides (Figures 2–4) and the backup video.
