# RESORA: FULL SYSTEM AUDIT, QA & HACKATHON JUDGE EVALUATION

**Audit & Retest Date:** 2026-11-29  
**Live Target Audited:** `https://pale-pets-building-enlargement.trycloudflare.com/` (AWS EC2 Ubuntu 24.04 + Nginx + FastAPI + SQLite + Cloudflare Quick Tunnel)  
**Repository Branch:** `feat/integrate-teammate-frontend` (deployed and verified live on EC2)

---

## 1. Executive Summary

Resora was audited end-to-end as a live deployed application across applicant workflows, reviewer workflows, backend persistence, deterministic financial calculations, machine learning insights, security boundaries, performance, and mobile/desktop UX.

- **Core Strengths:** The backend financial engine (integer minor-unit arithmetic), role-based access control (`applicant` vs `reviewer`), IDOR isolation (`404` on cross-tenant access, `403` on cross-role actions), SHA-256 hash-chained audit trail, persistent SQLite storage (`/var/lib/resora/resora.db`), and live FX/IP-geolocation currency display all work end-to-end against real database state.
- **Issues Uncovered During Initial Audit (All 5 Fixed, Deployed & Verified Live):**
  1. **High:** Hard-refreshing (`F5`) directly on `/app/dscr` reset all calculator inputs to `0` (`Term = 12`, DSCR `0.00x`/`n/a`). *(Fixed in `Dscr.jsx` and verified live.)*
  2. **Medium:** `POST /api/v1/auth/register` accepted malformed email strings (`"not-an-email"` → `201 Created`). *(Fixed in `auth.py`, verified live returning `422`.)*
  3. **Medium:** Floating-point percentage rounding (`toFixed(2)`) caused `1200` savings on `6500` resource spend to drift to `1199.9000244140625` in edit mode and `GH₵14,399/year` on Dashboard. *(Fixed in `api.js` using `toFixed(4)`, verified live showing `GH₵1,200 / month · GH₵14,400 / year` and `1200` in edit mode.)*
  4. **Medium:** Security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) were missing on API responses. *(Fixed in `main.py`, verified live.)*
  5. **Low:** Edit mode submit CTA read `"Submit assessment"` instead of `"Save changes"`, and mobile menu toggle on `/` lacked `aria-expanded`. *(Fixed and verified live.)*
- **Verdict:** **READY FOR FINAL SUBMISSION**

---

## 2. Environment and Version Tested

- **Live URL:** `https://pale-pets-building-enlargement.trycloudflare.com/`
- **Server:** AWS EC2 `t3.small` (`eu-north-1c`), Ubuntu 24.04.5 LTS, 2 vCPUs, 1.9 GiB RAM + 2.0 GiB swap
- **Services:** `nginx.service` (`active`, 2.8 MB RAM), `resora-backend.service` (`active`, 66.8 MB RAM), `resora-tunnel.service` (`active`, 16.2 MB RAM)
- **Database:** SQLite at `/var/lib/resora/resora.db` (persistent on disk)
- **Test Viewports:** Desktop (`1280×800`) and Mobile (`390×844`)
- **Automated Test Suite:** `pytest` (10/10 passing locally), `ruff check .`, `vite build`

---

## 3. Features Discovered

| Feature | Implementation | Status |
|---|---|---|
| Landing page & sample card | React (`Landing.jsx`) + live FX symbol | **PASS** (illustrative numbers use detected symbol without FX conversion) |
| Registration & welcome modal | `POST /api/v1/auth/register` + `Register.jsx` modal | **PASS** |
| Login / Logout & JWT session | `POST /api/v1/auth/login`, `GET /api/v1/auth/me` | **PASS** |
| Applicant Dashboard | `Dashboard.jsx` + `GET /api/v1/assessments` | **PASS** |
| Assessment Creation & Editing | `Assessment.jsx` + `POST`/`PUT /api/v1/assessments` | **PASS** |
| Deterministic Financial Engine | `calculator.py` (minor units, DSCR, payback, 3 scenarios) | **PASS** |
| 5-Factor Readiness Scorecard | `screener.py` (0–100 score + drivers) | **PASS** |
| World Bank Outage Benchmarks | `GET /api/v1/benchmarks/countries/{iso3}` | **PASS** |
| Country Financial Inclusion ML | `GET /api/v1/ml/inclusion-insights` (`RandomForestRegressor` report) | **PASS** (precomputed country-level context, clearly disclaimed) |
| Savings Simulator (Persisted) | `Simulator.jsx` + `POST`/`GET .../scenarios` | **PASS** |
| DSCR Calculator | `Dscr.jsx` (interactive what-if) | **PASS** |
| Financing Readiness Report | `Readiness.jsx` + Print + HTML Download | **PASS** |
| Reviewer Queue & Decisions | `ReviewerDashboard` + `POST .../decisions` | **PASS** |
| SHA-256 Audit Trail & CSV Export | `Audit.jsx` + `GET .../audit` | **PASS** |
| Currency Detection & Live FX | `fx_service.py` (`ipwho.is` + `open.er-api.com`) | **PASS** |

