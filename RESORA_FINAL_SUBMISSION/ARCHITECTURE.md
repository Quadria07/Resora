# System Architecture and Security Design

## 1. Technology Stack Selection (24-Hour MVP)

Prioritizing speed of integration, type safety, and clean separation of concerns for three developers:

- **Frontend:** Next.js (App Router) + TypeScript + Tailwind CSS.
- **Backend API & Engine:** Python 3.12 + FastAPI + Pydantic v2, managed with `uv`.
- **Database:** SQLite (local development) / PostgreSQL (deployment) via SQLAlchemy 2.0 ORM with parameterized queries.
- **ML / Analytics:** `scikit-learn`, `pandas`, `numpy` (or transparent Python scorecard fallback), loaded as an in-process module in FastAPI (no separate ML microservice needed for MVP).
- **Authentication:** JWT (`PyJWT` / `python-jose`) with `Argon2id` or `bcrypt` password hashing.
- **Deployment:** Frontend on Vercel; Backend + DB on Render, Railway, or Fly.io.

---

## 2. Component Architecture

```text
+---------------------------------------------------------------+
|                    Frontend (Next.js + TS)                    |
|  - Landing & Auth (/login)                                    |
|  - Applicant Assessment Wizard (/assessments/new)             |
|  - Assessment Detail & Scenario Explorer (/assessments/[id])  |
|  - Reviewer Dashboard & Decision Panel (/reviewer)            |
+------------------------------+--------------------------------+
                               | HTTPS / REST (JSON + Bearer JWT)
                               v
+---------------------------------------------------------------+
|                    Backend API (FastAPI)                      |
|  1. Transport Layer (app/api/):                               |
|     - Request/Response schemas (Pydantic v2, extra="forbid")  |
|     - RBAC dependencies (get_current_user, require_reviewer)  |
|  2. Domain Services (app/services/):                          |
|     - AssessmentService (orchestrates engine + ML + DB)       |
|     - ReviewService (records decisions + audit events)        |
|  3. Calculation & ML Core (app/engine/, app/ml/):             |
|     - ResourceEfficiencyEngine (int minor units + Decimal)    |
|     - DistressScreener (ML model or deterministic scorecard)  |
|  4. Persistence Layer (app/models/, app/db/):                 |
|     - SQLAlchemy models + AuditLog append-only writer         |
+------------------------------+--------------------------------+
                               |
                               v
+---------------------------------------------------------------+
|               Database (SQLite dev / PostgreSQL)              |
|  users | businesses | assessments | resource_items |          |
|  review_decisions | audit_events                              |
+---------------------------------------------------------------+
```

---

## 3. Data Flow

1. **Applicant Submission:**
   - Applicant submits business financials, resource consumption items, and proposed equipment upgrade parameters to `POST /api/v1/assessments`.
   - FastAPI validates all fields via strict Pydantic schemas (`extra="forbid"`, unit bounds enforced).
   - `ResourceEfficiencyEngine` computes monthly/annual savings, amortizing loan payments, baseline vs. post-upgrade DSCR, payback months, and 3 scenarios (Conservative, Base, Stress) using integer minor currency units.
   - `DistressScreener` computes the screening score and top financial ratio drivers.
   - `AssessmentService` persists the business snapshot, resource items, and calculated results inside a single database transaction, and appends an `ASSESSMENT_SUBMITTED` audit event.
2. **Reviewer Evaluation:**
   - Reviewer lists submitted assessments via `GET /api/v1/assessments` (filtered by status).
   - Reviewer inspects full calculation breakdown, provenance tags (`USER_PROVIDED`, `EQUIPMENT_QUOTE`, `BENCHMARK_CONTEXT`, `PROJECTED`), and stress-test outcomes via `GET /api/v1/assessments/{id}`.
   - Reviewer submits a decision (`NEEDS_INFO`, `RECOMMENDED`, `DECLINED`) and rationale via `POST /api/v1/assessments/{id}/decisions`.
   - `ReviewService` records the decision and appends a `REVIEW_DECISION_RECORDED` audit event.

---

## 4. API Boundaries (v1)

| Method | Endpoint | Allowed Roles | Purpose |
|---|---|---|---|
| `GET` | `/healthz` | Public | Liveness check (no secrets or DB details) |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user and issue JWT |
| `GET` | `/api/v1/auth/me` | Authenticated | Return current user profile and role |
| `POST` | `/api/v1/assessments` | `applicant` | Create and calculate a new assessment |
| `GET` | `/api/v1/assessments` | `applicant` (own), `reviewer` (all) | List assessments with role-scoped filtering |
| `GET` | `/api/v1/assessments/{id}` | `applicant` (owner only), `reviewer` | Retrieve full assessment, scenarios, and screening output |
| `POST` | `/api/v1/assessments/{id}/decisions` | `reviewer` | Record review decision and rationale |
| `GET` | `/api/v1/assessments/{id}/audit` | `reviewer` | View tamper-evident audit chain for an assessment |
| `GET` | `/api/v1/benchmarks/outages/{iso3}` | Authenticated | Fetch cached/live World Bank `IC.ELC.OUTG.ZS` context |

