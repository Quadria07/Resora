# Resora

**Sustainable MSME Finance and Resource-Efficiency Assessment Platform**

Built for the **10Alytics Global Hackathon 2026** (Finance Track | UN SDG 12: Responsible Consumption and Production).

---

## Overview

Micro, Small, and Medium Enterprises (MSMEs) in emerging markets often face high operating expenses driven by inefficient electricity use, diesel generator fuel, water loss, and material waste. Upgrading to efficient equipment can lower operating costs, but MSMEs struggle to translate technical savings into structured cashflow and debt-service evidence that financing reviewers can evaluate.

Resora connects **resource-efficiency quantification** with **transparent financial readiness assessment**:

1. **Structured MSME Intake:** Captures baseline financials (revenue, operating expenses, existing debt, cash reserves) alongside resource spend and actual per-resource upgrade investment costs.
2. **Deterministic Financial Engine:** Computes projected monthly/annual savings, amortizing loan installments, simple payback period, and before/after Debt Service Coverage Ratio (DSCR) across **Conservative**, **Base**, and **Stress** scenarios using exact integer minor currency units (`BigInteger` / `int`).
3. **Transparent Readiness Scorecard & Macro Context:** Pairs a deterministic 0–100 5-factor readiness scorecard with verified World Bank Enterprise Surveys outage benchmarks and a country-level financial inclusion ML context model.
4. **Role-Based Reviewer Workspace & Audit Trail:** Gives financing reviewers a dedicated application queue, side-by-side scenario inspection, documented decision recording (`RECOMMENDED`, `NEEDS_INFO`, `DECLINED`), and a SHA-256 hash-chained audit log.

> **Disclaimer:** Resora is a **decision-support platform**, not a bank lending decision or credit-underwriting engine. It does not automatically approve loans, guarantee financing, or predict individual firm loan default.

---

## Target Users

- **MSME Business Owners (Applicants):** Emerging-market small and medium businesses seeking to quantify energy, fuel, and material savings and present lender-ready DSCR and payback evidence.
- **Financing Reviewers & Green Credit Analysts:** Reviewers evaluating MSME efficiency proposals, inspecting sensitivity scenarios, recording documented decisions, and auditing decision trails.

---

## Technology Stack (Verified)

### Frontend (`frontend/`)
- **Language & Runtime:** JavaScript (ES Modules), Node.js 20+
- **Framework & Build Tool:** React `^18.3.1`, Vite `^5.4.11` (`@vitejs/plugin-react`)
- **Routing & HTTP:** `react-router-dom` `^6.28.0`, `axios` `^1.7.9`
- **Styling & UI:** Tailwind CSS `^3.4.17`, PostCSS, Autoprefixer, `lucide-react` `^0.462.0`, `framer-motion` `^11.11.17`
- **Data Visualization:** `recharts` `^2.13.3`

### Backend (`backend/`)
- **Language & Runtime:** Python `>=3.12`
- **Web Framework & Server:** FastAPI `>=0.115.0`, Uvicorn `>=0.32.0` (`uvicorn[standard]`)
- **Validation & Settings:** Pydantic `>=2.9.0`, `pydantic-settings` `>=2.6.0`
- **ORM & Database:** SQLAlchemy `>=2.0.35` with SQLite (`resora_dev.db` locally; `/var/lib/resora/resora.db` on EC2)
- **Authentication & Security:** `pyjwt` `>=2.9.0` (HS256), `pwdlib[argon2]` `>=0.2.1` (Argon2id password hashing)
- **HTTP Client (FX & Geolocation):** `httpx` `>=0.27.2`
- **Dev & Quality:** `pytest` `>=8.3.0`, `ruff` `>=0.7.0`

### ML & Data (`ml/` & `backend/app/ml/`)
- **Libraries:** `scikit-learn` `>=1.5.0`, `pandas` `>=2.2.0`
- **Artifacts:** Precomputed `RandomForestRegressor` pipeline (`inclusion_pipeline.joblib`), evaluation report (`inclusion_model_report.json`), and World Bank Enterprise Surveys CSV (`wbes_benchmarks.csv`)

