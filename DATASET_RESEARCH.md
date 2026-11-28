# Dataset Research and Validation

This document records the datasets evaluated for Resora, what was directly verified during workspace and network checks, and the practical data strategy for the 24-hour hackathon build.

## 1. Summary of Verified Findings

No single public, immediately downloadable dataset combines **MSME firm-level financial statements**, **credit/distress labels**, and **resource-efficiency (energy, fuel, water, material) consumption** in one table. Attempting to merge country-level macro indicators onto firm-level credit rows as predictive borrower features would introduce an ecological fallacy and is explicitly rejected.

Instead, Resora separates the data layer by analytical purpose:

1. **Country/Sector Context Benchmarks (Verified Live API):** World Bank Enterprise Surveys (WBES) indicators via the World Bank Open Data v2 REST API provide real emerging-market firm context (e.g., percentage of firms experiencing electrical outages).
2. **Firm-Level Financial Distress Baseline (Candidate for Hour-1 ML Training):** Publicly available financial distress or bankruptcy datasets with binary distress/bankruptcy labels, paired with a deterministic, transparent fallback scorecard if a specific download is blocked or imbalanced.
3. **Resource-Efficiency & Cashflow Math (Deterministic Engine):** User-entered business consumption, tariff/unit costs, and equipment upgrade quotes, validated against realistic unit bounds rather than fabricated ML predictions.

---

## 2. Candidate Datasets Evaluated

### 2.1 World Bank Open Data API (Enterprise Surveys Indicators)

- **Exact Dataset / Indicator:** World Bank Development Indicators / Enterprise Surveys (`IC.ELC.OUTG.ZS`: "Firms experiencing electrical outages (% of firms)", plus related outage duration/loss indicators).
- **Source:** `https://api.worldbank.org/v2/country/{ISO3}/indicator/IC.ELC.OUTG.ZS?format=json`
- **Licence:** World Bank Open Data Terms of Use (CC BY 4.0 for WDI indicators).
- **Verification Status:** **Directly Verified via live HTTP GET.**
  - Querying `NGA` (Nigeria) returned HTTP 200 JSON with `lastupdated: "2026-11-11"`, `total: 66`, and a 2025 value of `82.49201202` (% of firms experiencing electrical outages).
- **File Format:** JSON / XML / CSV via REST API, no registration required.
- **Granularity & Limitations:** Country-year aggregates only. Cannot be joined row-for-row with individual MSME loan applications as a borrower-level feature.
- **Role in Resora:** Provides verifiable macro/sector context in the UI and pitch (e.g., demonstrating why backup diesel/energy efficiency is a real operational cost driver for emerging-market firms).

### 2.2 World Bank Enterprise Surveys (WBES) Firm-Level Microdata

- **Exact Dataset:** World Bank Enterprise Surveys Microdata (`enterprisesurveys.org`).
- **Source:** `https://www.enterprisesurveys.org/`
- **Licence:** World Bank Microdata Data Access Protocol (requires registration and confidentiality agreement; approval typically takes 1 to 2 business days).
- **Verification Status:** **Access constraint verified via official portal documentation.**
- **File Format:** Stata (`.dta`) per country/year.
- **Variables:** Covers small, medium, and large enterprises; includes infrastructure/power variables (outage frequency, generator ownership/usage, fuel/electricity costs) and access to finance constraints.
- **Limitations:** Registration approval delay (1 to 2 business days) and `.dta` cleaning overhead make raw WBES microdata impractical as a blocking dependency inside a 24-hour hackathon window.

### 2.3 UCI Statlog (German Credit Data)

- **Exact Dataset:** Statlog (German Credit Data), UCI Machine Learning Repository ID 144.
- **Source:** `https://archive.ics.uci.edu/dataset/144/statlog+german+credit+data` (CSV mirror inspected from `https://raw.githubusercontent.com/selva86/datasets/master/GermanCredit.csv`).
- **Licence:** CC BY 4.0 (UCI repository).
- **Verification Status:** **Directly downloaded and inspected.**
- **File Format:** CSV (`GermanCredit.csv`).
- **Records:** `1,000` rows (excluding header).
- **Actual Columns (21):** `status`, `duration`, `credit_history`, `purpose`, `amount`, `savings`, `employment_duration`, `installment_rate`, `personal_status_sex`, `other_debtors`, `present_residence`, `property`, `age`, `other_installment_plans`, `housing`, `number_credits`, `job`, `people_liable`, `telephone`, `foreign_worker`, `credit_risk`.
- **Target Variable:** `credit_risk` (binary).
- **MSME & Resource Relevance:** **Low.** This dataset represents 1994 German personal/consumer loans (fields include `personal_status_sex`, `age`, `telephone`, `foreign_worker`), not MSME operating financials or resource consumption.
- **Verdict:** **Rejected** for Resora's primary ML model.