---

## 5. Database Schema Overview

- **`users`**: `id` (UUID), `email` (unique), `password_hash`, `full_name`, `role` (`applicant | reviewer | admin`), `created_at`.
- **`assessments`**: `id` (UUID), `owner_user_id` (FK -> `users.id`), `business_name`, `sector`, `country_iso3`, `currency_code`, `monthly_revenue_minor` (BigInt), `monthly_opex_minor` (BigInt), `existing_monthly_debt_service_minor` (BigInt), `existing_total_debt_minor` (BigInt), `proposed_financing_minor` (BigInt), `annual_interest_rate_bps` (Int), `tenor_months` (Int), `dscr_baseline` (Numeric), `dscr_post_base` (Numeric), `screening_score` (Numeric), `status` (`SUBMITTED | NEEDS_INFO | RECOMMENDED | DECLINED`), `created_at`.
- **`resource_items`**: `id` (UUID), `assessment_id` (FK -> `assessments.id`), `resource_type`, `unit_label`, `current_monthly_units` (Numeric), `current_monthly_spend_minor` (BigInt), `proposed_efficiency_gain_pct` (Numeric), `investment_cost_minor` (BigInt), `monthly_savings_minor` (BigInt).
- **`review_decisions`**: `id` (UUID), `assessment_id` (FK -> `assessments.id`), `reviewer_id` (FK -> `users.id`), `decision`, `rationale`, `created_at`.
- **`audit_events`**: `id` (UUID), `assessment_id` (FK -> `assessments.id`), `actor_id` (FK -> `users.id`), `event_type`, `payload_json`, `prev_hash`, `event_hash`, `created_at`.

---

## 6. UI/UX Screen Flow

1. **Entry & Login (`/`, `/login`):** Clear explanation of Resora, demo role switcher or credential login (`Applicant` and `Reviewer`), and disclaimer that Resora is a decision-support tool.
2. **Applicant Dashboard (`/dashboard`):** Summary of submitted assessments and their review statuses, plus a primary CTA to start a new assessment.
3. **Assessment Intake Wizard (`/assessments/new`):**
   - Step 1: Business Profile & Baseline Financials (currency, monthly revenue, operating expenses, existing debt service).
   - Step 2: Resource Consumption & Efficiency Proposal (add electricity, diesel, water, or materials; current spend, proposed % improvement, equipment CapEx, financing terms).
   - Step 3: Live Preview & Submit (shows deterministic savings, DSCR before/after, and 3 scenarios before saving).
4. **Assessment Detail View (`/assessments/[id]`):**
   - KPI strip: Monthly Savings, Simple Payback, Baseline DSCR, Post-Upgrade DSCR.
   - Scenario comparison table (Conservative, Base, Stress).
   - Screening Signal panel (score, tier, top financial ratio drivers, and World Bank outage context).
   - Clear provenance badges (`USER_PROVIDED`, `EQUIPMENT_QUOTE`, `BENCHMARK_CONTEXT`, `PROJECTED`).
5. **Reviewer Dashboard (`/reviewer`):** Queue of submitted assessments sorted by submission time/status, linking to the detail view with an inline Decision & Rationale form and Audit Trail viewer.

---

## 7. Security and Trust Controls

- **Authentication & RBAC:** Passwords hashed with `Argon2id` or `bcrypt` (work factor >= 12). Every protected route checks JWT signature, expiration, and user role. Object-level ownership (`owner_user_id == current_user.id`) is enforced on every applicant query to prevent IDOR/BOLA.
- **Input Validation:** Strict Pydantic v2 schemas (`extra="forbid"`) reject unexpected fields and enforce numeric bounds.
- **Database & Financial Data Protection:** Parameterized SQLAlchemy queries only. Financial figures are never written to stdout/application logs; logs record only `request_id`, `assessment_id`, `user_id`, and HTTP status.
- **Secrets Management:** `JWT_SECRET_KEY` and `DATABASE_URL` loaded from environment variables; `.env` is gitignored and `.env.example` holds only placeholders.
- **Audit Trail Integrity and Limitations:**
  - Each `audit_events` row computes `event_hash = SHA256(prev_hash + assessment_id + actor_id + event_type + payload_json + created_at)`.
  - An integrity check endpoint can recompute the chain and detect row-level tampering or deletion inside the sequence.
  - **Explicit Limitation:** Hash-chaining in an application-managed database does **not** guarantee absolute immutability on its own, because a privileged database administrator could rewrite the entire chain from the genesis row. True immutability would require external write-once storage (e.g., WORM object lock or external timestamping), which is outside the 24-hour MVP scope.