### Deployment (`deploy/` & `frontend/vercel.json`)
- **Frontend Hosting:** Vercel Edge CDN (`https://resora-app.vercel.app/`, proxying `/api/*` and `/healthz` via `frontend/vercel.json`)
- **Backend Compute:** AWS EC2 Ubuntu 24.04 LTS (`t3.small`)
- **Reverse Proxy & Static Serving:** Nginx
- **Process Management:** `systemd` (`resora-backend.service`, `resora-tunnel.service`)
- **Public HTTPS Tunnel:** Cloudflare Quick Tunnel (`cloudflared`)

---

## Demo Access for Judges & Evaluators

For hackathon evaluation on `https://resora-app.vercel.app/login`, two seeded demo accounts are available via the **Quick Access** buttons (or standard login):
- **MSME Applicant:** `applicant@resora.demo` / `ResoraDemo123!`
- **Financing Reviewer:** `reviewer@resora.demo` / `ResoraReview123!`

*(Note: Self-registration at `/register` always creates an isolated `applicant` account; reviewer accounts are pre-provisioned.)*

---

## Architecture

```text
User Browser (HTTPS)
   │
   ▼
Cloudflare Quick Tunnel (cloudflared)
   │
   ▼
Nginx (127.0.0.1:80)
   ├── /            ──▶ React/Vite SPA static bundle (/var/www/resora)
   └── /api/, /healthz ──▶ FastAPI + Uvicorn (127.0.0.1:8000)
                              ├── Deterministic Financial Engine (calculator.py)
                              ├── 5-Factor Readiness Scorecard (screener.py)
                              ├── World Bank Benchmarks & Inclusion ML (ml/)
                              ├── Live FX & IP Geolocation (fx_service.py)
                              └── SQLite Persistent DB (/var/lib/resora/resora.db)
```

### Component Responsibilities
- **Frontend (`frontend/src/`):** Provides the public landing page, registration (with post-signup welcome modal), login, role-guarded applicant and reviewer workspaces, interactive DSCR sensitivity calculator, savings simulator, multi-currency display switcher, and audit log viewer. In production builds, API requests use same-origin relative `/api/v1/...` paths routed through Nginx.
- **Backend (`backend/app/`):** Enforces JWT authentication, Argon2id password hashing, role-based access control (`applicant`, `reviewer`, `admin`), IDOR protections, strict Pydantic schema validation (`extra="forbid"`), deterministic integer-minor-unit financial math, SHA-256 hash-chained audit logging, and startup schema migrations.
- **Database (`SQLite`):** Stores five relational tables in a persistent file:
  - `users` — User accounts, Argon2id password hashes, and roles
  - `assessments` — Business profiles, minor-unit financial inputs, `cash_reserves_minor`, computed savings/DSCR/payback, `scenarios_json`, `scorecard_json`, and status
  - `resource_items` — Per-resource baseline consumption, spend, efficiency gain %, actual `investment_cost_minor`, and projected savings
  - `saved_scenarios` — Persisted Savings Simulator targets, computed savings, and post-upgrade DSCR per assessment
  - `review_decisions` — Reviewer decisions (`RECOMMENDED`, `NEEDS_INFO`, `DECLINED`) and documented rationale
  - `audit_events` — Append-only SHA-256 hash-chained audit trail (`ASSESSMENT_SUBMITTED`, `ASSESSMENT_UPDATED`, `SIMULATOR_SCENARIO_SAVED`, `REVIEW_DECISION_RECORDED`)
- **ML & Benchmarks (`ml/`):** Supplies country-level infrastructure outage context and macro financial inclusion insights (`BENCHMARK_CONTEXT`) strictly separated from firm-level financial calculations.

---

## Project Directory Structure

