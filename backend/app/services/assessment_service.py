import json
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.engine.calculator import _compute_dscr, run_resource_efficiency_engine
from app.ml.screener import evaluate_financial_readiness
from app.models.entities import (
    Assessment,
    AuditEvent,
    ResourceItem,
    ReviewDecision,
    SavedScenario,
    User,
)
from app.schemas.assessment import (
    AssessmentCreateRequest,
    AssessmentDetail,
    AssessmentSummary,
    AuditEventResponse,
    ResourceItemResult,
    ReviewDecisionRequest,
    ReviewDecisionResponse,
    SavedScenarioCreate,
    SavedScenarioResponse,
    ScenarioOutcome,
    ScorecardResult,
)
from app.services.audit_service import append_audit_event, verify_audit_chain

PROVENANCE_MAP = {
    "financial_baseline": "USER_PROVIDED",
    "resource_baseline": "USER_PROVIDED",
    "equipment_proposal": "EQUIPMENT_QUOTE",
    "savings_and_dscr": "PROJECTED",
    "outage_benchmark": "BENCHMARK_CONTEXT",
}


def create_assessment(
    db: Session,
    current_user: User,
    payload: AssessmentCreateRequest,
) -> AssessmentDetail:
    try:
        engine_out = run_resource_efficiency_engine(payload)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    scorecard = evaluate_financial_readiness(payload, engine_out)
    scenarios_json = json.dumps(
        [s.model_dump(mode="json") for s in engine_out.scenarios]
    )
    scorecard_json = json.dumps(scorecard.model_dump(mode="json"))

    assessment = Assessment(
        owner_user_id=current_user.id,
        business_name=payload.business_name,
        sector=payload.sector,
        country_iso3=payload.country_iso3,
        currency_code=payload.currency_code,
        monthly_revenue_minor=payload.monthly_revenue_minor,
        monthly_opex_minor=payload.monthly_opex_minor,
        existing_monthly_debt_service_minor=payload.existing_monthly_debt_service_minor,
        existing_total_debt_minor=payload.existing_total_debt_minor,
        cash_reserves_minor=payload.cash_reserves_minor,
        proposed_financing_amount_minor=payload.proposed_financing_amount_minor,
        annual_interest_rate_pct=payload.annual_interest_rate_pct,
        tenor_months=payload.tenor_months,
        total_investment_cost_minor=engine_out.total_investment_cost_minor,
        total_monthly_savings_minor=engine_out.total_monthly_savings_minor,
        total_annual_savings_minor=engine_out.total_annual_savings_minor,
        proposed_monthly_debt_service_minor=engine_out.proposed_monthly_debt_service_minor,
        net_monthly_cashflow_delta_minor=engine_out.net_monthly_cashflow_delta_minor,
        dscr_baseline=engine_out.dscr_baseline,
        dscr_post_base=engine_out.dscr_post_base,
        simple_payback_months=engine_out.simple_payback_months,
        screening_score=scorecard.score,
        scenarios_json=scenarios_json,
        scorecard_json=scorecard_json,
        status="SUBMITTED",
    )
    for item in engine_out.items:
        assessment.resource_items.append(
            ResourceItem(
                resource_type=item.resource_type,
                unit_label=item.unit_label,
                current_monthly_units=item.current_monthly_units,
                current_monthly_spend_minor=item.current_monthly_spend_minor,
                proposed_efficiency_gain_pct=item.proposed_efficiency_gain_pct,
                investment_cost_minor=item.investment_cost_minor,
                projected_units_saved=item.projected_units_saved,
                projected_units_after=item.projected_units_after,
                monthly_savings_minor=item.monthly_savings_minor,
                annual_savings_minor=item.annual_savings_minor,
            )
        )

    db.add(assessment)
    db.flush()

    append_audit_event(
        db=db,
        assessment_id=assessment.id,
        actor_id=current_user.id,
        event_type="ASSESSMENT_SUBMITTED",
        payload={
            "status": "SUBMITTED",
            "screening_score": scorecard.score,
            "resource_count": len(engine_out.items),
        },
    )
    db.commit()
    db.refresh(assessment)
    return _to_detail(assessment)