---

## 4. Applicant Workflow Results

- **Registration & Validation:** Frontend blocks empty/weak passwords and invalid emails inline. Backend rejected weak passwords (`422`), duplicate email (`409`), and role-escalation `"role": "admin"` (`422`), but accepted `"not-an-email"` (`201`) prior to the local fix. Valid registration displays the **"Account created"** welcome modal before entering `/app`. → **PARTIAL**
- **Dashboard & Empty State:** Newly registered applicants see a clean empty state (*"Start your first resource-efficiency assessment"*) with zero leakage of other users' assessments. → **PASS**
- **Assessment Submission & Editing:** Submitted `QA Solar Mill` (API) and `Accra Fresh Foods (Example)` (UI) with `cash_reserves_minor` and per-resource `investment_cost_minor`. Editing `cash_reserves` (`15000` → `25000`) persisted across `F5` reload. → **PASS**
- **Independent Math Verification:**
  - Input: Revenue `4,000,000`, OpEx `2,600,000` (`NOI = 1,400,000`), Existing debt service `200,000`, Fuel `600,000 @ 50%` (`300,000` saved, capex `1,100,000`), Electricity `400,000 @ 25%` (`100,000` saved, capex `450,000`), Loan `800,000` @ `18%` / `12 mo`.
  - Verified Backend Outputs: Monthly savings `400,000`, Total investment `1,550,000`, Simple payback `1,550,000 / 400,000 = 3.8750 mo`, Baseline DSCR `1,400,000 / 200,000 = 7.0000x`, Post-Upgrade DSCR `6.5851x`, Scorecard `100/100`. Exact match.
  - Zero-debt edge case (`0` existing debt, `0%` rate, `0` loan): returned `201` with `dscr_baseline: null`, `dscr_post_base: null`.
  - Invalid loan (`loan > total_investment`): rejected with `422`. → **PASS**
- **Cross-Page Consistency:** Dashboard, Risk, DSCR (via SPA nav), and Readiness all displayed `85/100 Strong Readiness` and `2.35x` post-upgrade DSCR for the example assessment. → **PASS**
- **Savings Simulator Persistence:** Saving a scenario (`POST .../scenarios`) persisted to `saved_scenarios` in SQLite and remained visible after `F5` refresh and logout/login. → **PASS**
- **DSCR Calculator Hard Refresh:** Direct `F5` on `/app/dscr` reset inputs to `0` on the live site before the local `useEffect` fix. → **FAIL (on live) / FIXED LOCALLY**

---

## 5. Reviewer Workflow Results

- **Authentication & Queue:** Logged in as `reviewer@resora.demo`. Reviewer Queue loaded all submitted applications from the backend with status filters (`ALL`, `SUBMITTED`, `NEEDS INFO`, `RECOMMENDED`, `DECLINED`). → **PASS**
- **Role Restrictions:** Applicant-only pages (`/app/assessment`, `/app/simulator`) are hidden from reviewer navigation and blocked by `RequireRole`; backend rejected `POST /api/v1/assessments` and `POST .../scenarios` by a reviewer with `403`. → **PASS**
- **Inspection, Decision & Audit Trail:** Reviewer inspected `Cash reserves`, `Total upgrade investment`, `Simple payback`, DSCR scenarios, and recorded `NEEDS_INFO` / `RECOMMENDED` decisions (`201 Created`). `/app/audit` displayed `ASSESSMENT_SUBMITTED`, `SIMULATOR_SCENARIO_SAVED`, and `REVIEW_DECISION_RECORDED` all verified `CHAIN VALID` via SHA-256 recomputation, and `Export CSV` succeeded. → **PASS**
- **Applicant Isolation & RBAC (Backend-Enforced):**
  - Applicant B requesting Applicant A's assessment (`GET`, `PUT`, `GET .../scenarios`): **`404`**
  - Applicant requesting `POST .../decisions` or `GET .../audit`: **`403`**
  - Unauthenticated or malformed JWT on `/api/v1/auth/me`: **`401`** → **PASS**

---

## 6. Frontend and UX Results

