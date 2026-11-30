# Resora: Data & Intelligence Presentation Brief

> **Integrity Note:** Every metric, dataset count, and chart in this directory comes directly from `ml/train_inclusion_model.py`, `ml/fetch_wbes_benchmarks.py`, `ml/artifacts/inclusion_model_report.json`, and `ml/data/wbes_benchmarks.csv`. Nothing is fabricated.

---

## 1. Dataset Overview

Resora uses two verified World Bank Open Data sources (CC BY 4.0) with strict provenance boundaries separating macro context (`BENCHMARK_CONTEXT`) from firm-level financial calculations (`USER_PROVIDED`, `PROJECTED`):

### A. World Bank Global Findex & WDI Financial Inclusion Dataset (`ml/data/wdi_findex_inclusion.csv`)
- **Source:** World Bank Open Data API (`https://api.worldbank.org/v2/country/all/indicator/...`), fetched via `ml/train_inclusion_model.py`.
- **Coverage:** **705** usable country-year observations across **161** sovereign countries, covering survey waves **2011, 2014, 2017, 2021, 2022, and 2024**.
- **Target Indicator:** `FX.OWN.TOTL.ZS` — Account ownership at a financial institution or with a mobile-money-service provider (% of population ages 15+).
- **Feature Indicators (5):**
  1. `NY.GDP.PCAP.PP.KD` — GDP per capita, PPP (constant 2021 international $)
  2. `IT.NET.USER.ZS` — Individuals using the Internet (% of population)
  3. `IT.CEL.SETS.P2` — Mobile cellular subscriptions (per 100 people)
  4. `EG.ELC.ACCS.ZS` — Access to electricity (% of population)
  5. `FB.CBK.BRCH.P5` — Commercial bank branches (per 100,000 adults)
- **Preprocessing Performed:**
  - Filtered to sovereign countries (`region.id` not `None` or `"NA"`).
  - Pivoted long indicator series into wide `(country_iso3, country_name, year)` rows and dropped rows missing the target `FX.OWN.TOTL.ZS`.
  - Median imputation (`SimpleImputer(strategy="median")`) inside `scikit-learn` pipelines for missing feature values (plus `StandardScaler` for `Ridge`).

### B. World Bank Enterprise Surveys Outage Benchmarks (`ml/data/wbes_benchmarks.csv`)
- **Source:** World Bank Enterprise Surveys via WDI v2 API (last updated `2026-11-11`, accessed `2026-11-28`), fetched via `ml/fetch_wbes_benchmarks.py`.
- **Coverage:** **93** non-null observations across **10** focus emerging economies (`NGA`, `KEN`, `GHA`, `ZAF`, `EGY`, `IND`, `BRA`, `IDN`, `VNM`, `MEX`), spanning **2006–2025**.
- **Indicators (3):**
  1. `IC.ELC.OUTG.ZS` — Firms experiencing electrical outages (% of firms)
  2. `IC.FRM.OUTG.ZS` — Value lost due to electrical outages (% of sales for affected firms)
  3. `IC.FRM.BKWC.ZS` — Firms using banks to finance working capital (% of firms)
- **Preprocessing Performed:** Dropped null API rows; in `backend/app/ml/screener.py`, filtered out `0.0` placeholder values in `IC.FRM.OUTG.ZS` from uncollected recent WDI waves so the backend falls back to the latest non-zero historical survey wave (e.g., Nigeria `3.0%` from `2014`).

---

## 2. ML Methodology & Descriptive vs. Predictive Distinction

Resora separates **three distinct analytical layers**:

1. **Predictive Machine Learning (Precomputed Country-Level Regression):**
   - **Algorithms Evaluated:** `DummyRegressor(strategy="mean")`, `Ridge(alpha=1.0)`, and `RandomForestRegressor(n_estimators=200, max_depth=8, min_samples_leaf=4, random_state=42)`.
   - **Selected Model:** `RandomForestRegressor` (highest 5-fold Group CV `R²`).
   - **Purpose & Usage in Resora:** Explains macro drivers of country-level financial inclusion and compares a country's actual account ownership against its macro model estimate on the `/app/risk` page (`GET /api/v1/ml/inclusion-insights`). **Precomputed:** Training and out-of-fold predictions are precomputed in `ml/artifacts/inclusion_model_report.json` and served dynamically by `country_iso3` at request time.
   - **Scope Boundary:** Does **not** score individual MSME creditworthiness or predict loan default.
