"""Train and evaluate a country-level financial inclusion drivers model on World Bank data."""

import csv
import json
from pathlib import Path
import urllib.request

import joblib
import numpy as np
import pandas as pd
from sklearn.dummy import DummyRegressor
from sklearn.ensemble import RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.inspection import permutation_importance
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, r2_score, root_mean_squared_error
from sklearn.model_selection import GroupKFold, GroupShuffleSplit
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

TARGET = "FX.OWN.TOTL.ZS"
FEATURES = [
    "NY.GDP.PCAP.PP.KD",
    "IT.NET.USER.ZS",
    "IT.CEL.SETS.P2",
    "EG.ELC.ACCS.ZS",
    "FB.CBK.BRCH.P5",
]
FEATURE_LABELS = {
    "NY.GDP.PCAP.PP.KD": "GDP per capita, PPP (constant 2021 intl $)",
    "IT.NET.USER.ZS": "Individuals using the Internet (% of population)",
    "IT.CEL.SETS.P2": "Mobile cellular subscriptions (per 100 people)",
    "EG.ELC.ACCS.ZS": "Access to electricity (% of population)",
    "FB.CBK.BRCH.P5": "Commercial bank branches (per 100,000 adults)",
}


def fetch_sovereign_iso3() -> dict[str, str]:
    url = "https://api.worldbank.org/v2/country?format=json&per_page=400"
    with urllib.request.urlopen(url, timeout=20) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    countries = {}
    for c in data[1]:
        if c.get("region", {}).get("id") not in (None, "NA"):
            countries[c["id"]] = c["name"]
    return countries


def fetch_indicator(ind: str, sovereign: dict[str, str]) -> list[dict[str, object]]:
    url = (
        f"https://api.worldbank.org/v2/country/all/indicator/{ind}"
        "?format=json&per_page=15000&date=2011:2024"
    )
    with urllib.request.urlopen(url, timeout=25) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    rows = []
    for r in data[1] or []:
        iso3 = r.get("countryiso3code")
        val = r.get("value")
        if iso3 in sovereign and val is not None:
            rows.append(
                {
                    "country_iso3": iso3,
                    "country_name": sovereign[iso3],
                    "year": int(r["date"]),
                    "indicator_id": ind,
                    "value": float(val),
                }
            )
    return rows