def list_assessments(
    db: Session,
    current_user: User,
    status_filter: str | None = None,
) -> list[AssessmentSummary]:
    stmt = select(Assessment).order_by(Assessment.created_at.desc())
    if current_user.role == "applicant":
        stmt = stmt.where(Assessment.owner_user_id == current_user.id)
    if status_filter:
        stmt = stmt.where(Assessment.status == status_filter)
    rows = db.scalars(stmt).all()
    return [
        AssessmentSummary(
            id=r.id,
            business_name=r.business_name,
            sector=r.sector,
            country_iso3=r.country_iso3,
            currency_code=r.currency_code,
            status=r.status,  # type: ignore[arg-type]
            dscr_baseline=r.dscr_baseline,
            dscr_post_base=r.dscr_post_base,
            total_monthly_savings_minor=r.total_monthly_savings_minor,
            screening_score=r.screening_score,
            created_at=r.created_at,
        )
        for r in rows
    ]


def get_assessment_detail(
    db: Session,
    current_user: User,
    assessment_id: str,
) -> AssessmentDetail:
    stmt = (
        select(Assessment)
        .options(selectinload(Assessment.resource_items))
        .where(Assessment.id == assessment_id)
    )
    if current_user.role == "applicant":
        stmt = stmt.where(Assessment.owner_user_id == current_user.id)
    row = db.scalar(stmt)
    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found"
        )
    return _to_detail(row)


def update_assessment(
    db: Session,
    current_user: User,
    assessment_id: str,
    payload: AssessmentCreateRequest,
) -> AssessmentDetail:
    stmt = (
        select(Assessment)
        .options(selectinload(Assessment.resource_items))
        .where(
            Assessment.id == assessment_id,
            Assessment.owner_user_id == current_user.id,
        )
    )
    assessment = db.scalar(stmt)
    if not assessment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found"
        )
    if assessment.status not in {"SUBMITTED", "NEEDS_INFO"}:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Cannot update assessment after final decision ({assessment.status})",
        )

    try:
        engine_out = run_resource_efficiency_engine(payload)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    scorecard = evaluate_financial_readiness(payload, engine_out)
    assessment.business_name = payload.business_name
    assessment.sector = payload.sector
    assessment.country_iso3 = payload.country_iso3
    assessment.currency_code = payload.currency_code
    assessment.monthly_revenue_minor = payload.monthly_revenue_minor
    assessment.monthly_opex_minor = payload.monthly_opex_minor
    assessment.existing_monthly_debt_service_minor = (
        payload.existing_monthly_debt_service_minor
    )
    assessment.existing_total_debt_minor = payload.existing_total_debt_minor
    assessment.cash_reserves_minor = payload.cash_reserves_minor
    assessment.proposed_financing_amount_minor = payload.proposed_financing_amount_minor
    assessment.annual_interest_rate_pct = payload.annual_interest_rate_pct
    assessment.tenor_months = payload.tenor_months
    assessment.total_investment_cost_minor = engine_out.total_investment_cost_minor
    assessment.total_monthly_savings_minor = engine_out.total_monthly_savings_minor
    assessment.total_annual_savings_minor = engine_out.total_annual_savings_minor
    assessment.proposed_monthly_debt_service_minor = (
        engine_out.proposed_monthly_debt_service_minor
    )
    assessment.net_monthly_cashflow_delta_minor = (
        engine_out.net_monthly_cashflow_delta_minor
    )
    assessment.dscr_baseline = engine_out.dscr_baseline
    assessment.dscr_post_base = engine_out.dscr_post_base
    assessment.simple_payback_months = engine_out.simple_payback_months
    assessment.screening_score = scorecard.score
    assessment.scenarios_json = json.dumps(
        [s.model_dump(mode="json") for s in engine_out.scenarios]
    )
    assessment.scorecard_json = json.dumps(scorecard.model_dump(mode="json"))
    assessment.status = "SUBMITTED"

    assessment.resource_items.clear()
    for item in engine_out.items:
        assessment.resource_items.append(
            ResourceItem(
                resource_type=item.resource_type,
                unit_label=item.unit_label,
                current_monthly_units=item.current_monthly_units,
                current_monthly_spend_minor=item.current_monthly_spend_minor,
                proposed_efficiency_gain_pct=item.proposed_efficiency_gain_pct,
                investment_cost_minor=item.investment_cost_minor,
                projected_units_saved=item.projected_units_saved,
                projected_units_after=item.projected_units_after,
                monthly_savings_minor=item.monthly_savings_minor,
                annual_savings_minor=item.annual_savings_minor,
            )
        )

    db.flush()
    append_audit_event(
        db=db,
        assessment_id=assessment.id,
        actor_id=current_user.id,
        event_type="ASSESSMENT_UPDATED",
        payload={
            "status": "SUBMITTED",
            "screening_score": scorecard.score,
            "resource_count": len(engine_out.items),
        },
    )
    db.commit()
    db.refresh(assessment)
    return _to_detail(assessment)


