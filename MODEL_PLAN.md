# AI/ML and Analytical Model Plan

This document defines the defensible AI/ML and analytical strategy for Resora. It avoids unsubstantiated causal claims and ensures every model output can be explained to financing reviewers and hackathon judges.

> **Current Verification Status:** Automated checks confirmed that the downloaded World Bank Enterprise Surveys dataset (`ml/data/wbes_benchmarks.csv`) is country-level benchmark context only, while UCI ID 572 timed out (`WinError 10060`) and Kaggle SME datasets require authenticated download. Accordingly, the **deterministic Financial Readiness & Stress Scorecard (Section 3)** is the active MVP baseline unless a firm-level dataset is downloaded and verified during the Hour-1 gate.

## 1. Design Principles

1. **No Forced ML:** Financial affordability and resource savings are accounting and engineering physics problems. They are computed deterministically in the Resource-Efficiency Engine, not guessed by a neural network.
2. **No Causal Fallacies:** Resora does not claim that reducing energy or material waste causes a specific percentage drop in loan default probability, nor does it claim that SHAP feature attributions prove causation.
3. **Honest Target Definition:** Any ML model included in Resora must state its exact training dataset, prediction target, and scope limitations.

---

## 2. Primary ML Direction: Financial-Distress Risk Screening

### 2.1 Candidate Model (Subject to Hour-1 Data Gate)

- **Primary Training Dataset Candidate:** UCI Taiwanese Bankruptcy Prediction (`id=572`, 6,819 records, 95 financial ratios, target `Bankrupt?`: 220 positive / 6,599 negative) OR Kaggle *SME Financial Decision - Risk Prediction Dataset* (if verified in Hour 1).
- **Prediction Target:** Binary financial distress / bankruptcy indicator (`0 = Non-distressed`, `1 = Distressed`) derived from historical financial ratios.
- **Important Scope Caveat:** If trained on UCI 572, the model outputs a **financial-distress similarity score** based on corporate financial ratios, **not** a calibrated Probability of Default (PD) for an emerging-market MSME loan. The UI and API must label this output as `Financial Distress Risk Signal (Screening Reference)` rather than `Probability of Default`.

### 2.2 Feature Selection (Aligned with MSME Intake)

Only select features that can be computed directly from standard MSME financial inputs (to avoid unmapped or fabricated inputs at inference time):

- Operating Profit Margin (`operating_income / revenue`)
- Net Cashflow Margin (`net_cashflow / revenue`)
- Debt-to-Revenue Ratio (`total_debt / annual_revenue`)
- Debt Service Coverage Ratio (`net_operating_income / total_debt_service`)
- Current Resource Cost Share (`annual_resource_spend / operating_expenses`)

If using UCI 572, map only the subset of UCI columns that correspond directly to these ratios (e.g., Operating Gross Margin, Operating Profit Rate, Debt Ratio %, Cash Flow to Liability) and re-train on that aligned subset so inference requires zero dummy values.

### 2.3 Baseline Model, Validation, and Class Imbalance

- **Baseline Model:** Regularized Logistic Regression (`class_weight="balanced"`) as an interpretable baseline, compared against Gradient Boosted Trees (LightGBM or XGBoost with `scale_pos_weight`) or Random Forest.
- **Validation Strategy:** Stratified 5-fold cross-validation (`StratifiedKFold(n_splits=5, shuffle=True, random_state=42)`) on a held-out 80/20 stratified train/test split.
- **Class Imbalance Handling:** Because bankruptcy/distress datasets are heavily imbalanced (~3.2% positive in UCI 572), accuracy is misleading. Use `class_weight="balanced"` or `scale_pos_weight`, and evaluate probability calibration.
- **Evaluation Metrics:**
  - Primary: **PR-AUC** (Precision-Recall Area Under Curve) and **ROC-AUC**.
  - Secondary: **F2-Score** (weighting recall higher than precision to avoid missing distressed firms), **Recall at fixed Precision**, and **Brier Score** for calibration.

### 2.4 How the Output Is Used in Resora

1. The ML model produces a **screening score (0 to 100)** and **risk tier** (`Low`, `Moderate`, `Elevated` based on configurable demonstration cutoffs) alongside top contributing ratios.
2. It is displayed to the financing reviewer as **one decision-support signal** alongside:
   - Baseline DSCR (before efficiency investment)
   - Post-efficiency DSCR (after projected savings and new loan service)
   - Resource-efficiency payback period
3. It **never** auto-approves or auto-rejects an application.

---

## 3. Mandatory Fallback: Transparent Rules-Based Financial Readiness Scorecard

If the Hour-1 dataset verification reveals that neither UCI 572 nor the Kaggle SME dataset maps cleanly to the MVP intake fields within 45 minutes, Resora will use a **transparent, deterministic Financial Readiness & Stress Scorecard** instead of a fragile ML model:

- **Components (Explicitly Weighted):**
  - Baseline DSCR adequacy
  - Post-investment DSCR improvement
  - Operating expense buffer (`(revenue - opex) / revenue`)
  - Debt-to-annual-revenue burden
  - Payback period relative to financing tenor
- **Why This Fallback Is Defensible:** Every point in the score is 100% auditable, requires zero synthetic training data, has zero domain-mismatch bias, and directly serves the financing reviewer's underwriting workflow.

---

## 4. Limitations and Bias

- **Domain Shift:** Public corporate datasets (Taiwanese listed firms) differ in scale, accounting quality, and macroeconomic volatility from informal or small MSMEs.
- **Label Noise:** Historical distress labels reflect past macro conditions and may not capture sector-specific shocks (e.g., fuel price spikes or grid outages).
- **No Automated Decisions:** Human reviewer sign-off is mandatory for all assessments.