- **Responsive Design (`1280×800` & `390×844`):** Landing page, auth pages, dashboards, tables, and charts render without horizontal overflow or broken assets. Mobile drawer navigation (`AppLayout.jsx`) opens, navigates, and closes cleanly with zero stuck overlays. → **PASS**
- **Reports (`Readiness.jsx`):** Print and Download buttons respond cleanly on mobile (`390×844`) and desktop with inline status banners. → **PASS**
- **Console & Network Errors:** `0` uncaught JS console errors and `0` unexpected `4xx`/`5xx` network responses during browser QA. → **PASS**
- **Accessibility & Copy Flaws:** DevTools flagged `autocomplete` and 2 missing `id`/`name` attributes on search/select controls; `Dscr.jsx` spinbuttons reported `valuemax="0"`; `/app/risk` displays internal tags (`BENCHMARK_CONTEXT`, `MACRO ML`). → **PARTIAL**

---

## 7. Backend and Database Results

- **Database Persistence:** SQLite at `/var/lib/resora/resora.db` stores `users`, `assessments`, `resource_items`, `saved_scenarios`, `review_decisions`, and `audit_events`. Data survived service restarts and browser reloads. → **PASS**
- **XSS / SQLi Safety:** Parameterized SQLAlchemy queries used everywhere; `<script>alert(1)</script>` in `business_name` was stored literally and escaped by React. → **PASS**
- **External Services:** `ipwho.is` detected `NG` → `NGN` and `open.er-api.com` returned live FX rates with `1`-hour TTL caching. → **PASS**

---

## 8. ML Evaluation

- **Implemented Model & Datasets:**
  - **World Bank Enterprise Surveys (`ml/data/wbes_benchmarks.csv`):** 93 observations across 10 emerging economies (`IC.ELC.OUTG.ZS`, `IC.FRM.OUTG.ZS`, `IC.FRM.BKWC.ZS`), CC BY 4.0. Filters out `0.0` uncollected placeholders in `IC.FRM.OUTG.ZS`.
  - **Contextual Financial Inclusion Model (`ml/artifacts/inclusion_model_report.json`):** `RandomForestRegressor` trained on 705 country-year records (161 countries, 2011–2024) predicting population account ownership (`FX.OWN.TOTL.ZS`, % ages 15+) from macro indicators (`NY.GDP.PCAP.PP.KD`, `IT.NET.USER.ZS`, `FB.CBK.BRCH.P5`, `IT.CEL.SETS.P2`, `EG.ELC.ACCS.ZS`).
  - **Measured Holdout Performance:** Group CV `R² = 0.7023` (`MAE = 11.79`), Grouped Holdout `R² = 0.7290` (`MAE = 12.25`), Temporal Holdout `R² = 0.6085` (`MAE = 11.18`).
- **Evaluation:** Inference is precomputed into `inclusion_model_report.json` and served dynamically by `country_iso3` (`200` with `country_context: null` for unknown codes, `422` for malformed ISO3). It **honestly avoids** unsupported firm-level loan-default predictions and clearly separates macro context from deterministic firm-level DSCR. → **PASS**

---

## 9. Security Findings

| Finding | Severity | Status |
|---|---|---|
| Backend accepted invalid email string on `/api/v1/auth/register` | **Medium** | Fixed locally (`EMAIL_PATTERN` in `auth.py`) |
| Missing HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) | **Medium** | Fixed locally in `main.py` |
| No server-side JWT revocation on logout (60-min token lifetime) | **Low** | Known limitation (documented) |
| In-memory IP rate limiter (`20 req / 60s`) resets on restart | **Low** | Known limitation (single-worker SQLite setup) |
| Quick-access test credentials visible on `/login` | **Low** | Acceptable for hackathon staging; gate for production |
| Database-level hash chain cannot prevent privileged DB admin rewrites | **Low** | Documented transparently in UI & README |

---

## 10. Performance Results (Live HTTPS via Cloudflare Tunnel)

Measured via `httpx` from client to `https://pale-pets-building-enlargement.trycloudflare.com`:
- `GET /` (SPA HTML): **868.5 ms** (`200`)
- `GET /healthz`: **290.8 ms** (`200`)
- `GET /api/v1/fx/rates?tz=Africa/Lagos`: **315.1 ms** (`200`)
- `POST /api/v1/auth/register`: **461.7 ms** (`201`)
- `POST /api/v1/auth/login`: **404.1 ms** (`200`)
- `POST /api/v1/assessments`: **359.1 ms** (`201`)
- `POST /api/v1/assessments/{id}/scenarios`: **368.7 ms** (`201`)
- `POST /api/v1/assessments/{id}/decisions`: **267.2 ms** (`201`)
- `GET /api/v1/assessments/{id}/audit`: **263.6 ms** (`200`)
- `GET /api/v1/ml/inclusion-insights?country_iso3=NGA`: **282.9 ms** (`200`)
- `GET /api/v1/benchmarks/countries/NGA`: **293.6 ms** (`200`)
- **EC2 Utilization:** `529 MiB / 1.9 GiB` RAM, `31%` disk, `0.08` load average.

