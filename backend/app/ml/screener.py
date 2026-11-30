import csv
from decimal import Decimal
from functools import lru_cache
from pathlib import Path

from app.engine.calculator import EngineOutput
from app.schemas.assessment import (
    AssessmentCreateRequest,
    OutageBenchmarkResponse,
    ScorecardResult,
)

WBES_CSV_PATH = (
    Path(__file__).resolve().parents[3] / "ml" / "data" / "wbes_benchmarks.csv"
)

WBES_ATTRIBUTION = (
    "World Bank Enterprise Surveys (IC.ELC.OUTG.ZS, IC.FRM.OUTG.ZS, "
    "IC.FRM.BKWC.ZS), World Bank Group (https://www.enterprisesurveys.org/en/data), "
    "accessed 2026-11-28, CC BY 4.0."
)


def evaluate_financial_readiness(
    payload: AssessmentCreateRequest,
    engine_output: EngineOutput,
) -> ScorecardResult:
    """Deterministic, transparent Financial Readiness and Stress Scorecard (0 to 100)."""
    score = 0
    drivers: list[str] = []

    # 1. Post-upgrade Base DSCR adequacy (max 35 pts, configurable demonstration cutoffs)
    dscr_base = engine_output.dscr_post_base
    if dscr_base is None:
        score += 30
        drivers.append("No existing or proposed debt service burden (+30)")
    elif dscr_base >= Decimal("1.50"):
        score += 35
        drivers.append(f"Strong Base DSCR ({dscr_base}x >= 1.50x threshold) (+35)")
    elif dscr_base >= Decimal("1.25"):
        score += 28
        drivers.append(f"Adequate Base DSCR ({dscr_base}x >= 1.25x threshold) (+28)")
    elif dscr_base >= Decimal("1.00"):
        score += 15
        drivers.append(f"Tight Base DSCR ({dscr_base}x) (+15)")
    else:
        drivers.append(f"Base DSCR below 1.00x ({dscr_base}x) (+0)")

    # 2. Stress scenario resilience (max 20 pts)
    stress = next(
        (s for s in engine_output.scenarios if s.scenario_name == "Stress"), None
    )
    if stress and (stress.dscr_post is None or stress.dscr_post >= Decimal("1.10")):
        score += 20
        drivers.append("Resilient under Stress scenario (70% savings, +10% OpEx) (+20)")
    elif stress and stress.dscr_post is not None and stress.dscr_post >= Decimal("1.00"):
        score += 10
        drivers.append("Breaks even under Stress scenario (+10)")
    else:
        drivers.append("DSCR drops below 1.00x under Stress scenario (+0)")

    # 3. Operating margin buffer before upgrade (max 20 pts)
    if payload.monthly_revenue_minor > 0:
        op_margin = Decimal(
            payload.monthly_revenue_minor - payload.monthly_opex_minor
        ) / Decimal(payload.monthly_revenue_minor)
        if op_margin >= Decimal("0.20"):
            score += 20
            drivers.append("Operating margin >= 20% (+20)")
        elif op_margin >= Decimal("0.10"):
            score += 12
            drivers.append("Operating margin between 10% and 20% (+12)")
        elif op_margin > Decimal(0):
            score += 5
            drivers.append("Positive but thin operating margin (< 10%) (+5)")
        else:
            drivers.append("Negative baseline operating margin (+0)")

    # 4. Payback period relative to financing tenor (max 15 pts)
    payback = engine_output.simple_payback_months
    if payback is not None and payback <= Decimal(payload.tenor_months) * Decimal("0.5"):
        score += 15
        drivers.append(
            f"Fast payback ({payback} mo <= 50% of {payload.tenor_months} mo tenor) (+15)"
        )
    elif payback is not None and payback <= Decimal(payload.tenor_months):
        score += 9
        drivers.append(f"Payback ({payback} mo) within financing tenor (+9)")
    else:
        drivers.append("Payback exceeds financing tenor (+0)")

    # 5. Net monthly cashflow delta (max 10 pts)
    if engine_output.net_monthly_cashflow_delta_minor > 0:
        score += 10
        drivers.append("Projected monthly savings exceed new loan installment (+10)")
    elif engine_output.net_monthly_cashflow_delta_minor == 0:
        score += 5
        drivers.append("Projected monthly savings match new loan installment (+5)")
    else:
        drivers.append("New loan installment exceeds projected monthly savings (+0)")

    if score >= 75:
        tier = "Strong Readiness"
    elif score >= 50:
        tier = "Moderate Readiness"
    else:
        tier = "Elevated Financial Pressure"

    return ScorecardResult(
        score=score,
        tier=tier,
        method="Deterministic 5-Factor Scorecard (DSCR 35 + Stress 20 + Margin 20 + Payback 15 + Cashflow 10 = 100)",
        drivers=drivers,
        disclaimer=(
            "Decision-support scorecard using transparent, rule-based financial thresholds. "
            "Does not predict loan default probability or replace reviewer underwriting."
        ),
    )


@lru_cache
def _load_wbes_rows() -> list[dict[str, str]]:
    if not WBES_CSV_PATH.exists():
        return []
    with WBES_CSV_PATH.open("r", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def get_latest_outage_benchmark(
    country_iso3: str,
    indicator_id: str = "IC.ELC.OUTG.ZS",
) -> OutageBenchmarkResponse | None:
    """Return the latest verified World Bank Enterprise Surveys indicator for an ISO3 country."""
    code = country_iso3.upper().strip()
    matches = [
        r
        for r in _load_wbes_rows()
        if r["country_iso3"] == code and r["indicator_id"] == indicator_id
    ]
    if indicator_id == "IC.FRM.OUTG.ZS":
        # Recent WDI waves report 0.0 where outage-loss was not collected; avoid treating missing as 0.0%
        matches = [r for r in matches if Decimal(r["value"]) > Decimal(0)]
    if not matches:
        return None
    latest = max(matches, key=lambda r: int(r["year"]))
    return OutageBenchmarkResponse(
        country_iso3=latest["country_iso3"],
        country_name=latest["country_name"],
        year=int(latest["year"]),
        indicator_id=latest["indicator_id"],
        indicator_name=latest["indicator_name"],
        value=Decimal(latest["value"]),
        provenance="BENCHMARK_CONTEXT",
        source_attribution=WBES_ATTRIBUTION,
    )


def get_all_country_benchmarks(country_iso3: str) -> list[OutageBenchmarkResponse]:
    """Return latest verified World Bank indicator values for a country across all 3 codes."""
    indicators = ["IC.ELC.OUTG.ZS", "IC.FRM.OUTG.ZS", "IC.FRM.BKWC.ZS"]
    results: list[OutageBenchmarkResponse] = []
    for ind in indicators:
        item = get_latest_outage_benchmark(country_iso3, indicator_id=ind)
        if item is not None:
            results.append(item)
    return results


def list_benchmark_countries() -> list[dict[str, str]]:
    """Return sorted list of ISO3 country codes and names present in the benchmark CSV."""
    seen: dict[str, str] = {}
    for row in _load_wbes_rows():
        seen[row["country_iso3"]] = row["country_name"]
    return [
        {"country_iso3": code, "country_name": name}
        for code, name in sorted(seen.items())
    ]