def record_review_decision(
    db: Session,
    reviewer: User,
    assessment_id: str,
    payload: ReviewDecisionRequest,
) -> ReviewDecisionResponse:
    assessment = db.scalar(select(Assessment).where(Assessment.id == assessment_id))
    if not assessment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found"
        )

    decision = ReviewDecision(
        assessment_id=assessment.id,
        reviewer_id=reviewer.id,
        decision=payload.decision,
        rationale=payload.rationale,
    )
    assessment.status = payload.decision
    db.add(decision)
    db.flush()

    append_audit_event(
        db=db,
        assessment_id=assessment.id,
        actor_id=reviewer.id,
        event_type="REVIEW_DECISION_RECORDED",
        payload={"decision": payload.decision, "decision_id": decision.id},
    )
    db.commit()
    db.refresh(decision)
    return ReviewDecisionResponse(
        id=decision.id,
        assessment_id=decision.assessment_id,
        reviewer_id=decision.reviewer_id,
        decision=decision.decision,  # type: ignore[arg-type]
        rationale=decision.rationale,
        created_at=decision.created_at,
    )


def get_assessment_audit_log(db: Session, assessment_id: str) -> list[AuditEventResponse]:
    events = db.scalars(
        select(AuditEvent)
        .where(AuditEvent.assessment_id == assessment_id)
        .order_by(AuditEvent.created_at.asc(), AuditEvent.id.asc())
    ).all()
    if not events:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No audit events found for assessment",
        )
    verified = verify_audit_chain(list(events))
    return [
        AuditEventResponse(
            id=ev.id,
            assessment_id=ev.assessment_id,
            actor_id=ev.actor_id,
            event_type=ev.event_type,
            prev_hash=ev.prev_hash,
            event_hash=ev.event_hash,
            chain_valid=valid,
            created_at=ev.created_at,
        )
        for ev, valid in verified
    ]


def save_simulator_scenario(
    db: Session,
    current_user: User,
    assessment_id: str,
    payload: SavedScenarioCreate,
) -> SavedScenarioResponse:
    stmt = (
        select(Assessment)
        .options(selectinload(Assessment.resource_items))
        .where(Assessment.id == assessment_id)
    )
    if current_user.role == "applicant":
        stmt = stmt.where(Assessment.owner_user_id == current_user.id)
    assessment = db.scalar(stmt)
    if not assessment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found"
        )

    baseline_by_type = {
        "fuel": sum(
            ri.current_monthly_spend_minor
            for ri in assessment.resource_items
            if ri.resource_type == "diesel"
        ),
        "electricity": sum(
            ri.current_monthly_spend_minor
            for ri in assessment.resource_items
            if ri.resource_type == "electricity"
        ),
        "materials": sum(
            ri.current_monthly_spend_minor
            for ri in assessment.resource_items
            if ri.resource_type in {"materials", "water"}
        ),
    }
    if (
        payload.fuel_spend_minor > baseline_by_type["fuel"]
        or payload.electricity_spend_minor > baseline_by_type["electricity"]
        or payload.materials_spend_minor > baseline_by_type["materials"]
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Target resource spend cannot exceed baseline monthly spend",
        )

    monthly_savings = (
        (baseline_by_type["fuel"] - payload.fuel_spend_minor)
        + (baseline_by_type["electricity"] - payload.electricity_spend_minor)
        + (baseline_by_type["materials"] - payload.materials_spend_minor)
    )
    annual_savings = monthly_savings * 12
    noi_post = (
        assessment.monthly_revenue_minor
        - assessment.monthly_opex_minor
        + monthly_savings
    )
    total_debt_service = (
        assessment.existing_monthly_debt_service_minor
        + assessment.proposed_monthly_debt_service_minor
    )
    dscr_post: Decimal | None = _compute_dscr(noi_post, total_debt_service)

    scenario = SavedScenario(
        assessment_id=assessment.id,
        user_id=current_user.id,
        fuel_spend_minor=payload.fuel_spend_minor,
        electricity_spend_minor=payload.electricity_spend_minor,
        materials_spend_minor=payload.materials_spend_minor,
        monthly_savings_minor=monthly_savings,
        annual_savings_minor=annual_savings,
        dscr_post=dscr_post,
        note=payload.note,
    )
    db.add(scenario)
    db.flush()

    append_audit_event(
        db=db,
        assessment_id=assessment.id,
        actor_id=current_user.id,
        event_type="SIMULATOR_SCENARIO_SAVED",
        payload={
            "scenario_id": scenario.id,
            "monthly_savings_minor": monthly_savings,
        },
    )
    db.commit()
    db.refresh(scenario)
    return SavedScenarioResponse(
        id=scenario.id,
        assessment_id=scenario.assessment_id,
        user_id=scenario.user_id,
        fuel_spend_minor=scenario.fuel_spend_minor,
        electricity_spend_minor=scenario.electricity_spend_minor,
        materials_spend_minor=scenario.materials_spend_minor,
        monthly_savings_minor=scenario.monthly_savings_minor,
        annual_savings_minor=scenario.annual_savings_minor,
        dscr_post=scenario.dscr_post,
        note=scenario.note,
        created_at=scenario.created_at,
    )