### 2.4 Financial Distress Prediction Dataset (GitHub Mirror / Kaggle `shehmansani/financial-distress-prediction`)

- **Exact Dataset:** Financial Distress Prediction (`Financial Distress.csv`).
- **Source:** `https://www.kaggle.com/datasets/shehmansani/financial-distress-prediction` (partial CSV inspected from GitHub mirror).
- **Verification Status:** **Partially inspected.** The GitHub mirror download closed after 25 rows; schema was directly observed.
- **Actual Columns (86):** `Company`, `Time`, `x1` through `x83`, `Financial Distress`.
- **MSME & Resource Relevance:** **Low to Moderate (Explainability Trap).** Features `x1` to `x83` are anonymized numerical codes with no semantic labels in the CSV header. You cannot map user-entered revenue, operating expenses, electricity cost, or debt obligations onto anonymized `x1..x83` columns without guessing.
- **Verdict:** **Rejected** as a user-facing scoring model because inputs cannot be transparently mapped to MSME financial statements.

### 2.5 Taiwanese Bankruptcy Prediction (UCI ID 572)

- **Exact Dataset:** Taiwanese Bankruptcy Prediction, UCI Machine Learning Repository ID 572.
- **Source:** `https://archive.ics.uci.edu/dataset/572/taiwanese+bankruptcy+prediction`
- **Licence:** CC BY 4.0.
- **Verification Status:** **Metadata verified via UCI/literature search; direct static zip download failed archive extraction during automated check** (likely HTML redirect or rate limit; installable via `ucimlrepo` Python package or manual browser download).
- **Reported Dimensions:** `6,819` instances, `96` attributes (95 named financial ratio features + 1 binary target `Bankrupt?`), highly imbalanced (`6,599` non-bankrupt vs `220` bankrupt, ~3.2%).
- **MSME & Resource Relevance:** Contains named accounting ratios (e.g., debt ratio, operating profit rate, cash flow to liability), though it represents Taiwanese corporate filings rather than emerging-market MSMEs, and contains no energy/waste variables.
- **Verdict:** **Viable Benchmark Dataset** if downloaded cleanly in Hour 1 via `ucimlrepo` (`fetch_ucirepo(id=572)`), provided the UI clearly labels the model as trained on corporate financial-ratio data and pairs it with deterministic MSME cashflow math.

### 2.6 Kaggle SME Financial Decision - Risk Prediction Dataset

- **Exact Dataset:** SME Financial Decision - Risk Prediction Dataset.
- **Source:** Kaggle (requires authenticated Kaggle session or `kaggle` CLI API token).
- **Verification Status:** **Unverified raw schema** (Kaggle requires authentication; search summary reports ~15,000 rows, 33 columns, binary `Financial_Distress` target, firmographics, liquidity stability, financial literacy, digital finance adoption).
- **Timeframe Feasibility:** Requires a team member with a Kaggle account to download and profile within the first 45 minutes of the hackathon. If unavailable or if features do not match Resora's intake form, fall back immediately to UCI ID 572 or the deterministic financial scorecard.

---

## 3. Recommended Data Strategy for the 24-Hour MVP

1. **Hour-1 Gate (Max 45 minutes):**
   - Test `ucimlrepo` (`id=572`, Taiwanese Bankruptcy Prediction) and optionally download Kaggle's *SME Financial Decision - Risk Prediction Dataset* locally into `ml/data/` (gitignored).
   - Inspect actual column names, null counts, and class balance before writing model training code.
2. **Strict Separation of Data Layers:**
   - **Layer A (User-Provided + Deterministic Math):** MSME financial profile, monthly resource spend, upgrade CapEx, and DSCR calculation. Zero fabricated ML needed here.
   - **Layer B (Financial Risk / Distress Baseline):** Trained on verified named financial ratios (UCI 572 or Kaggle SME dataset if verified in Hour 1). If neither dataset maps cleanly to the intake fields within 45 minutes, use a **transparent, weighted financial-health scorecard** (DSCR, operating margin, debt-to-revenue, liquidity buffer) with explicit configurable demonstration thresholds.
   - **Layer C (External Benchmark Context):** Live or cached World Bank API (`IC.ELC.OUTG.ZS`) country outage statistics displayed strictly as macro context, never fed into firm-level ML inference.
