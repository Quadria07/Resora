# Resource-Efficiency Impact Engine

This document specifies the deterministic calculation logic, units, validation rules, and limitations of Resora's Resource-Efficiency Impact Engine and Financial Assessment workflow.

## 1. Core Design Principle

All resource savings and cashflow impacts are computed using **transparent, deterministic engineering and accounting formulas**. Monetary values in the backend must be stored and calculated using **integer minor currency units** (e.g., cents or kobo as `int`) or `decimal.Decimal`, never binary floating-point (`float`).

---

## 2. Supported Resource Categories

The MVP supports four configurable resource categories (an MSME can assess one or more):

1. **Electricity / Grid Power** (unit: `kWh/month`)
2. **Diesel / Generator Fuel** (unit: `liters/month`)
3. **Water** (unit: `m3/month` or `liters/month`, normalized to `m3`)
4. **Raw Materials / Packaging** (unit: `kg/month`)

---

## 3. Data Provenance Labels

Every figure displayed in an assessment must carry one of four provenance tags so reviewers know what is measured versus projected:

- `USER_PROVIDED`: Entered directly by the MSME from utility bills, fuel receipts, or accounting records.
- `BENCHMARK_CONTEXT`: External reference statistic (e.g., World Bank outage rate), shown for context only.
- `EQUIPMENT_QUOTE`: Vendor or installer estimate (investment CapEx, expected efficiency reduction %, equipment lifetime).
- `PROJECTED`: Deterministic output calculated by the Resora engine from the inputs above.

---

## 4. Required Inputs

### 4.1 Business & Financial Baseline (`USER_PROVIDED`)
- `monthly_revenue_minor` (integer >= 0)
- `monthly_operating_expenses_minor` (integer >= 0, excluding existing debt service)
- `existing_monthly_debt_service_minor` (integer >= 0)
- `existing_total_debt_minor` (integer >= 0)
- `currency_code` (ISO 4217 string, e.g., `NGN`, `USD`, `KES`)

### 4.2 Resource Baseline & Proposed Improvement (`USER_PROVIDED` / `EQUIPMENT_QUOTE`)
For each assessed resource item `i`:
- `resource_type`: `electricity | diesel | water | materials`
- `current_monthly_units`: `Decimal > 0` (e.g., `1200` liters/month)
- `unit_cost_minor`: `integer > 0` (price per unit in minor currency) OR `current_monthly_spend_minor` (`integer > 0`)
- `proposed_efficiency_gain_pct`: `Decimal` in `(0, 80]` (capped at 80% in MVP validation to prevent unrealistic 100% claims without engineering audit)
- `investment_cost_minor`: `integer > 0` (total CapEx for the efficiency upgrade)
- `proposed_financing_amount_minor`: `integer >= 0` (`<= investment_cost_minor`)
- `annual_interest_rate_pct`: `Decimal >= 0` (user/reviewer entered scenario rate; Resora does not invent lender rates)
- `tenor_months`: `integer` in `[3, 120]`

---

## 5. Calculation Formulas

### 5.1 Resource & Cost Savings (Per Resource `i`, Monthly)
Let:
- `C_curr` = `current_monthly_units`
- `E_curr` = `current_monthly_spend_minor` (if derived from `C_curr * unit_cost_minor`, round to nearest integer minor unit using `ROUND_HALF_UP`)
- `r` = `proposed_efficiency_gain_pct / 100`

Then:
- `projected_units_saved = C_curr * r`
- `projected_units_after = C_curr - projected_units_saved`
- `monthly_savings_minor = round(E_curr * r)`
- `annual_savings_minor = monthly_savings_minor * 12`

Total across all `N` assessed resources:
- `total_monthly_savings_minor = sum(monthly_savings_minor_i)`
- `total_annual_savings_minor = total_monthly_savings_minor * 12`
- `total_investment_cost_minor = sum(investment_cost_minor_i)`
- `total_financing_amount_minor = sum(proposed_financing_amount_minor_i)`

### 5.2 Financing Repayment (Standard Amortizing Monthly Installment)
For `P = total_financing_amount_minor`, monthly rate `i = (annual_interest_rate_pct / 100) / 12`, and `n = tenor_months`:
- If `P == 0`: `proposed_monthly_debt_service_minor = 0`
- Else if `i == 0`: `proposed_monthly_debt_service_minor = round(P / n)`
- Else:
  `M = P * [i * (1 + i)^n] / [(1 + i)^n - 1]`
  `proposed_monthly_debt_service_minor = round(M)`

### 5.3 Cashflow & Debt Service Coverage Ratio (DSCR)
Let `NOI_base` (Net Operating Income before debt service) be:
- `noi_base_monthly_minor = monthly_revenue_minor - monthly_operating_expenses_minor`

**Baseline DSCR (Before Efficiency Investment):**
- If `existing_monthly_debt_service_minor == 0`: `dscr_baseline = null` (labelled `"No Existing Debt"`)
- Else: `dscr_baseline = noi_base_monthly_minor / existing_monthly_debt_service_minor`

**Post-Improvement Projected Cashflow & DSCR:**
- `noi_post_monthly_minor = noi_base_monthly_minor + total_monthly_savings_minor`
- `total_post_debt_service_minor = existing_monthly_debt_service_minor + proposed_monthly_debt_service_minor`
- `net_monthly_cashflow_delta_minor = total_monthly_savings_minor - proposed_monthly_debt_service_minor`
- If `total_post_debt_service_minor == 0`: `dscr_post = null`
- Else: `dscr_post = noi_post_monthly_minor / total_post_debt_service_minor`

**Simple Payback Period (Months):**
- If `total_monthly_savings_minor <= 0`: `simple_payback_months = null`
- Else: `simple_payback_months = total_investment_cost_minor / total_monthly_savings_minor`

---

## 6. Scenario & Sensitivity Analysis

To avoid fragile point estimates, the engine computes three deterministic scenarios on every run:

1. **Conservative Case:** Realized efficiency savings at **70%** of proposed gain (`0.70 * r`).
2. **Base Case:** Realized efficiency savings at **100%** of proposed gain (`1.00 * r`).
3. **Stress Case:** Realized efficiency savings at **70%** of proposed gain AND operating expenses **+10%** higher.

Each scenario reports `net_monthly_cashflow_delta_minor` and `dscr_post`, allowing the reviewer to see whether the investment still covers its financing under realistic downside conditions.

*(Note: Any DSCR reference threshold shown in the UI, such as `1.25x`, is explicitly labelled as a **configurable demonstration reference**, not a universal lender policy.)*

---

## 7. Validation Rules and Limitations

- **Validation:** Reject negative revenues, negative expenses, zero/negative tenor, or efficiency gains `<= 0%` or `> 80%`. Return structured validation errors specifying the offending field.
- **Limitations:**
  - Assumes unit resource prices remain constant over the payback period (captured partially by the Stress Case).
  - Does not model seasonal production swings, equipment maintenance costs, or tax depreciation.
  - Does not guarantee actual savings; projected savings depend on equipment performance and operational discipline.

