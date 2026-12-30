# Entity relationship diagram

All 16 tables in the `public` schema (RLS on every one). `auth.users` belongs to Supabase Auth. Key columns only.

```mermaid
erDiagram
  branches ||--o{ staff_profiles : "employs"
  branches ||--o{ patients : "registers"
  branches ||--o{ orders : "takes"
  staff_profiles ||--o{ kb_articles : "owns"
  patients ||--o{ orders : "has"
  patients ||--o{ portal_otps : "gets codes"
  patients ||--o| portal_locks : "may be locked"
  patients ||--o{ notifications : "is told"
  orders ||--|{ order_items : "contains"
  orders ||--|| invoices : "billed by"
  orders ||--o{ reports : "released as"
  order_items ||--o{ results : "measured as"
  test_catalog ||--o{ order_items : "ordered as"
  test_catalog ||--|{ test_analytes : "measures"

  branches {
    uuid id PK
    text name
    text code "CEN, NOR, ..."
  }
  staff_profiles {
    uuid user_id PK "auth.users.id"
    text full_name
    text role "5 staff roles"
    uuid branch_id FK
    boolean active
  }
  test_catalog {
    text code PK
    text name
    int price_bdt
    text prep_en
    text prep_bn
  }
  test_analytes {
    uuid id PK
    text test_code FK
    text analyte
    numeric ref_low
    numeric ref_high
  }
  patients {
    uuid id PK
    text patient_code "MD-YYYY-NNNNN"
    text full_name
    text phone
    boolean email_opt_in
    uuid registered_branch_id FK
    timestamptz consent_given_at
  }
  orders {
    uuid id PK
    text order_no "ORD-YYYY-NNNNNN"
    uuid patient_id FK
    uuid branch_id FK
    text status "registered to downloaded"
    int retest_count
    timestamptz released_at
  }
  order_items {
    uuid id PK
    uuid order_id FK
    text test_code FK
    text sample_barcode
  }
  invoices {
    uuid id PK
    uuid order_id FK
    int amount_bdt
  }
  results {
    uuid id PK
    uuid order_item_id FK
    text analyte
    numeric value
    text flag "L N H"
    text source "analyser or manual_correction"
  }
  reports {
    uuid id PK
    uuid order_id FK
    int version
    text status "released or superseded"
    text verify_code "QR"
    text pdf_path
  }
  portal_otps {
    uuid id PK
    uuid patient_id FK
    text code_hash "HMAC, never the code"
    timestamptz expires_at
    int attempts
  }
  portal_locks {
    uuid patient_id PK
    timestamptz locked_until
  }
  notifications {
    uuid id PK
    text type
    text channel
    text recipient_masked
    text status
  }
  kb_articles {
    uuid id PK
    text slug
    text category
    text title_en
    text title_bn
    uuid owner_id FK
    int version
    date review_date
    boolean published
  }
  audit_log {
    bigint id PK
    timestamptz at
    uuid actor_id
    text actor_role
    text action
    text table_name
    uuid record_id
    jsonb details "column names only"
  }
  app_settings {
    int id PK "always 1"
    boolean require_manager_mfa
  }
```

`audit_log` and `app_settings` have no foreign keys on purpose: the audit log must keep rows even after the record they describe is gone, and there is only one settings row.