def list_saved_scenarios(
    db: Session,
    current_user: User,
    assessment_id: str,
) -> list[SavedScenarioResponse]:
    stmt = select(Assessment).where(Assessment.id == assessment_id)
    if current_user.role == "applicant":
        stmt = stmt.where(Assessment.owner_user_id == current_user.id)
    assessment = db.scalar(stmt)
    if not assessment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found"
        )

    rows = db.scalars(
        select(SavedScenario)
        .where(SavedScenario.assessment_id == assessment_id)
        .order_by(SavedScenario.created_at.desc())
    ).all()
    return [
        SavedScenarioResponse(
            id=r.id,
            assessment_id=r.assessment_id,
            user_id=r.user_id,
            fuel_spend_minor=r.fuel_spend_minor,
            electricity_spend_minor=r.electricity_spend_minor,
            materials_spend_minor=r.materials_spend_minor,
            monthly_savings_minor=r.monthly_savings_minor,
            annual_savings_minor=r.annual_savings_minor,
            dscr_post=r.dscr_post,
            note=r.note,
            created_at=r.created_at,
        )
        for r in rows
    ]


def _to_detail(row: Assessment) -> AssessmentDetail:
    scenarios = [ScenarioOutcome(**s) for s in json.loads(row.scenarios_json)]
    scorecard = ScorecardResult(**json.loads(row.scorecard_json))
    items = [
        ResourceItemResult(
            id=ri.id,
            resource_type=ri.resource_type,  # type: ignore[arg-type]
            unit_label=ri.unit_label,
            current_monthly_units=ri.current_monthly_units,
            current_monthly_spend_minor=ri.current_monthly_spend_minor,
            proposed_efficiency_gain_pct=ri.proposed_efficiency_gain_pct,
            investment_cost_minor=ri.investment_cost_minor,
            projected_units_saved=ri.projected_units_saved,
            projected_units_after=ri.projected_units_after,
            monthly_savings_minor=ri.monthly_savings_minor,
            annual_savings_minor=ri.annual_savings_minor,
        )
        for ri in row.resource_items
    ]
    return AssessmentDetail(
        id=row.id,
        owner_user_id=row.owner_user_id,
        business_name=row.business_name,
        sector=row.sector,
        country_iso3=row.country_iso3,
        currency_code=row.currency_code,
        status=row.status,  # type: ignore[arg-type]
        dscr_baseline=row.dscr_baseline,
        dscr_post_base=row.dscr_post_base,
        total_monthly_savings_minor=row.total_monthly_savings_minor,
        screening_score=row.screening_score,
        created_at=row.created_at,
        monthly_revenue_minor=row.monthly_revenue_minor,
        monthly_opex_minor=row.monthly_opex_minor,
        existing_monthly_debt_service_minor=row.existing_monthly_debt_service_minor,
        existing_total_debt_minor=row.existing_total_debt_minor,
        cash_reserves_minor=row.cash_reserves_minor,
        proposed_financing_amount_minor=row.proposed_financing_amount_minor,
        annual_interest_rate_pct=row.annual_interest_rate_pct,
        tenor_months=row.tenor_months,
        total_investment_cost_minor=row.total_investment_cost_minor,
        total_annual_savings_minor=row.total_annual_savings_minor,
        proposed_monthly_debt_service_minor=row.proposed_monthly_debt_service_minor,
        net_monthly_cashflow_delta_minor=row.net_monthly_cashflow_delta_minor,
        simple_payback_months=row.simple_payback_months,
        resource_items=items,
        scenarios=scenarios,
        scorecard=scorecard,
        provenance_notes=PROVENANCE_MAP,  # type: ignore[arg-type]
    )

