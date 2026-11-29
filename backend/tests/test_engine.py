from decimal import Decimal

import pytest

from app.engine.calculator import (
    compute_monthly_installment_minor,
    run_resource_efficiency_engine,
)
from app.schemas.assessment import AssessmentCreateRequest, ResourceItemCreate


def _sample_request(**overrides) -> AssessmentCreateRequest:
    base = {
        "business_name": "GreenMill Foods",
        "sector": "Agro-Processing",
        "country_iso3": "NGA",
        "currency_code": "NGN",
        "monthly_revenue_minor": 5000000,
        "monthly_opex_minor": 3500000,
        "existing_monthly_debt_service_minor": 500000,
        "existing_total_debt_minor": 6000000,
        "proposed_financing_amount_minor": 1200000,
        "annual_interest_rate_pct": Decimal("12.0"),
        "tenor_months": 12,
        "resource_items": [
            ResourceItemCreate(
                resource_type="diesel",
                unit_label="liters/month",
                current_monthly_units=Decimal(1000),
                current_monthly_spend_minor=1000000,
                proposed_efficiency_gain_pct=Decimal("40.0"),
                investment_cost_minor=1500000,
            )
        ],
    }
    base.update(overrides)
    return AssessmentCreateRequest(**base)


def test_engine_savings_dscr_and_scenarios() -> None:
    out = run_resource_efficiency_engine(_sample_request())
    assert out.total_monthly_savings_minor == 400000
    assert out.total_annual_savings_minor == 4800000
    assert out.dscr_baseline == Decimal("3.0000")
    assert len(out.scenarios) == 3
    names = [s.scenario_name for s in out.scenarios]
    assert names == ["Conservative", "Base", "Stress"]
    assert out.scenarios[0].total_monthly_savings_minor == 280000
    assert out.scenarios[1].total_monthly_savings_minor == 400000
    assert out.dscr_post_base is not None
    assert out.scenarios[2].dscr_post is not None
    assert out.scenarios[2].dscr_post < out.dscr_post_base


def test_zero_existing_debt_returns_none_baseline_dscr() -> None:
    req = _sample_request(
        existing_monthly_debt_service_minor=0,
        proposed_financing_amount_minor=0,
    )
    out = run_resource_efficiency_engine(req)
    assert out.dscr_baseline is None
    assert out.dscr_post_base is None
    assert out.proposed_monthly_debt_service_minor == 0


def test_zero_interest_amortization() -> None:
    payment = compute_monthly_installment_minor(
        principal_minor=1200000,
        annual_interest_rate_pct=Decimal(0),
        tenor_months=12,
    )
    assert payment == 100000


def test_financing_cannot_exceed_investment() -> None:
    req = _sample_request(proposed_financing_amount_minor=2000000)
    with pytest.raises(ValueError, match="cannot exceed"):
        run_resource_efficiency_engine(req)
