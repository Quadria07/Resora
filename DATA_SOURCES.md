# Data Sources and Attribution

This file documents every external dataset used in **Resora**, its original source, exact API endpoints, licence, attribution requirements, and how it is used in the application.

---

## 1. Primary External Dataset: World Bank Enterprise Surveys (via WDI v2 API)

- **Dataset Title:** World Bank Enterprise Surveys (accessed via World Bank Development Indicators API)
- **Publisher / Source Organisation:** Enterprise Surveys, World Bank Group
- **Original Dataset Portal:** [https://www.enterprisesurveys.org/en/data](https://www.enterprisesurveys.org/en/data)
- **API Base URL:** [https://api.worldbank.org/v2/](https://api.worldbank.org/v2/)
- **Publication / Last Updated Date:** `2026-11-11` (from World Bank API metadata `lastupdated`)
- **Date Accessed:** `2026-11-28`
- **Licence:** Creative Commons Attribution 4.0 International (CC BY 4.0), per World Bank Open Data Terms of Use

### Indicators Used and Exact API Endpoints

| Indicator Code | Official Indicator Name | Official Description (`sourceNote`) | Exact API Endpoint Used |
|---|---|---|---|
| `IC.ELC.OUTG.ZS` | Firms experiencing electrical outages (% of firms) | Percentage of firms that experienced power outages over the last complete fiscal year. | [https://api.worldbank.org/v2/country/NGA;KEN;GHA;ZAF;EGY;IND;BRA;IDN;VNM;MEX/indicator/IC.ELC.OUTG.ZS?format=json&per_page=1000](https://api.worldbank.org/v2/country/NGA;KEN;GHA;ZAF;EGY;IND;BRA;IDN;VNM;MEX/indicator/IC.ELC.OUTG.ZS?format=json&per_page=1000) |
| `IC.FRM.OUTG.ZS` | Value lost due to electrical outages (% of sales for affected firms) | Losses due to electrical outages, as percentage of total annual sales. The value represents average losses for all firms which reported outages (please see indicator `IC.ELC.OUTG.ZS`). | [https://api.worldbank.org/v2/country/NGA;KEN;GHA;ZAF;EGY;IND;BRA;IDN;VNM;MEX/indicator/IC.FRM.OUTG.ZS?format=json&per_page=1000](https://api.worldbank.org/v2/country/NGA;KEN;GHA;ZAF;EGY;IND;BRA;IDN;VNM;MEX/indicator/IC.FRM.OUTG.ZS?format=json&per_page=1000) |
| `IC.FRM.BKWC.ZS` | Firms using banks to finance working capital (% of firms) | Percentage of firms using bank loans to finance working capital. | [https://api.worldbank.org/v2/country/NGA;KEN;GHA;ZAF;EGY;IND;BRA;IDN;VNM;MEX/indicator/IC.FRM.BKWC.ZS?format=json&per_page=1000](https://api.worldbank.org/v2/country/NGA;KEN;GHA;ZAF;EGY;IND;BRA;IDN;VNM;MEX/indicator/IC.FRM.BKWC.ZS?format=json&per_page=1000) |

### Repository Files and Transformations

- **Retrieval Script:** [ml/fetch_wbes_benchmarks.py](ml/fetch_wbes_benchmarks.py)
- **Extracted Dataset:** [ml/data/wbes_benchmarks.csv](ml/data/wbes_benchmarks.csv) (`93` non-null country-year observations across 10 economies: `BRA`, `EGY`, `GHA`, `IDN`, `IND`, `KEN`, `MEX`, `NGA`, `VNM`, `ZAF`, spanning `2006` to `2025`)
- **Transformations Applied:**
  1. Filtered out `null` country-year records from the API response (`660` raw entries per indicator reduced to `30`, `30`, and `33` non-null rows; `93` total).
  2. Stripped trailing whitespace from `indicator_name`, rounded `value` to 4 decimal places, and sorted rows by `indicator_id`, `country_iso3`, and descending `year`.

### How This Data Is Used in Resora

- **Country-Level Benchmark Context Only (`BENCHMARK_CONTEXT`):** Displayed in the assessment interface and documentation to ground why electrical outages and working-capital constraints matter for MSMEs in emerging markets.
- **Strict Separation from Business Data:** Resora clearly distinguishes these country-level survey aggregates from individual business financials (`USER_PROVIDED`), equipment quotes (`EQUIPMENT_QUOTE`), and deterministic engine outputs (`PROJECTED`). This dataset is **not** used to train a firm-level credit-default ML model.

---

## 2. Attribution Statement

> Data source: World Bank Enterprise Surveys (`IC.ELC.OUTG.ZS`, `IC.FRM.OUTG.ZS`, `IC.FRM.BKWC.ZS`), retrieved via the World Bank Development Indicators v2 API (`https://api.worldbank.org/v2/`, last updated `2026-11-11`, accessed `2026-11-28`), published by the World Bank Group (`https://www.enterprisesurveys.org/en/data`) under CC BY 4.0.

To reproduce the extracted CSV locally:

```bash
uv run python ml/fetch_wbes_benchmarks.py
```

For the full evaluation of all candidate datasets (including rejected and unverified sources), see [DATASET_RESEARCH.md](DATASET_RESEARCH.md).
