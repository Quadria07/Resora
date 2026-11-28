# Task Assignments (3-Developer Team)

This plan structures the 24-hour MVP build across three concurrent workstreams. Assignments are organized by domain so the team lead can adjust ownership based on each member's actual strengths.

## 1. Workstream Ownership Summary

- **Workstream A (Backend, Auth, Database & Security):** API skeleton, JWT auth + RBAC, SQLAlchemy models, audit log chain, validation, and deployment config.
- **Workstream B (Resource Engine, Data & ML Screening):** Deterministic Resource-Efficiency Engine, DSCR & scenario math, Hour-1 dataset verification, ML screening model (or scorecard fallback), and unit tests.
- **Workstream C (Frontend UI/UX & Integration):** Next.js application, Applicant intake wizard, Assessment detail + scenario charts, Reviewer dashboard + decision workflow, and demo video/pitch integration.

---

## 2. Detailed Task Breakdown

| Task | Deliverable | Suggested Owner | Dependencies | Priority | Acceptance Criteria |
|---|---|---|---|---|---|
| Hour-1 Data Gate | Verified dataset schema & target check in `ml/` | Developer B | None | P0 | Dataset downloaded to `ml/data/` (gitignored) and profiled; decision locked between UCI 572 / Kaggle SME / Scorecard fallback. |
| Backend Core & DB Schema | FastAPI app, SQLAlchemy models, `/healthz`, `.env` loading | Developer A | None | P0 | `uv run uvicorn` starts cleanly; tables initialize; `/healthz` returns `200 OK`. |
| Frontend App Shell & Auth UI | Next.js + Tailwind layout, `/login`, role context, API client | Developer C | None | P0 | Login page renders, stores JWT securely in memory/session, routes `applicant` vs `reviewer`. |
| Auth & RBAC Endpoints | `/api/v1/auth/login`, `/me`, password hashing, role guards | Developer A | Backend Core | P0 | Seeded applicant and reviewer can log in; applicant gets `403` on reviewer endpoints. |
| Resource-Efficiency & DSCR Engine | `app/engine/calculator.py` with integer minor units + scenarios | Developer B | None (pure Python) | P0 | Unit tests pass for all 4 resource types, 0-debt edge cases, and Base/Conservative/Stress scenarios. |
| ML Screener / Scorecard Module | `app/ml/screener.py` + evaluation script/metrics | Developer B | Hour-1 Data Gate | P1 | Returns deterministic score (0 to 100), risk tier, and top ratio drivers without float currency issues. |
| Assessment & Review API | `POST/GET /assessments`, `POST /decisions`, `GET /audit` | Developer A | Backend Core + Engine + Screener | P0 | End-to-end API flow persists assessment, runs engine + screener, records decision + hash-chained audit event. |
| Applicant Intake Wizard UI | `/assessments/new` multi-step form with validation | Developer C | Frontend Shell + API contract | P0 | User enters business financials + resource items, previews savings/DSCR, submits to backend. |
| Assessment Detail & Charts UI | `/assessments/[id]` KPI cards, scenario table, provenance tags | Developer C | Assessment API | P0 | Displays baseline vs. post-upgrade DSCR, payback, 3 scenarios, screening score, and World Bank context. |
| Reviewer Dashboard & Audit UI | `/reviewer` queue, decision form, audit chain viewer | Developer C | Assessment & Review API | P0 | Reviewer filters assessments, submits decision + rationale, sees updated status and audit chain. |
| Integration, Security Check & Seed Data | Demo seed script, end-to-end smoke test, security audit | All (Lead: Dev A) | All P0 tasks | P0 | Full applicant-to-reviewer flow verified; zero secrets in repo; error states handled cleanly. |
| Pitch Deck & Demo Video | 12-slide PDF deck + <10 MB demo recording | All (Lead: Dev C) | Working MVP | P1 | Slides <= 12 with team names; video <= 10 MB; claims match verified implementation. |

---

## 3. Suggested 24-Hour Timeline & Integration Checkpoints

- **Hours 0 to 2 (Setup & Data Gate):**
  - All devs pull `main`, set up local `.env`, and verify `backend` and `frontend` boot locally.
  - Dev B completes Hour-1 dataset verification and locks ML vs. Scorecard fallback.
  - Dev A & Dev C freeze the JSON API request/response contract.
- **Hours 2 to 8 (Core Parallel Build):**
  - Dev A builds DB models, auth/RBAC, and seeded demo users.
  - Dev B builds and unit-tests `ResourceEfficiencyEngine` and `DistressScreener`.
  - Dev C builds UI shell, login, and Applicant Intake Wizard against mocked/typed API responses.
- **Checkpoint 1 (Hour 8):** Merge `feat/backend-core` and `feat/resource-engine` into `main` via PR. Frontend connects to live local backend.
- **Hours 8 to 16 (End-to-End Integration):**
  - Dev A wires Assessment + Decision + Audit endpoints and World Bank outage benchmark endpoint.
  - Dev B validates ML metrics, edge cases, and calibration/fallback outputs.
  - Dev C builds Assessment Detail view and Reviewer Dashboard.
- **Checkpoint 2 (Hour 16):** Merge all feature branches into `main`. Full end-to-end applicant -> reviewer -> audit flow tested on `main`.
- **Hours 16 to 21 (Hardening, Security Review & Polish):**
  - Fix UI/API bugs, verify input validation, run `pytest` and frontend build checks, deploy or finalize local demo environment.
- **Hours 21 to 24 (Demo Video, Deck & Final Verification):**
  - Record <10 MB demo video, finalize <=12-slide PDF deck, verify public GitHub `README.md`.

---

## 4. Minimum Completion Requirements per Workstream

- **Workstream A:** Working auth, role isolation, assessment persistence, decision persistence, and verifiable audit chain.
- **Workstream B:** Verified unit-tested calculation engine (zero float currency) and documented screening model/scorecard.
- **Workstream C:** Clean, responsive UI completing the full applicant-to-reviewer journey with zero broken routes or placeholder data presented as real.