```text
Resora/
├── backend/
│   ├── app/
│   │   ├── api/                 # FastAPI route handlers & RBAC dependencies
│   │   ├── core/                # Settings, JWT/Argon2id security, IP rate limiter
│   │   ├── db/                  # SQLAlchemy session, safe migrations, dev seeding
│   │   ├── engine/              # Deterministic resource-efficiency & DSCR engine
│   │   ├── ml/                  # 5-factor scorecard, WBES loader, inclusion insights
│   │   ├── models/              # SQLAlchemy ORM models
│   │   ├── schemas/             # Strict Pydantic v2 request/response schemas
│   │   ├── services/            # Assessment, audit hash-chain, FX/geolocation services
│   │   └── main.py              # FastAPI app, lifespan, CORS, router registration
│   ├── tests/                   # Unit, FX, health, and end-to-end API/RBAC tests
│   └── pyproject.toml
├── frontend/
│   ├── src/
│   │   ├── components/          # AppLayout, AuthShell, Role Guards, shared UI primitives
│   │   ├── context/             # AppContext (auth, assessments, scenarios, FX state)
│   │   ├── lib/                 # API client, currency formatting, client what-if math, seed example
│   │   └── pages/               # Landing, Login, Register, Dashboard, Assessment, Risk, Simulator, Dscr, Readiness, Audit
│   ├── .env.example
│   └── package.json
├── ml/
│   ├── artifacts/               # inclusion_model_report.json, inclusion_pipeline.joblib
│   ├── data/                    # wbes_benchmarks.csv, wdi_findex_inclusion.csv
│   ├── fetch_wbes_benchmarks.py
│   └── train_inclusion_model.py
├── deploy/
│   ├── nginx-resora.conf        # Nginx SPA + /api/ reverse proxy config
│   ├── resora-backend.service   # systemd unit for FastAPI
│   ├── resora-tunnel.service    # systemd unit for Cloudflare Quick Tunnel
│   └── setup_ubuntu.sh          # Ubuntu 24.04 EC2 provisioning & deployment script
├── .env.example
└── README.md
```

---

## Implemented Features & Workflows

### 1. Applicant Workflow
- **Registration & Onboarding:** Self-registration creates an `applicant` account (`role` is server-enforced), shows a welcome modal summarizing the 3-step workflow, and isolates each applicant to only their own assessments.
- **Business & Resource Assessment:** Capture monthly revenue, operating expenses, existing debt, cash reserves, proposed loan terms, and per-resource spend + upgrade investment costs (fuel/diesel, electricity, materials). Supports editing while status is `SUBMITTED` or `NEEDS_INFO`.
- **Dashboard & Financial Overview:** Displays monthly revenue, operating expenses, net cash flow, readiness score (`0–100`), baseline vs. post-upgrade DSCR, expense breakdown charts, and 12-month savings projections.
- **Risk Analysis & Country Context:** Shows the 5-factor readiness drivers, World Bank Enterprise Surveys outage indicators for the selected country, and macro financial inclusion context.
- **Savings Simulator (Persisted):** Interactive sliders for target fuel, electricity, and material spend. Users can preview temporary adjustments or click **Save scenario** to persist scenarios to the `saved_scenarios` table and audit log.
- **DSCR Calculator:** Interactive what-if sensitivity tool pre-loaded from the active assessment's cash flow, debt, loan, and savings figures.
- **Financing Readiness Report:** Printable summary displaying baseline/post-upgrade DSCR, cash reserves, total upgrade investment, simple payback period, Conservative/Base/Stress sensitivity scenarios, and backend scorecard drivers.

### 2. Financing Reviewer Workflow
- **Dedicated Reviewer Queue:** Reviewers (`reviewer` / `admin`) land on a backend-powered application queue with summary counts (`Total`, `Pending Review`, `Recommended`, `Declined`) and status filters. Applicant-only routes (`/app/assessment`, `/app/simulator`) are hidden and blocked by role guards.
- **Application Inspection & Decisioning:** Reviewers open any submitted assessment, inspect DSCR scenarios, benchmarks, and cash reserves, and record a decision (`RECOMMENDED`, `NEEDS_INFO`, or `DECLINED`) with a mandatory rationale (`>= 10` characters).
- **Tamper-Evident Audit Trail:** Every submission, update, saved scenario, and review decision appends a SHA-256 hash-chained `AuditEvent`. Reviewers can inspect the chain (`CHAIN VALID` / `TAMPERED`) and export CSV logs.

### 3. International Currency & Live FX Display
- Detects visitor country via server-side IP geolocation (`ipwho.is`), with browser timezone and `Accept-Language` fallbacks.
- Retrieves live exchange rates from `open.er-api.com` (1-hour in-memory cache) with graceful fallback if unavailable.
- **Financial Data Integrity:** Underlying assessment values remain stored and calculated in the business's original currency (e.g., `NGN`, `GHS`); display conversion is purely indicative and clearly labeled.

