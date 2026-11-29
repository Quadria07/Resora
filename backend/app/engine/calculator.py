from dataclasses import dataclass
from decimal import ROUND_HALF_UP, Decimal

from app.schemas.assessment import AssessmentCreateRequest, ScenarioOutcome

HUNDRED = Decimal(100)
TWELVE = Decimal(12)
QUANT_4 = Decimal("0.0001")


def _round_minor(value: Decimal) -> int:
    return int(value.quantize(Decimal(1), rounding=ROUND_HALF_UP))


def _quant4(value: Decimal) -> Decimal:
    return value.quantize(QUANT_4, rounding=ROUND_HALF_UP)


@dataclass(frozen=True)
class ComputedResourceItem:
    resource_type: str
    unit_label: str
    current_monthly_units: Decimal
    current_monthly_spend_minor: int
    proposed_efficiency_gain_pct: Decimal
    investment_cost_minor: int
    projected_units_saved: Decimal
    projected_units_after: Decimal
    monthly_savings_minor: int
    annual_savings_minor: int


@dataclass(frozen=True)
class EngineOutput:
    items: list[ComputedResourceItem]
    total_investment_cost_minor: int
    total_monthly_savings_minor: int
    total_annual_savings_minor: int
    proposed_monthly_debt_service_minor: int
    net_monthly_cashflow_delta_minor: int
    dscr_baseline: Decimal | None
    dscr_post_base: Decimal | None
    simple_payback_months: Decimal | None
    scenarios: list[ScenarioOutcome]


def compute_monthly_installment_minor(
    principal_minor: int,
    annual_interest_rate_pct: Decimal,
    tenor_months: int,
) -> int:
    """Compute standard amortizing monthly payment in minor currency units."""
    if principal_minor <= 0:
        return 0
    if annual_interest_rate_pct <= 0:
        return _round_minor(Decimal(principal_minor) / Decimal(tenor_months))

    monthly_rate = (annual_interest_rate_pct / HUNDRED) / TWELVE
    factor = (Decimal(1) + monthly_rate) ** tenor_months
    payment = Decimal(principal_minor) * (monthly_rate * factor) / (factor - Decimal(1))
    return _round_minor(payment)


def _compute_dscr(noi_minor: int, debt_service_minor: int) -> Decimal | None:
    if debt_service_minor <= 0:
        return None
    return _quant4(Decimal(noi_minor) / Decimal(debt_service_minor))


def run_resource_efficiency_engine(payload: AssessmentCreateRequest) -> EngineOutput:
    """Compute deterministic resource savings, loan service, DSCR, and scenarios."""
    computed_items: list[ComputedResourceItem] = []
    total_investment = 0
    total_monthly_savings = 0

    for item in payload.resource_items:
        ratio = item.proposed_efficiency_gain_pct / HUNDRED
        units_saved = _quant4(item.current_monthly_units * ratio)
        units_after = _quant4(item.current_monthly_units - units_saved)
        monthly_savings = _round_minor(Decimal(item.current_monthly_spend_minor) * ratio)
        annual_savings = monthly_savings * 12

        total_investment += item.investment_cost_minor
        total_monthly_savings += monthly_savings

        computed_items.append(
            ComputedResourceItem(
                resource_type=item.resource_type,
                unit_label=item.unit_label,
                current_monthly_units=_quant4(item.current_monthly_units),
                current_monthly_spend_minor=item.current_monthly_spend_minor,
                proposed_efficiency_gain_pct=_quant4(item.proposed_efficiency_gain_pct),
                investment_cost_minor=item.investment_cost_minor,
                projected_units_saved=units_saved,
                projected_units_after=units_after,
                monthly_savings_minor=monthly_savings,
                annual_savings_minor=annual_savings,
            )
        )

    if payload.proposed_financing_amount_minor > total_investment:
        raise ValueError(
            "proposed_financing_amount_minor cannot exceed total_investment_cost_minor"
        )

    proposed_debt_service = compute_monthly_installment_minor(
        principal_minor=payload.proposed_financing_amount_minor,
        annual_interest_rate_pct=payload.annual_interest_rate_pct,
        tenor_months=payload.tenor_months,
    )

    noi_base = payload.monthly_revenue_minor - payload.monthly_opex_minor
    dscr_baseline = _compute_dscr(
        noi_base, payload.existing_monthly_debt_service_minor
    )
    total_post_debt_service = (
        payload.existing_monthly_debt_service_minor + proposed_debt_service
    )

    scenario_specs = [
        ("Conservative", 70, 0),
        ("Base", 100, 0),
        ("Stress", 70, 10),
    ]
    scenarios: list[ScenarioOutcome] = []
    dscr_post_base: Decimal | None = None

    for name, eff_pct, opex_stress_pct in scenario_specs:
        realized_savings = _round_minor(
            Decimal(total_monthly_savings) * Decimal(eff_pct) / HUNDRED
        )
        stressed_opex = _round_minor(
            Decimal(payload.monthly_opex_minor)
            * (HUNDRED + Decimal(opex_stress_pct))
            / HUNDRED
        )
        noi_post = payload.monthly_revenue_minor - stressed_opex + realized_savings
        dscr_post = _compute_dscr(noi_post, total_post_debt_service)
        net_delta = realized_savings - proposed_debt_service

        if name == "Base":
            dscr_post_base = dscr_post

        scenarios.append(
            ScenarioOutcome(
                scenario_name=name,
                efficiency_realization_pct=eff_pct,
                opex_stress_pct=opex_stress_pct,
                total_monthly_savings_minor=realized_savings,
                proposed_monthly_debt_service_minor=proposed_debt_service,
                net_monthly_cashflow_delta_minor=net_delta,
                dscr_post=dscr_post,
            )
        )

    payback_months: Decimal | None = None
    if total_monthly_savings > 0:
        payback_months = _quant4(
            Decimal(total_investment) / Decimal(total_monthly_savings)
        )

    return EngineOutput(
        items=computed_items,
        total_investment_cost_minor=total_investment,
        total_monthly_savings_minor=total_monthly_savings,
        total_annual_savings_minor=total_monthly_savings * 12,
        proposed_monthly_debt_service_minor=proposed_debt_service,
        net_monthly_cashflow_delta_minor=total_monthly_savings - proposed_debt_service,
        dscr_baseline=dscr_baseline,
        dscr_post_base=dscr_post_base,
        simple_payback_months=payback_months,
        scenarios=scenarios,
    )
