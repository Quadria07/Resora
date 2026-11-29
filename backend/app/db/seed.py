from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.entities import User
from app.schemas.assessment import AssessmentCreateRequest, ResourceItemCreate
from app.services.assessment_service import create_assessment


def seed_demo_data(db: Session) -> None:
    """Populate demo users and sample assessments once if the database is empty."""
    existing_user = db.scalar(select(User).limit(1))
    if existing_user:
        return

    applicant = User(
        email="applicant@resora.demo",
        password_hash=hash_password("ResoraDemo123!"),
        full_name="Amina Okafor (MSME Demo)",
        role="applicant",
    )
    reviewer = User(
        email="reviewer@resora.demo",
        password_hash=hash_password("ResoraReview123!"),
        full_name="Tunde Adeyemi (Reviewer Demo)",
        role="reviewer",
    )
    db.add_all([applicant, reviewer])
    db.commit()
    db.refresh(applicant)

    demo_bakery = AssessmentCreateRequest(
        business_name="SunCrust Bakery (Demo)",
        sector="Food Processing",
        country_iso3="NGA",
        currency_code="NGN",
        monthly_revenue_minor=450000000,
        monthly_opex_minor=340000000,
        existing_monthly_debt_service_minor=25000000,
        existing_total_debt_minor=400000000,
        proposed_financing_amount_minor=600000000,
        annual_interest_rate_pct=Decimal("18.0"),
        tenor_months=24,
        resource_items=[
            ResourceItemCreate(
                resource_type="diesel",
                unit_label="liters/month",
                current_monthly_units=Decimal(1400),
                current_monthly_spend_minor=168000000,
                proposed_efficiency_gain_pct=Decimal("45.0"),
                investment_cost_minor=750000000,
            )
        ],
    )
    create_assessment(db, applicant, demo_bakery)

    demo_packaging = AssessmentCreateRequest(
        business_name="RiftValley Packaging Co. (Demo)",
        sector="Light Manufacturing",
        country_iso3="KEN",
        currency_code="KES",
        monthly_revenue_minor=280000000,
        monthly_opex_minor=215000000,
        existing_monthly_debt_service_minor=18000000,
        existing_total_debt_minor=220000000,
        proposed_financing_amount_minor=350000000,
        annual_interest_rate_pct=Decimal("14.5"),
        tenor_months=18,
        resource_items=[
            ResourceItemCreate(
                resource_type="electricity",
                unit_label="kWh/month",
                current_monthly_units=Decimal(8500),
                current_monthly_spend_minor=22100000,
                proposed_efficiency_gain_pct=Decimal("32.0"),
                investment_cost_minor=260000000,
            ),
            ResourceItemCreate(
                resource_type="materials",
                unit_label="kg/month",
                current_monthly_units=Decimal(3200),
                current_monthly_spend_minor=48000000,
                proposed_efficiency_gain_pct=Decimal("22.0"),
                investment_cost_minor=140000000,
            ),
        ],
    )
    create_assessment(db, applicant, demo_packaging)