---

## ML Methodology, Datasets & Provenance Boundaries

Resora enforces strict provenance separation across all data:
- `USER_PROVIDED` — MSME financials and resource spend
- `EQUIPMENT_QUOTE` — Upgrade investment costs and efficiency gain estimates
- `PROJECTED` — Deterministic engine outputs (savings, payback, DSCR, scenarios)
- `BENCHMARK_CONTEXT` — External World Bank macro indicators and ML insights

### 1. World Bank Enterprise Surveys (`wbes_benchmarks.csv`)
- **Indicators:** `IC.ELC.OUTG.ZS` (% firms experiencing outages), `IC.FRM.OUTG.ZS` (outage sales losses, % of sales; `0.0` placeholders in uncollected recent waves are filtered so historical non-zero survey waves are used), and `IC.FRM.BKWC.ZS` (% firms using banks for working capital).
- **Coverage:** 93 observations across 10 emerging economies (`NGA`, `KEN`, `GHA`, `ZAF`, `EGY`, `IND`, `BRA`, `IDN`, `VNM`, `MEX`), CC BY 4.0.

### 2. Contextual Financial Inclusion Model (`inclusion_model_report.json`)
- **Model Scope:** Country-level contextual model predicting population account ownership (`FX.OWN.TOTL.ZS`, % ages 15+) from World Bank Global Findex & WDI indicators (`705` records across `161` countries, `2011–2024`). **It does not predict MSME loan default or creditworthiness.**
- **Selected Model:** `RandomForestRegressor` (selected over `DummyMeanBaseline` and `Ridge`).
- **Validation Metrics:**
  - Group Cross-Validation (by country): `R² = 0.7023`, `MAE = 11.79`, `RMSE = 15.52`
  - Grouped Holdout (`33` unseen countries, `148` rows): `R² = 0.7290`, `MAE = 12.25`, `RMSE = 16.05`
  - Temporal Holdout (`2022–2024`, `155` rows): `R² = 0.6085`, `MAE = 11.18`
- **Usage in UI:** Compares a country's actual reported account ownership against the macro model's out-of-fold estimate to highlight digital/mobile-money adoption or access gaps alongside firm-level metrics.

---

## Key API Endpoints

All endpoints under `/api/v1/assessments`, `/api/v1/benchmarks`, and `/api/v1/ml` require a valid `Authorization: Bearer <jwt>` header.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/healthz` | Public | Liveness check |
| `POST` | `/api/v1/auth/register` | Public | Register a new `applicant` account and issue JWT |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user and issue JWT |
| `GET` | `/api/v1/auth/me` | Authenticated | Return current user profile |
| `GET` | `/api/v1/assessments` | Authenticated | List own assessments (`applicant`) or all (`reviewer`/`admin`) |
| `POST` | `/api/v1/assessments` | `applicant`, `admin` | Validate, compute engine + scorecard, persist assessment |
| `GET` | `/api/v1/assessments/{id}` | Owner or `reviewer`/`admin` | Retrieve full assessment detail |
| `PUT` | `/api/v1/assessments/{id}` | Owner (`applicant`/`admin`) | Update assessment while `SUBMITTED` or `NEEDS_INFO` |
| `POST` | `/api/v1/assessments/{id}/scenarios` | Owner (`applicant`/`admin`) | Persist Savings Simulator scenario & append audit event |
| `GET` | `/api/v1/assessments/{id}/scenarios` | Owner or `reviewer`/`admin` | List saved simulator scenarios |
| `POST` | `/api/v1/assessments/{id}/decisions` | `reviewer`, `admin` | Record review decision & append audit event |
| `GET` | `/api/v1/assessments/{id}/audit` | `reviewer`, `admin` | Return SHA-256 hash-chained audit trail with verification |
| `GET` | `/api/v1/benchmarks/countries/{iso3}` | Authenticated | Retrieve World Bank Enterprise Surveys benchmarks |
| `GET` | `/api/v1/ml/inclusion-insights` | Authenticated | Retrieve inclusion ML metrics & country snapshot |
| `GET` | `/api/v1/fx/rates` | Public | Detect currency & return cached live FX rates |

---

## Local Installation & Startup

### Prerequisites
- Python `3.12+`
- Node.js `20+` and `npm`
- Git

### 1. Environment Configuration
Copy `.env.example` to `.env` in the repository root and set a strong random `JWT_SECRET_KEY` (32+ characters). Never commit `.env` to version control.

### 2. Backend Setup & Tests
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate | Linux/macOS: source .venv/bin/activate
pip install -e ".[dev]"
ruff check .
pytest -v
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
On first startup on an empty database, `seed_demo_data()` creates local test accounts (`applicant@resora.demo` and `reviewer@resora.demo`) and one sample assessment (`SunCrust Bakery`).

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` (or `npm run build && npm run preview` for production preview).

