# Project Requirements (MVP)

## 1. Problem Statement and Solution Narrative

### The Problem
Micro, Small, and Medium Enterprises (MSMEs) in emerging markets frequently incur high operating costs from inefficient energy use, backup diesel generation, water loss, and material waste. While upgrading to efficient equipment or cleaner production methods can reduce operating expenditure, MSMEs often struggle to translate technical efficiency estimates into structured cashflow and debt-service evidence that financing reviewers can evaluate.

### Who Experiences It
- **MSME Owners / Operators:** Need to quantify whether an efficiency upgrade pays for itself and whether they can afford the monthly financing installment.
- **Financing Reviewers / Credit Analysts:** Need transparent, auditable evidence separating verified baseline financials from projected efficiency savings before recommending or rejecting financing.

### Why Existing Approaches Fall Short
- Enterprise ESG platforms target large corporations with sustainability reporting teams, not MSMEs seeking practical CapEx financing.
- Traditional MSME credit screening evaluates historical debt and revenue without accounting for how resource-efficiency upgrades can reduce operating costs and improve net cashflow.
- Spreadsheets shared ad hoc lack input validation, scenario stress-testing, provenance labels, and review audit trails.

### What Resora Does Differently
Resora connects **resource-efficiency quantification (SDG 12)** directly with **transparent financial readiness assessment (Finance Track)**:
1. Captures an MSME's baseline financials and current resource consumption.
2. Computes deterministic monthly/annual resource savings, payback period, and before/after Debt Service Coverage Ratio (DSCR) across Base, Conservative, and Stress scenarios.
3. Pairs deterministic cashflow math with an interpretable financial-distress screening signal.
4. Provides a dedicated Reviewer Dashboard where financing reviewers inspect provenance-tagged assumptions and record documented decisions in an audit log.

Resora is a **decision-support platform**. It is not an automatic loan approval system, loan guarantee, or credit bureau.

---

## 2. User Roles

1. **MSME Applicant (`applicant`):**
   - Creates and submits business profiles, resource baselines, and proposed efficiency investments.
   - Runs scenario calculations and views their own assessment status.
2. **Financing Reviewer (`reviewer`):**
   - Views submitted assessments in the Reviewer Dashboard.
   - Inspects baseline vs. projected DSCR, stress-test results, data provenance tags, and screening score.
   - Records review notes and a recommendation (`Needs Info`, `Recommended for Financing Review`, `Declined`).
3. **Administrator (`admin`):**
   - Manages demonstration user accounts and configurable reference thresholds (optional for MVP; seeded users are sufficient for demo).

---

## 3. MVP Scope (24-Hour Build)

### In Scope (Must-Have for MVP)
1. **Authentication & RBAC:** JWT-based login with role enforcement (`applicant` vs `reviewer`), hashed passwords (`bcrypt` / `Argon2id`).
2. **Business Profile & Financial Intake:** Structured form capturing revenue, operating expenses, existing debt service, and currency.
3. **Resource Assessment & Efficiency Calculator:** Supports electricity, diesel/fuel, water, and materials; computes Base, Conservative, and Stress scenarios.
4. **Financial Assessment & DSCR Engine:** Computes baseline DSCR, post-upgrade DSCR, monthly net cashflow delta, and simple payback.
5. **AI / Analytics Screening Module:** Displays the financial-distress screening score (or transparent rules-based scorecard fallback) with clear scope labels and World Bank outage context.
6. **Reviewer Dashboard & Decision Workflow:** List of submitted assessments, detailed assessment view, and decision recording (`Needs Info`, `Recommended`, `Declined`) with mandatory rationale.
7. **Assessment Records & Audit Trail:** PostgreSQL/SQLite persistence of assessments, review decisions, and append-only audit events with tamper-evident hash chaining.

### Out of Scope (Postponed Beyond Hackathon MVP)
- Live bank account / Open Banking integrations.
- Automated loan disbursement or payment rails.
- AI chatbots or RAG assistants.
- Blockchain or external smart-contract anchoring.
- Multi-tenant organization billing or complex microservices.
- Automated OCR parsing of utility bills (manual verified input in MVP).

---

## 4. Functional Requirements and Acceptance Criteria

| ID | Requirement | Acceptance Criteria |
|---|---|---|
| FR-1 | User Login & Role Separation | Users log in with email/password; `applicant` cannot access reviewer decision endpoints (`403 Forbidden`); `applicant` can only view their own assessments. |
| FR-2 | Business & Resource Intake | Form validates positive consumption, non-negative financials, efficiency gain in `(0, 80]%`, and tenor in `[3, 120]` months; rejects invalid payloads with HTTP `422`. |
| FR-3 | Deterministic Impact Calculation | Engine returns exact integer minor-unit savings, amortizing loan payment, baseline DSCR, post-upgrade DSCR, payback months, and 3 sensitivity scenarios. |
| FR-4 | Provenance & Disclaimer Display | UI clearly tags `USER_PROVIDED`, `EQUIPMENT_QUOTE`, `BENCHMARK_CONTEXT`, and `PROJECTED` values and states that Resora does not guarantee savings or auto-approve loans. |
| FR-5 | AI/Analytics Screening | Assessment detail displays the screening score, risk tier, and top ratio drivers without claiming causal default reduction. |
| FR-6 | Reviewer Decision & Audit Log | Reviewer submits a decision + rationale; system persists the decision and appends an audit event (`ASSESSMENT_SUBMITTED`, `REVIEW_DECISION_RECORDED`) with timestamp, actor, and previous-event hash. |

---

## 5. Non-Functional Requirements

- **Financial Precision:** Zero floating-point arithmetic for currency amounts; use integer minor units (`int`) or `Decimal`.
- **Security:** Parameterized ORM queries, strict Pydantic schema validation, no hardcoded secrets, no sensitive financial data in application logs.
- **Performance:** Assessment calculation and API response under 500 ms locally.
- **Usability:** End-to-end applicant submission and reviewer decision achievable in under 3 minutes during live demo.

