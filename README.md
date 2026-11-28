# Resora

**Sustainable MSME Finance and Resource-Efficiency Assessment Platform**

Built for the 10Alytics Global Hackathon 2026 (Finance Track | UN SDG 12: Responsible Consumption and Production).

---

## Problem Statement

Micro, Small, and Medium Enterprises (MSMEs) in emerging markets often face high operating expenses driven by inefficient electricity use, diesel generator fuel, water loss, and material waste. Upgrading to efficient equipment can lower operating costs, but MSMEs struggle to translate technical savings into structured cashflow and debt-service evidence that financing reviewers can evaluate.

## Solution

Resora connects **resource-efficiency quantification** with **transparent financial readiness assessment**:

1. **Business & Resource Intake:** Captures baseline business financials (revenue, operating expenses, existing debt service) alongside current resource consumption (electricity, diesel, water, materials).
2. **Resource-Efficiency Impact Engine:** Deterministically computes projected resource reductions, monthly/annual cost savings, simple payback period, and before/after Debt Service Coverage Ratio (DSCR) across Conservative, Base, and Stress scenarios.
3. **Financial Screening & Context:** Pairs deterministic cashflow math with an interpretable financial-distress screening signal and real-world World Bank Enterprise Surveys outage context.
4. **Reviewer Dashboard & Audit Trail:** Enables financing reviewers to inspect provenance-tagged assumptions, evaluate affordability, and record documented review decisions in a tamper-evident audit log.

Resora is a **decision-support platform**. It does not automatically approve loans, guarantee financing, or claim that efficiency upgrades eliminate credit risk.

---

## Track and SDG Alignment

- **Finance Track:** Evaluates financing affordability (`DSCR`, net cashflow delta, payback) for productive, cost-saving MSME equipment investments.
- **SDG 12 (Responsible Consumption and Production):** Quantifies reductions in energy, fuel, water, and material waste per business and ties resource efficiency directly to financial viability.

---

## Planned MVP Features

- Role-based authentication (`applicant` and `reviewer`) with JWT and hashed passwords.
- Multi-step MSME business and resource assessment wizard.
- Deterministic Resource-Efficiency Engine using integer minor currency units (no floating-point currency math).
- Conservative, Base, and Stress scenario sensitivity analysis.
- Transparent Financial Readiness & Stress Scorecard (plus optional ML screening only if a firm-level dataset is verified during development; see [MODEL_PLAN.md](MODEL_PLAN.md)).
- Reviewer queue, decision recording (`Needs Info`, `Recommended`, `Declined`), and hash-chained audit trail.

---

## Dataset Sources and References

Resora uses **World Bank Enterprise Surveys** indicators (retrieved via the World Bank Development Indicators v2 API) as its verified external benchmark dataset (`BENCHMARK_CONTEXT`) to provide country-level context on electrical outages, outage-related sales losses, and bank working-capital financing.

