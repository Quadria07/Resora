import json
from functools import lru_cache
from pathlib import Path

REPORT_PATH = (
    Path(__file__).resolve().parents[3]
    / "ml"
    / "artifacts"
    / "inclusion_model_report.json"
)


@lru_cache
def _load_report() -> dict[str, object] | None:
    if not REPORT_PATH.exists():
        return None
    return json.loads(REPORT_PATH.read_text(encoding="utf-8"))


def get_inclusion_insights(country_iso3: str | None = None) -> dict[str, object]:
    """Return verified ML inclusion insights and optional country out-of-fold snapshot."""
    report = _load_report()
    if report is None:
        return {
            "available": False,
            "message": "Country-level financial inclusion model artifact not generated.",
        }

    snapshots = report.get("country_snapshots", {})
    country_context = None
    if country_iso3 and isinstance(snapshots, dict):
        country_context = snapshots.get(country_iso3.upper().strip())

    return {
        "available": True,
        "model_scope": report["model_scope"],
        "target_id": report["target_id"],
        "target_name": report["target_name"],
        "dataset_source": report["dataset_source"],
        "usable_records": report["usable_records"],
        "unique_countries": report["unique_countries"],
        "years_covered": report["years_covered"],
        "selected_model": report["selected_model"],
        "cv_comparison": report["cv_comparison"],
        "grouped_holdout_metrics": report["grouped_holdout_metrics"],
        "temporal_holdout_metrics": report["temporal_holdout_metrics"],
        "permutation_importance_on_holdout": report[
            "permutation_importance_on_holdout"
        ],
        "country_context": country_context,
        "limitations": report["limitations"],
    }

