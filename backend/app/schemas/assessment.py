from datetime import datetime
from decimal import Decimal

from pydantic import Field

from app.schemas.common import (
    AssessmentStatus,
    ProvenanceTag,
    ResourceType,
    ReviewDecisionValue,
    StrictSchema,
)


class ResourceItemCreate(StrictSchema):
    resource_type: ResourceType
    unit_label: str = Field(min_length=1, max_length=32)
    current_monthly_units: Decimal = Field(gt=0)
    current_monthly_spend_minor: int = Field(gt=0)
    proposed_efficiency_gain_pct: Decimal = Field(gt=0, le=80)
    investment_cost_minor: int = Field(gt=0)


class AssessmentCreateRequest(StrictSchema):
    business_name: str = Field(min_length=2, max_length=140)
    sector: str = Field(min_length=2, max_length=80)
    country_iso3: str = Field(min_length=3, max_length=3, pattern=r"^[A-Z]{3}$")
    currency_code: str = Field(min_length=3, max_length=3, pattern=r"^[A-Z]{3}$")
    monthly_revenue_minor: int = Field(ge=0)
    monthly_opex_minor: int = Field(ge=0)
    existing_monthly_debt_service_minor: int = Field(default=0, ge=0)
    existing_total_debt_minor: int = Field(default=0, ge=0)
    cash_reserves_minor: int = Field(default=0, ge=0)
    proposed_financing_amount_minor: int = Field(default=0, ge=0)
    annual_interest_rate_pct: Decimal = Field(default=Decimal(0), ge=0, le=100)
    tenor_months: int = Field(default=12, ge=3, le=120)
    resource_items: list[ResourceItemCreate] = Field(min_length=1, max_length=10)


class ScenarioOutcome(StrictSchema):
    scenario_name: str
    efficiency_realization_pct: int
    opex_stress_pct: int
    total_monthly_savings_minor: int
    proposed_monthly_debt_service_minor: int
    net_monthly_cashflow_delta_minor: int
    dscr_post: Decimal | None


class ResourceItemResult(StrictSchema):
    id: str
    resource_type: ResourceType
    unit_label: str
    current_monthly_units: Decimal
    current_monthly_spend_minor: int
    proposed_efficiency_gain_pct: Decimal
    investment_cost_minor: int
    projected_units_saved: Decimal
    projected_units_after: Decimal
    monthly_savings_minor: int
    annual_savings_minor: int


class ScorecardResult(StrictSchema):
    score: int = Field(ge=0, le=100)
    tier: str
    method: str
    drivers: list[str]
    disclaimer: str


class AssessmentSummary(StrictSchema):
    id: str
    business_name: str
    sector: str
    country_iso3: str
    currency_code: str
    status: AssessmentStatus
    dscr_baseline: Decimal | None
    dscr_post_base: Decimal | None
    total_monthly_savings_minor: int
    screening_score: int
    created_at: datetime


class AssessmentDetail(AssessmentSummary):
    owner_user_id: str
    monthly_revenue_minor: int
    monthly_opex_minor: int
    existing_monthly_debt_service_minor: int
    existing_total_debt_minor: int
    cash_reserves_minor: int = 0
    proposed_financing_amount_minor: int
    annual_interest_rate_pct: Decimal
    tenor_months: int
    total_investment_cost_minor: int
    total_annual_savings_minor: int
    proposed_monthly_debt_service_minor: int
    net_monthly_cashflow_delta_minor: int
    simple_payback_months: Decimal | None
    resource_items: list[ResourceItemResult]
    scenarios: list[ScenarioOutcome]
    scorecard: ScorecardResult
    provenance_notes: dict[str, ProvenanceTag]


class ReviewDecisionRequest(StrictSchema):
    decision: ReviewDecisionValue
    rationale: str = Field(min_length=10, max_length=2000)


class ReviewDecisionResponse(StrictSchema):
    id: str
    assessment_id: str
    reviewer_id: str
    decision: ReviewDecisionValue
    rationale: str
    created_at: datetime


class AuditEventResponse(StrictSchema):
    id: str
    assessment_id: str
    actor_id: str
    event_type: str
    prev_hash: str
    event_hash: str
    chain_valid: bool
    created_at: datetime


class OutageBenchmarkResponse(StrictSchema):
    country_iso3: str
    country_name: str
    year: int
    indicator_id: str
    indicator_name: str
    value: Decimal
    provenance: ProvenanceTag = "BENCHMARK_CONTEXT"
    source_attribution: str


class CountryBenchmarksResponse(StrictSchema):
    country_iso3: str
    available: bool
    message: str | None = None
    indicators: list[OutageBenchmarkResponse]
    provenance: ProvenanceTag = "BENCHMARK_CONTEXT"
    source_attribution: str


class SavedScenarioCreate(StrictSchema):
    fuel_spend_minor: int = Field(ge=0)
    electricity_spend_minor: int = Field(ge=0)
    materials_spend_minor: int = Field(ge=0)
    note: str = Field(default="", max_length=255)


class SavedScenarioResponse(StrictSchema):
    id: str
    assessment_id: str
    user_id: str
    fuel_spend_minor: int
    electricity_spend_minor: int
    materials_spend_minor: int
    monthly_savings_minor: int
    annual_savings_minor: int
    dscr_post: Decimal | None
    note: str
    created_at: datetime