def main() -> None:
    root = Path(__file__).resolve().parent
    data_dir = root / "data"
    art_dir = root / "artifacts"
    data_dir.mkdir(parents=True, exist_ok=True)
    art_dir.mkdir(parents=True, exist_ok=True)

    sovereign = fetch_sovereign_iso3()
    all_rows: list[dict[str, object]] = []
    for ind in [TARGET, *FEATURES]:
        all_rows.extend(fetch_indicator(ind, sovereign))

    raw_df = pd.DataFrame(all_rows)
    wide = (
        raw_df.pivot_table(
            index=["country_iso3", "country_name", "year"],
            columns="indicator_id",
            values="value",
        )
        .reset_index()
        .dropna(subset=[TARGET])
        .sort_values(["country_iso3", "year"])
    )

    csv_path = data_dir / "wdi_findex_inclusion.csv"
    wide.to_csv(csv_path, index=False, quoting=csv.QUOTE_MINIMAL)

    X = wide[FEATURES]
    y = wide[TARGET].to_numpy()
    groups = wide["country_iso3"].to_numpy()

    candidates = {
        "DummyMeanBaseline": Pipeline(
            [
                ("imputer", SimpleImputer(strategy="median")),
                ("model", DummyRegressor(strategy="mean")),
            ]
        ),
        "Ridge": Pipeline(
            [
                ("imputer", SimpleImputer(strategy="median")),
                ("scaler", StandardScaler()),
                ("model", Ridge(alpha=1.0)),
            ]
        ),
        "RandomForestRegressor": Pipeline(
            [
                ("imputer", SimpleImputer(strategy="median")),
                (
                    "model",
                    RandomForestRegressor(
                        n_estimators=200,
                        max_depth=8,
                        min_samples_leaf=4,
                        random_state=42,
                    ),
                ),
            ]
        ),
    }

    gkf = GroupKFold(n_splits=5)
    cv_summary: dict[str, dict[str, float]] = {}
    oof_preds: dict[str, np.ndarray] = {}
    for name, pipe in candidates.items():
        r2s, maes, rmses = [], [], []
        oof = np.zeros(len(y), dtype=float)
        for tr_idx, te_idx in gkf.split(X, y, groups):
            pipe.fit(X.iloc[tr_idx], y[tr_idx])
            preds = pipe.predict(X.iloc[te_idx])
            oof[te_idx] = preds
            r2s.append(float(r2_score(y[te_idx], preds)))
            maes.append(float(mean_absolute_error(y[te_idx], preds)))
            rmses.append(float(root_mean_squared_error(y[te_idx], preds)))
        oof_preds[name] = oof
        cv_summary[name] = {
            "group_cv_r2_mean": round(float(np.mean(r2s)), 4),
            "group_cv_r2_std": round(float(np.std(r2s)), 4),
            "group_cv_mae_mean": round(float(np.mean(maes)), 4),
            "group_cv_rmse_mean": round(float(np.mean(rmses)), 4),
        }

    best_name = max(cv_summary, key=lambda k: cv_summary[k]["group_cv_r2_mean"])
    best_pipe = candidates[best_name]
    wide["oof_predicted_pct"] = np.round(oof_preds[best_name], 2)

    # Held-out group split for permutation importance (no country leakage)
    gss = GroupShuffleSplit(n_splits=1, test_size=0.2, random_state=42)
    tr_idx, te_idx = next(gss.split(X, y, groups))
    best_pipe.fit(X.iloc[tr_idx], y[tr_idx])
    holdout_preds = best_pipe.predict(X.iloc[te_idx])
    holdout_metrics = {
        "holdout_countries": int(pd.Series(groups[te_idx]).nunique()),
        "holdout_rows": int(len(te_idx)),
        "holdout_r2": round(float(r2_score(y[te_idx], holdout_preds)), 4),
        "holdout_mae": round(float(mean_absolute_error(y[te_idx], holdout_preds)), 4),
        "holdout_rmse": round(float(root_mean_squared_error(y[te_idx], holdout_preds)), 4),
    }

    perm = permutation_importance(
        best_pipe,
        X.iloc[te_idx],
        y[te_idx],
        n_repeats=20,
        random_state=42,
        scoring="r2",
    )
    importances = sorted(
        [
            {
                "feature_id": f,
                "feature_name": FEATURE_LABELS[f],
                "importance_mean": round(float(m), 4),
                "importance_std": round(float(s), 4),
            }
            for f, m, s in zip(FEATURES, perm.importances_mean, perm.importances_std)
        ],
        key=lambda d: -d["importance_mean"],
    )

    # Temporal evaluation (train <= 2021, test > 2021)
    train_mask = wide["year"] <= 2021
    test_mask = wide["year"] > 2021
    temporal_metrics = {}
    if test_mask.sum() >= 10:
        best_pipe.fit(X.loc[train_mask], y[train_mask])
        t_preds = best_pipe.predict(X.loc[test_mask])
        temporal_metrics = {
            "train_max_year": 2021,
            "test_years": sorted(wide.loc[test_mask, "year"].unique().tolist()),
            "test_rows": int(test_mask.sum()),
            "temporal_r2": round(float(r2_score(y[test_mask], t_preds)), 4),
            "temporal_mae": round(float(mean_absolute_error(y[test_mask], t_preds)), 4),
        }

    # Fit final model on all verified records
    best_pipe.fit(X, y)
    joblib.dump(best_pipe, art_dir / "inclusion_pipeline.joblib")

    latest_per_country = (
        wide.sort_values("year")
        .groupby("country_iso3", as_index=False)
        .last()[["country_iso3", "country_name", "year", TARGET, "oof_predicted_pct"]]
    )
    country_snapshots = {
        row["country_iso3"]: {
            "country_iso3": row["country_iso3"],
            "country_name": row["country_name"],
            "latest_year": int(row["year"]),
            "actual_account_ownership_pct": round(float(row[TARGET]), 2),
            "oof_predicted_account_ownership_pct": float(row["oof_predicted_pct"]),
        }
        for _, row in latest_per_country.iterrows()
    }

    report = {
        "model_scope": "Country-level contextual financial inclusion model (NOT MSME loan eligibility or credit-risk prediction)",
        "target_id": TARGET,
        "target_name": "Account ownership at a financial institution or with a mobile-money-service provider (% of population ages 15+)",
        "dataset_source": "World Bank Open Data API (Global Findex & World Development Indicators), CC BY 4.0",
        "usable_records": int(len(wide)),
        "unique_countries": int(wide["country_iso3"].nunique()),
        "years_covered": sorted([int(yr) for yr in wide["year"].unique()]),
        "selected_model": best_name,
        "cv_comparison": cv_summary,
        "grouped_holdout_metrics": holdout_metrics,
        "temporal_holdout_metrics": temporal_metrics,
        "permutation_importance_on_holdout": importances,
        "country_snapshots": country_snapshots,
        "limitations": [
            "Country-year aggregates (ages 15+) cannot be used to score individual MSMEs or predict loan default.",
            "Permutation feature importance reflects statistical association across countries, not causation.",
            "EG.FEC.RNEW.ZS (renewable energy share) was excluded after audit showed 148/155 missing rows in 2022-2024.",
        ],
    }
    report_path = art_dir / "inclusion_model_report.json"
    report_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()