---

## AWS EC2 Ubuntu 24.04 & Cloudflare Tunnel Deployment

The `deploy/` directory provides a single-instance production-style setup for Ubuntu 24.04:
1. **Nginx (`deploy/nginx-resora.conf`):** Serves the compiled Vite SPA from `/var/www/resora` with `try_files $uri $uri/ /index.html` and proxies `/api/` and `/healthz` to `127.0.0.1:8000`, forwarding `X-Forwarded-For` for accurate IP currency detection.
2. **Backend (`deploy/resora-backend.service`):** Runs `uvicorn app.main:app --host 127.0.0.1 --port 8000` with `/etc/resora/backend.env` (`APP_ENV=production`, generated `JWT_SECRET_KEY`, `DATABASE_URL=sqlite:////var/lib/resora/resora.db`). Backend port `8000` is bound to localhost only.
3. **Cloudflare Quick Tunnel (`deploy/resora-tunnel.service`):** Runs `cloudflared tunnel --no-autoupdate --url http://127.0.0.1:80` to expose HTTPS publicly without opening ports `80` or `8000` on the AWS Security Group. *(Note: Quick Tunnels generate an ephemeral `*.trycloudflare.com` URL whenever the tunnel service restarts; for a permanent custom domain, configure a Named Cloudflare Tunnel.)*
4. **Provisioning (`deploy/setup_ubuntu.sh`):** Installs dependencies, preserves any existing database at `/var/lib/resora/resora.db`, builds the frontend, and enables all `systemd` units across reboots.

---

## Implemented vs. Planned Features

### Implemented
- JWT + Argon2id authentication and role-based access control (`applicant`, `reviewer`, `admin`)
- Owner-scoped IDOR protection and reviewer queue isolation
- Deterministic minor-unit financial engine (savings, amortization, payback, Conservative/Base/Stress DSCR)
- Persistent `cash_reserves_minor`, per-resource `investment_cost_minor`, and `saved_scenarios`
- 5-factor readiness scorecard, World Bank benchmarks, and country-level inclusion ML insights
- SHA-256 hash-chained audit trail with CSV export
- Automatic IP/locale currency detection and live FX conversion display
- Post-registration welcome onboarding modal and single-instance EC2 + Nginx + Cloudflare Tunnel deployment

### Planned / Future Enhancements
- Managed PostgreSQL database with Alembic migrations (replacing SQLite for multi-worker horizontal scaling)
- Redis-backed distributed rate limiting and FX caching
- Server-side JWT revocation / refresh token rotation
- External WORM (Write-Once-Read-Many) audit log archival
- Named Cloudflare Tunnel / custom domain with automated CI/CD

---

## Security Considerations & Limitations
- **JWT Expiry:** Access tokens expire after `60` minutes; logout clears client `localStorage` but does not maintain a server-side token blocklist.
- **Rate Limiting:** Auth endpoints enforce a 20-requests/60-seconds per-IP sliding window in process memory (resets on worker restart).
- **Test Credentials:** Quick-access test accounts on the login page are intended strictly for hackathon evaluation and should be removed or gated before production use.
- **Hash-Chain Scope:** Database-level SHA-256 chaining detects intra-sequence tampering but does not prevent privileged database administrator rewrites without external WORM storage.

---

## Team & Contributors

Developed by **Apexion Labs** for the **10Alytics Global Hackathon 2026** (Finance Track | UN SDG 12).
- GitHub Repository: [https://github.com/Quadria07/Resora](https://github.com/Quadria07/Resora)
- Live Application: [https://resora-app.vercel.app](https://resora-app.vercel.app)
