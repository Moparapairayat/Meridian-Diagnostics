# Architecture

```mermaid
flowchart TB
  subgraph Users
    S[Staff<br/>5 roles]
    P[Patients]
    Q[Public<br/>QR check]
  end

  subgraph App["Next.js 16 web application (Vercel, Singapore)"]
    UI[Pages and Server Components<br/>staff area · patient portal · verify · privacy]
    SA[Server Actions and Route Handlers<br/>zod validation · role check on every action]
    PX[src/proxy.ts<br/>session refresh]
    CR[Daily cron<br/>keep-alive · review reminders · demo upkeep]
  end

  subgraph Security["Security layer"]
    AU[Supabase Auth<br/>staff email + password]
    OTP[Portal OTP<br/>HMAC-hashed, 5 min, single use, lockout]
    RLS[Row Level Security<br/>16 tables, default deny]
  end

  subgraph Data["Supabase (PostgreSQL)"]
    PR[(Patients, orders,<br/>invoices)]
    LR[(Results and<br/>reports)]
    KB[(Knowledge Hub<br/>articles)]
    AL[(Audit log<br/>append-only)]
    ST[[Private storage<br/>PDF reports]]
  end

  EM[Resend email<br/>no health data]

  S --> UI
  P --> UI
  Q --> UI
  UI --> SA
  PX --> AU
  SA --> AU
  SA --> OTP
  SA --> RLS
  RLS --> PR
  RLS --> LR
  RLS --> KB
  PR -. triggers .-> AL
  LR -. triggers .-> AL
  KB -. triggers .-> AL
  SA -- signed URLs --> ST
  SA --> EM
  CR --> KB
```

## How it works

- **Users.** Staff sign in with email and password (the demo uses one button per role). Patients never get a password: they sign in to the portal with their Patient ID, phone number and a one-time code. Anyone can check a report's QR code at `/verify`.
- **Web application.** Next.js renders the pages on the server. Every change goes through a Server Action that validates the input with zod and checks the user's role again, even if the menu already hid the button.
- **Security layer.** Supabase Auth issues the staff session; the server reads it with `getClaims()`. The portal uses its own short session after a correct OTP. In the database, Row Level Security decides row by row what each role may read or change, so a mistake in the app cannot leak data on its own.
- **Data.** One PostgreSQL database holds one record per patient for all five branches. Database triggers number patients and orders, check every status change, keep versions of Knowledge Hub articles and write the audit log, which nobody can edit or delete. PDF reports sit in private storage and are only handed out through short-lived signed links.
- **Email.** Resend sends registration, "report ready" and code emails. They never contain test names or results; they only point to the secure portal. In demo mode only allowlisted addresses receive email.
- **Daily cron.** Keeps the free database awake, emails article owners when a review is due, and in demo mode restores the shared demo accounts.

## Key files

| Part | Where |
|---|---|
| Staff pages | `src/app/staff/**` |
| Patient portal | `src/app/portal/**`, `src/lib/portal/**`, `src/lib/otp/**` |
| Knowledge Hub | `src/app/staff/knowledge/**`, `src/lib/knowledge/**` |
| KPI report and audit viewer | `src/app/staff/dashboard`, `src/app/staff/audit`, `src/lib/kpi.ts`, `src/lib/audit-view.ts` |
| Supabase clients | `src/lib/supabase/{server,client,admin,proxy}.ts` |
| Database | `supabase/migrations/*.sql` |