- **Publisher:** Enterprise Surveys, World Bank Group ([https://www.enterprisesurveys.org/en/data](https://www.enterprisesurveys.org/en/data))
- **Licence:** Creative Commons Attribution 4.0 International (CC BY 4.0)
- **Last Updated (API Metadata):** `2026-11-11` | **Date Accessed:** `2026-11-28`
- **Indicators & Exact API Endpoints:**
  - `IC.ELC.OUTG.ZS` (Firms experiencing electrical outages, % of firms): [API Endpoint](https://api.worldbank.org/v2/country/NGA;KEN;GHA;ZAF;EGY;IND;BRA;IDN;VNM;MEX/indicator/IC.ELC.OUTG.ZS?format=json&per_page=1000)
  - `IC.FRM.OUTG.ZS` (Value lost due to electrical outages, % of sales for affected firms): [API Endpoint](https://api.worldbank.org/v2/country/NGA;KEN;GHA;ZAF;EGY;IND;BRA;IDN;VNM;MEX/indicator/IC.FRM.OUTG.ZS?format=json&per_page=1000)
  - `IC.FRM.BKWC.ZS` (Firms using banks to finance working capital, % of firms): [API Endpoint](https://api.worldbank.org/v2/country/NGA;KEN;GHA;ZAF;EGY;IND;BRA;IDN;VNM;MEX/indicator/IC.FRM.BKWC.ZS?format=json&per_page=1000)
- **Repository Files:** [ml/fetch_wbes_benchmarks.py](ml/fetch_wbes_benchmarks.py) and [ml/data/wbes_benchmarks.csv](ml/data/wbes_benchmarks.csv) (`93` non-null observations across 10 economies, `2006` to `2025`)

**Attribution:** *World Bank Enterprise Surveys (`IC.ELC.OUTG.ZS`, `IC.FRM.OUTG.ZS`, `IC.FRM.BKWC.ZS`), World Bank Group (`https://www.enterprisesurveys.org/en/data`), accessed `2026-11-28`, CC BY 4.0.*

**Data Boundary:** These indicators represent country-level aggregates (`BENCHMARK_CONTEXT`) and are kept strictly separate from individual MSME financial inputs (`USER_PROVIDED`), equipment quotes (`EQUIPMENT_QUOTE`), and deterministic engine outputs (`PROJECTED`). They are not used to train a firm-level loan-default ML model. Full details are in [DATA_SOURCES.md](DATA_SOURCES.md) and [DATASET_RESEARCH.md](DATASET_RESEARCH.md).

---

## Technology Stack

- **Frontend:** Next.js (TypeScript) + Tailwind CSS
- **Backend:** Python 3.12 + FastAPI + Pydantic v2 (`uv`)
- **Database:** SQLite (local dev) / PostgreSQL (deployment) via SQLAlchemy 2.0
- **ML / Data:** `scikit-learn`, `pandas`, `numpy`

---

## Repository Structure

```text
Resora/
├── backend/                  # FastAPI application, engine, ML screener, tests
│   ├── app/
│   │   ├── api/              # Route handlers and auth dependencies
│   │   ├── core/             # Config, security, logging
│   │   ├── db/               # Database session and initialization
│   │   ├── engine/           # Deterministic resource & DSCR calculator
│   │   ├── ml/               # Screening model / scorecard fallback
│   │   ├── models/           # SQLAlchemy ORM models
│   │   ├── schemas/          # Pydantic v2 request/response schemas
│   │   └── services/         # Domain business logic
│   ├── tests/                # Unit and API tests
│   └── pyproject.toml
├── frontend/                 # Next.js TypeScript web application
│   ├── src/
│   └── package.json
├── ml/                       # Dataset profiling & training scripts (data/ gitignored)
├── Docs/                     # Hackathon strategy and audit reference docs
├── ARCHITECTURE.md
├── CONTRIBUTING.md
├── DATASET_RESEARCH.md
├── MODEL_PLAN.md
├── PROJECT_REQUIREMENTS.md
├── RESOURCE_EFFICIENCY_ENGINE.md
├── TASK_ASSIGNMENTS.md
├── .env.example
└── .gitignore
```

---

## Local Setup

### Prerequisites
- Node.js 20+ and npm
- `uv` (Python package manager) or Python 3.12+
- Git

### 1. Environment Configuration
```bash
cp .env.example .env
```
Update `JWT_SECRET_KEY` in `.env` with a secure random string before running locally.

### 2. Backend Setup
```bash
cd backend
uv sync
uv run uvicorn app.main:app --reload --port 8000
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

---

## Development Workflow and Contribution

See [CONTRIBUTING.md](CONTRIBUTING.md) for branch naming, commit conventions, pull request rules, and security hygiene, and [TASK_ASSIGNMENTS.md](TASK_ASSIGNMENTS.md) for the 3-developer workstream breakdown.

