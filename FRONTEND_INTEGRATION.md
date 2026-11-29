# Frontend Integration Guide and API Contract

This guide provides everything needed for the React frontend to connect to the Resora FastAPI backend.

---

## 1. Base URL, CORS, and Local Startup

- **Default Local Backend URL:** `http://localhost:8000`
- **Interactive Swagger / OpenAPI Docs:** `http://localhost:8000/docs`
- **CORS Allowed Origins (default):** `http://localhost:3000,http://localhost:5173` (configured via `CORS_ORIGINS` in `.env`)
- **Frontend Environment Variable:** `NEXT_PUBLIC_API_BASE_URL=http://localhost:8000` (or `VITE_API_BASE_URL` if using Vite)

Start the backend locally:
```bash
cd backend
uv sync
uv run uvicorn app.main:app --reload --port 8000
```

---

## 2. Monetary Units and Numeric Formatting

All currency fields in the API use **integer minor currency units** (`_minor` suffix, e.g., kobo for `NGN` or cents for `USD`). Never send floating-point currency values.

- **Sending to API:** `Math.round(majorAmount * 100)` (e.g., `NGN 4,500,000.00` -> `450000000`)
- **Displaying in UI:** `(amountMinor / 100).toLocaleString(...)`
- **Ratios and Percentages:** Returned as decimal strings (e.g., `"1.8500"` for DSCR, `"45.0000"` for efficiency `%`). Display DSCR as `1.85x` or `"No Debt"` when `null`.

---

## 3. Authentication Flow

### Seeded Demo Accounts (Created Automatically on First Startup)
- **Applicant:** `applicant@resora.demo` / `ResoraDemo123!`
- **Reviewer:** `reviewer@resora.demo` / `ResoraReview123!`

### Endpoints
1. `POST /api/v1/auth/register` (Public, rate-limited)
   - Body: `{ "email": "...", "password": "min 8 chars", "full_name": "..." }`
   - Always creates an `applicant` account (`201 Created`). Returns `TokenResponse`.
2. `POST /api/v1/auth/login` (Public, rate-limited)
   - Body: `{ "email": "...", "password": "..." }`
   - Returns `200 OK`:
     ```json
     {
       "access_token": "<jwt>",
       "token_type": "bearer",
       "user": {
         "id": "uuid",
         "email": "applicant@resora.demo",
         "full_name": "Amina Okafor (MSME Demo)",
         "role": "applicant"
       }
     }
     ```
3. `GET /api/v1/auth/me` (Requires `Authorization: Bearer <jwt>`)
   - Returns the authenticated `user` profile.

---

## 4. Assessment, Benchmark, and Reviewer Endpoints

All endpoints below require `Authorization: Bearer <jwt>`.

| Method | Path | Role | Purpose |
|---|---|---|---|
| `GET` | `/healthz` | Public | Liveness check (`{"status":"ok","service":"resora-api"}`) |
| `POST` | `/api/v1/assessments` | `applicant`, `admin` | Validate inputs, run engine + scorecard, save, return `AssessmentDetail` (`201`) |
| `GET` | `/api/v1/assessments` | `applicant` (own), `reviewer` (all) | List `AssessmentSummary[]` (optional `?status=SUBMITTED\|NEEDS_INFO\|RECOMMENDED\|DECLINED`) |
| `GET` | `/api/v1/assessments/{id}` | `applicant` (owner), `reviewer` | Get full `AssessmentDetail` (404 if not owner) |
| `PUT` | `/api/v1/assessments/{id}` | `applicant` (owner) | Update and recalculate while `SUBMITTED` or `NEEDS_INFO` (`409` if finalized) |
| `POST` | `/api/v1/assessments/{id}/decisions` | `reviewer`, `admin` | Record `NEEDS_INFO` / `RECOMMENDED` / `DECLINED` + `rationale` (min 10 chars) |
| `GET` | `/api/v1/assessments/{id}/audit` | `reviewer`, `admin` | Retrieve hash-chained `AuditEventResponse[]` with `chain_valid` boolean |
| `GET` | `/api/v1/benchmarks/countries` | Any authenticated | List available ISO3 countries in the World Bank benchmark CSV |
| `GET` | `/api/v1/benchmarks/countries/{iso3}` | Any authenticated | Get all 3 World Bank Enterprise Surveys indicators for a country (`available: false` if missing) |
| `GET` | `/api/v1/benchmarks/outages/{iso3}` | Any authenticated | Get single indicator (`?indicator_id=IC.ELC.OUTG.ZS\|IC.FRM.OUTG.ZS\|IC.FRM.BKWC.ZS`) |
| `GET` | `/api/v1/ml/inclusion-insights` | Any authenticated | Country-level financial inclusion ML model metrics, feature associations, and optional `?country_iso3=NGA` snapshot |

### Sample `POST /api/v1/assessments` Request
```json
{
  "business_name": "SunCrust Bakery",
  "sector": "Food Processing",
  "country_iso3": "NGA",
  "currency_code": "NGN",
  "monthly_revenue_minor": 450000000,
  "monthly_opex_minor": 340000000,
  "existing_monthly_debt_service_minor": 25000000,
  "existing_total_debt_minor": 400000000,
  "proposed_financing_amount_minor": 600000000,
  "annual_interest_rate_pct": "18.0",
  "tenor_months": 24,
  "resource_items": [
    {
      "resource_type": "diesel",
      "unit_label": "liters/month",
      "current_monthly_units": "1400",
      "current_monthly_spend_minor": 168000000,
      "proposed_efficiency_gain_pct": "45.0",
      "investment_cost_minor": 750000000
    }
  ]
}
```

### Validation & Error Handling
- Unknown fields are rejected (`422 Unprocessable Entity`, `extra="forbid"`).
- `proposed_efficiency_gain_pct` must be `> 0` and `<= 80`.
- `proposed_financing_amount_minor` cannot exceed total `investment_cost_minor` (`422`).
- `tenor_months` must be between `3` and `120`.
- Unauthorized (`401`), Forbidden role (`403`), Not found / IDOR (`404`), Rate limited (`429`).

---

## 5. Provenance Labels and Limitations

Display the provenance tags returned in `provenance_notes` and benchmark responses clearly in the UI:
- `USER_PROVIDED`: Applicant financial and consumption inputs.
- `EQUIPMENT_QUOTE`: Equipment investment cost, expected efficiency gain `%`, and financing terms.
- `PROJECTED`: Deterministic engine savings, DSCR, payback, scenarios, and scorecard.
- `BENCHMARK_CONTEXT`: World Bank Enterprise Surveys country-level aggregates (never firm-level evidence).

**Known Limitations:**
- Scorecard uses configurable demonstration cutoffs and is **not** an ML default-probability model or lender underwriting policy.
- Auth rate limiting is in-memory per process (resets on server restart).

