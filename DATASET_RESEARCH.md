# Dataset Research, Selection, and Citation

This document records the dataset audit for Resora, including inspection of organiser-provided files, evaluation of external candidates, and the formal citation for the dataset actually downloaded and used in the repository.

---

## 1. Inspection of Organiser-Provided Datasets

Inspection of the hackathon workspace (`Apexion Labs/`) confirmed:

- `Education Track/` and `Health Track/` contain pre-packaged CSV files.
- **No `Finance Track/` dataset folder was provided** by the organisers locally.
- As documented in `Docs/SECOND_STAGE_CRITICAL_AUDIT.md`, the Health Track CSVs are explicitly synthetic and contain zero supply, procurement, or waste columns, while the Education Track CSVs are macro-level tables ending in 2019 to 2021 (with Nigeria absent from `out_of_school_children.csv`).
- **Decision:** Neither the Health nor Education organiser CSVs are suitable for Resora's Finance-track MSME resource-efficiency assessment.

---

## 2. Selected and Verified Dataset (Actually Downloaded and Used)

Resora selects and uses **World Bank Enterprise Surveys indicators accessed via the World Bank Development Indicators (WDI) v2 API** as its verified external benchmark dataset.

### Formal Dataset Reference

- **Dataset Title:** World Bank Enterprise Surveys (via World Bank Development Indicators API: `IC.ELC.OUTG.ZS`, `IC.FRM.OUTG.ZS`, `IC.FRM.BKWC.ZS`)
- **Author / Publishing Organisation:** Enterprise Surveys, World Bank Group (published via World Development Indicators)
- **Publication / Last Updated Date:** `2026-11-11` (API metadata `lastupdated` field; series spans `2006` to `2025`)
- **Original Source URL:** [https://www.enterprisesurveys.org/en/data](https://www.enterprisesurveys.org/en/data)
- **API Endpoint:** [https://api.worldbank.org/v2/](https://api.worldbank.org/v2/)
- **Persistent Identifiers:**
  - `IC.ELC.OUTG.ZS` (Firms experiencing electrical outages, % of firms)
  - `IC.FRM.OUTG.ZS` (Value lost due to electrical outages, % of sales for affected firms)
  - `IC.FRM.BKWC.ZS` (Firms using banks to finance working capital, % of firms)
- **Licence and Usage Conditions:** Creative Commons Attribution 4.0 International (CC BY 4.0), per World Bank Open Data Terms of Use. Attribution to World Bank Enterprise Surveys is required.
- **Date Accessed:** `2026-11-28`
- **Actual Files in Repository:**
  - Fetch script: `ml/fetch_wbes_benchmarks.py`
  - Extracted dataset: `ml/data/wbes_benchmarks.csv` (`93` non-null country-year observations across `10` economies: `BRA`, `EGY`, `GHA`, `IDN`, `IND`, `KEN`, `MEX`, `NGA`, `VNM`, `ZAF`, covering `2006` to `2025`)
- **Variables Used:**
  - `country_iso3`, `country_name`, `year`, `indicator_id`, `indicator_name`, `value`, `last_updated`
- **How It Contributes to Resora:**
  - Provides verifiable country-level context (`BENCHMARK_CONTEXT`) on power outage prevalence, sales losses from outages, and bank working-capital financing rates.
  - Grounds the problem statement and reviewer context panel without fabricating firm-level observations.
- **Preprocessing and Transformations:**
  - Filtered out `null` country-year entries returned by the World Bank API (`660` raw API rows per indicator filtered to `30`, `30`, and `33` non-null rows respectively, `93` rows total).
  - Rounded `value` to 4 decimal places and sorted by `indicator_id`, `country_iso3`, and descending `year`.

### Epistemic Boundary (What This Dataset Does NOT Do)

- These indicators are **country-year aggregates**, not firm-level loan default records.
- Resora does **not** use this dataset to train a Probability of Default (PD) or firm-level bankruptcy classifier, and does **not** join country percentages onto individual MSME rows as predictive borrower features.

---

## 3. Other External Candidates Audited (Not Used in Repository)

| Candidate Dataset | Source | Verification Result | Reason Not Selected |
|---|---|---|---|
| **UCI Statlog (German Credit Data)** | UCI ID 144 / GitHub CSV mirror | Downloaded & inspected (`1,000` rows, `21` cols, target `credit_risk`) | Models 1994 German personal consumer loans (`age`, `telephone`, `foreign_worker`), not MSME operations or resource efficiency. |
| **Financial Distress Prediction** | Kaggle / GitHub CSV mirror | Partially inspected (`86` cols: `Company`, `Time`, `x1`..`x83`, `Financial Distress`) | Features `x1`..`x83` are anonymized with no semantic labels, preventing transparent mapping to MSME financial inputs. |
| **UCI Taiwanese Bankruptcy Prediction** | UCI ID 572 | Network timeout (`WinError 10060`) during `ucimlrepo` and zip checks | Not downloadable/verified in the current environment; cannot be claimed as used unless successfully fetched and profiled. |
| **World Bank Enterprise Surveys Microdata** | `enterprisesurveys.org` | Access policy verified | Requires manual registration and 1 to 2 business days approval for `.dta` files; impractical for the 24-hour window. |
| **World Bank Global Findex** | `worldbank.org/en/publication/globalfindex` (`FX.OWN.TOTL.ZS`) | Verified via WDI API metadata (`200 OK`) | Measures individual adults (15+) financial inclusion, not MSME business operations or resource efficiency. |
| **IMF Data (FAS)** | `data.imf.org` | Verified portal redirect (`302` to `/en`); no firm-level resource variables | Macro country-level supply-side aggregates (branches/ATMs/accounts); lacks energy, fuel, or waste indicators. |
| **Kaggle Finance Datasets** | `kaggle.com/datasets?tags=11108-Finance` | Checked tag; requires authenticated download | No verified dataset combines MSME financials, credit labels, and resource-efficiency variables (previously audited ESG set is synthetic large-cap data). |
| **Kaggle SME Financial Decision Dataset** | Kaggle | Requires authenticated Kaggle session (raw CSV not downloaded) | Unverified raw schema; not claimed as used. |

---

## 4. Data Provenance Separation in Resora

Resora strictly separates four data categories in both documentation and UI labels:

1. **Benchmark Data (`BENCHMARK_CONTEXT`):** Verified World Bank Enterprise Surveys / WDI indicators (`ml/data/wbes_benchmarks.csv`).
2. **User-Provided Inputs (`USER_PROVIDED`):** MSME baseline revenue, operating expenses, existing debt, and resource consumption entered by the applicant.
3. **Equipment / Vendor Quotes (`EQUIPMENT_QUOTE`):** Proposed upgrade CapEx, efficiency gain %, and financing terms.
4. **Projected / Scorecard Outputs (`PROJECTED`):** Deterministic savings, DSCR, payback, stress-test scenarios, and transparent rules-based financial readiness score.