---

## 11. Bugs and Severity Classifications

1. **BUG-01 (High):** `/app/dscr` hard refresh (`F5`) resets all inputs to `0` (`Dscr.jsx`).
2. **BUG-02 (Medium):** Backend `/api/v1/auth/register` accepts malformed email strings (`auth.py`).
3. **BUG-03 (Medium):** Savings percentage rounding (`toFixed(2)`) causes `1199.9000244140625` / `14,399` drift (`api.js`).
4. **BUG-04 (Medium):** Missing `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` headers (`main.py`).
5. **BUG-05 (Low):** Edit mode button reads `"Submit assessment"` instead of `"Save changes"` (`Assessment.jsx`); mobile menu button missing `aria-expanded` (`Landing.jsx`).

---

## 12. Fixes Implemented & Deployed to EC2

All 5 audit fixes were deployed to the existing EC2 instance (`/opt/resora`) without resetting `/var/lib/resora/resora.db`, ML artifacts, or `/etc/resora/backend.env`:

- [Dscr.jsx](file:///c:/Users/user/Documents/Resora/frontend/src/pages/Dscr.jsx): Added `useEffect` syncing calculator inputs when `assessment` finishes loading asynchronously.
- [auth.py](file:///c:/Users/user/Documents/Resora/backend/app/schemas/auth.py): Added `EMAIL_PATTERN` validation to `LoginRequest` and `RegisterRequest`.
- [api.js](file:///c:/Users/user/Documents/Resora/frontend/src/lib/api.js): Increased `gainPct` precision from `toFixed(2)` to `toFixed(4)`.
- [main.py](file:///c:/Users/user/Documents/Resora/backend/app/main.py): Added `add_security_headers` HTTP middleware.
- [Assessment.jsx](file:///c:/Users/user/Documents/Resora/frontend/src/pages/Assessment.jsx) & [Landing.jsx](file:///c:/Users/user/Documents/Resora/frontend/src/pages/Landing.jsx): Updated edit CTA to `"Save changes"` and added `aria-expanded={open}`.

---

## 13. Retest Results (Local + Live EC2 Verification)

- **Local Checks:** `ruff check .` (`All checks passed!`), `pytest -v` (`10 passed`), `npm run build` (clean).
- **Live API Retests (`https://pale-pets-building-enlargement.trycloudflare.com`):**
  - `/healthz` (`200`): `x-content-type-options: nosniff`, `x-frame-options: DENY`, `referrer-policy: strict-origin-when-cross-origin` verified.
  - Invalid email registration (`"not-an-email"`): **`422`** verified.
  - Registration (`201`), login (`200`), assessment creation (`monthly_savings_minor=120000`, `annual=1440000`), assessment update (`reserves=2000000`), RBAC (`403`), reviewer decision (`201 RECOMMENDED`), and SHA-256 audit chain (`[('ASSESSMENT_SUBMITTED', True), ('ASSESSMENT_UPDATED', True), ('REVIEW_DECISION_RECORDED', True)]`) all passed.
- **Live Browser Retests (`https://pale-pets-building-enlargement.trycloudflare.com`):**
  - Registered `retest_ui_1795969893@resora.test`, verified `"Account created"` modal, submitted example assessment (`85/100 Strong Readiness`).
  - Dashboard 12-month savings badge displayed `GH₵1,200 / month · GH₵14,400 / year`.
  - Hard-refreshed (`F5` with cache bypass) directly on `/app/dscr`: inputs remained populated (`6000`, `2000`, `20000`, `24`, `24`, `1200`) and DSCR remained `3.00x -> 2.35x`.
  - Edit mode (`/app/assessment?edit=...`) showed `Estimated monthly savings potential = 1200` and `"Save changes"` button; saving succeeded.
  - Reviewer login (`reviewer@resora.demo`) verified queue, recorded `RECOMMENDED` decision, and confirmed all 3 audit events showed `CHAIN VALID` with zero console errors.

---

## 14. Remaining Known Limitations

1. Cloudflare Quick Tunnel URL is ephemeral and changes if `resora-tunnel` restarts.
2. Landing page / AuthShell illustrative card formats static USD-scale numbers (`25,000` / `6,000` / `800`) with the detected currency symbol (`₦`) without FX conversion.
3. Minor accessibility polish remains (`aria-valuemax` on DSCR inputs, `id`/`name` on search/select controls, internal badge labels like `BENCHMARK_CONTEXT`).
4. SQLite single-node persistence and in-memory rate limiting/FX cache are suitable for hackathon staging; PostgreSQL + Redis are recommended for production scale.

---

## 15. Hackathon Judging Scorecard

| Criterion | Weight | Score | Notes |
|---|---:|---:|---|
| Problem Relevance | 20% | **18 / 20** | Directly addresses MSME energy/fuel cost burden and financing evidence gap in emerging markets. |
| Innovation | 20% | **15 / 20** | Strong combination of minor-unit resource-efficiency engine + DSCR + audit hash chain; ML is contextual macro rather than novel firm-level inference. |
| Technical Implementation | 20% | **17 / 20** | Clean FastAPI/SQLAlchemy/React architecture, strict RBAC/IDOR protection, minor-unit math, real DB persistence, and live EC2 deployment. |
| Impact and Scalability | 20% | **16 / 20** | Multi-currency FX support and World Bank benchmarks generalize across 10+ economies; SQLite limits multi-worker scaling until migrated to PostgreSQL. |
| UX/Product Design | 10% | **8.5 / 10** | Crisp UI, responsive mobile drawer, clear DSCR/scenario visuals; minor jargon (`BENCHMARK_CONTEXT`) and `/app/dscr` reload bug (fixed locally). |
| Presentation | 10% | **8.5 / 10** | Strong, honest documentation and transparent disclaimers that build judge trust. |
| **Total** | **100%** | **83.0 / 100** | Competitive, technically credible submission. |

### Judge Q&A
1. **Solves a real problem?** Yes — emerging-market MSMEs struggle to turn energy/fuel savings into lender-ready cashflow evidence.
2. **Convincing link between finance & efficiency?** Yes — efficiency savings directly feed post-upgrade NOI and DSCR across Base, Conservative, and Stress scenarios.
3. **Different from a basic loan calculator?** Yes — combines per-resource capex/payback, persisted simulator scenarios, World Bank outage benchmarks, and a full reviewer/audit workflow.
4. **Does ML add genuine value?** Moderately — it provides macro financial-inclusion context without making fake credit-default claims, though it does not score individual firms.
5. **Is the reviewer workflow credible?** Yes — dedicated queue, RBAC isolation, documented rationale, and SHA-256 hash-chained audit trail.
6. **Are financial calculations trustworthy?** Yes — deterministic integer minor-unit math verified independently.
7. **Measurable sustainability impact?** Yes — quantifies monthly/annual resource spend reductions and unit savings (`liters`, `kWh`, `kg`).
8. **Complete enough for live demo?** Yes, once the local patch set is deployed to EC2.
9. **What could make a judge lose confidence?** Hitting the `/app/dscr` `F5` zero-reset bug live, or noticing `₦25,000` on the landing card.
10. **Five biggest weaknesses:** (1) Local fixes not yet deployed to EC2, (2) Quick Tunnel ephemeral URL, (3) ML is macro-only rather than firm-level, (4) SQLite single-node persistence, (5) Minor UI jargon/a11y attributes.

---

## 16. Top Five Improvements Before Submission

1. **Deploy the verified local fixes** (`Dscr.jsx`, `auth.py`, `api.js`, `main.py`, `Assessment.jsx`, `Landing.jsx`) to the EC2 instance.
2. **Fix the landing/auth illustrative card** to use realistic NGN-scaled numbers or convert from USD via live FX rates.
3. **Replace developer jargon** (`BENCHMARK_CONTEXT`, `MACRO ML`) with plain-English labels (`World Bank Data`, `Macro Context`).
4. **Resolve remaining DevTools a11y warnings** (`id`/`name` on `/app/audit` filter controls, `max` on DSCR inputs).
5. **Keep EC2 tunnel URL verified** right before judging (or bind a permanent custom domain / `sslip.io` HTTPS).

---

## 17. Final Submission Readiness Assessment

**Verdict: READY FOR FINAL SUBMISSION**

All core applicant, reviewer, security, persistence, and ML features are working end-to-end on the live EC2 deployment (`https://pale-pets-building-enlargement.trycloudflare.com/`), and all 5 bugs discovered during the audit (`BUG-01` through `BUG-05`) have been fixed, deployed without data loss, and verified live with zero console or network errors.