2. **Descriptive Analytics (World Bank Benchmarks):**
   - `IC.ELC.OUTG.ZS`, `IC.FRM.OUTG.ZS`, and `IC.FRM.BKWC.ZS` are descriptive country-level aggregates (`GET /api/v1/benchmarks/countries/{iso3}`) explaining operational pressure (e.g., `82.5%` of Nigerian firms and `92.0%` of South African firms experience electrical outages).
3. **Deterministic Rule-Based Scoring & Financial Engine (Dynamic per Assessment):**
   - Firm-level DSCR, savings, payback, Conservative/Base/Stress scenarios (`calculator.py`), and the 0–100 5-factor Financial Readiness Scorecard (`screener.py`: DSCR `35` + Stress `20` + Margin `20` + Payback `15` + Cashflow `10`) are deterministic, computed dynamically in integer minor currency units.

---

## 3. Genuine Model Evaluation Results

| Model / Split | R² | MAE (percentage points) | RMSE (percentage points) |
|---|---:|---:|---:|
| `DummyMeanBaseline` (5-Fold Group CV) | `-0.0200` (±0.0162) | `25.75` | `29.29` |
| `Ridge` (5-Fold Group CV) | `0.6528` (±0.0964) | `13.54` | `16.87` |
| **`RandomForestRegressor` (5-Fold Group CV)** | **`0.7023`** (±0.1069) | **`11.79`** | **`15.52`** |
| `RandomForestRegressor` (Grouped Holdout: 33 unseen countries, 148 rows) | `0.7290` | `12.25` | `16.05` |
| `RandomForestRegressor` (Temporal Holdout: train ≤2021, test 2022–2024, 155 rows) | `0.6085` | `11.18` | *N/A* |

- **Unavailable Metrics (Explicitly Reported):** **Confusion matrices, ROC-AUC, precision, recall, and F1-score do not exist** because the implemented ML model is a continuous **regression** model (`RandomForestRegressor` predicting `%` account ownership), not a binary classifier.

### Permutation Feature Importance (Grouped Holdout, 33 Unseen Countries)
1. `NY.GDP.PCAP.PP.KD` (GDP per capita, PPP): **`0.5977 ± 0.0818`**
2. `IT.NET.USER.ZS` (Internet users %): **`0.3040 ± 0.0396`**
3. `FB.CBK.BRCH.P5` (Commercial bank branches / 100k adults): **`0.0439 ± 0.0084`**
4. `IT.CEL.SETS.P2` (Mobile subscriptions / 100 people): **`0.0351 ± 0.0108`**
5. `EG.ELC.ACCS.ZS` (Electricity access %): **`0.0110 ± 0.0087`**

---

## 4. Presentation Assets & Slide 4 Guide

All four 300 DPI PNGs are saved in `presentation_assets/`:

| File | Content | Recommended Slide |
|---|---|---|
| `02_country_inclusion_insights.png` | **2024 Actual vs. Macro Model Estimate** across 10 focus economies | **Slide 4 (Primary Visual)** — Best single visual for Slide 4 (*Data & Intelligence*). Clearly shows how Kenya (`90.1%` vs `44.5%`), India (`89.0%` vs `39.8%`), Ghana (`81.2%` vs `52.7%`), and Nigeria (`63.3%` vs `46.1%`) outperform macro-income expectations via digital/mobile-money rails, while Egypt (`43.1%` vs `70.7%`) and Mexico (`53.0%` vs `74.1%`) show inclusion gaps. |
| `01_feature_importance.png` | **Permutation Feature Importance** (`0.5977` GDP/capita, `0.3040` Internet) | **Slide 4 (Secondary / Right-hand inset)** — Pair beside `02_country_inclusion_insights.png` on Slide 4 if using a 2-chart layout, or keep in Appendix/Q&A to prove GDP/capita + Internet access dominate physical bank branches (`0.0439`). |
| `03_model_evaluation_comparison.png` | **Model Selection & Holdout Generalization** (`Dummy` vs `Ridge` vs `RandomForest`) | **Q&A / Technical Backup Slide** — Demonstrates rigorous grouped-by-country and temporal validation without data leakage. |
| `04_wbes_outage_context.png` | **Firms Experiencing Electrical Outages** (`IC.ELC.OUTG.ZS`: ZAF `92.0%`, NGA `82.5%`, KEN `74.6%`, GHA `73.8%`) | **Slide 1 or Slide 2 (Problem Statement)** — Descriptive World Bank evidence showing why diesel/solar efficiency directly impacts MSME cashflow. |

