import uuid
from datetime import UTC, datetime
from decimal import Decimal

from sqlalchemy import BigInteger, DateTime, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


def _uuid_str() -> str:
    return str(uuid.uuid4())


def _utcnow() -> datetime:
    return datetime.now(UTC)


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    email: Mapped[str] = mapped_column(String(254), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    full_name: Mapped[str] = mapped_column(String(120))
    role: Mapped[str] = mapped_column(String(20), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class Assessment(Base):
    __tablename__ = "assessments"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    owner_user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id"), index=True
    )
    business_name: Mapped[str] = mapped_column(String(140))
    sector: Mapped[str] = mapped_column(String(80))
    country_iso3: Mapped[str] = mapped_column(String(3), index=True)
    currency_code: Mapped[str] = mapped_column(String(3))

    monthly_revenue_minor: Mapped[int] = mapped_column(BigInteger)
    monthly_opex_minor: Mapped[int] = mapped_column(BigInteger)
    existing_monthly_debt_service_minor: Mapped[int] = mapped_column(BigInteger)
    existing_total_debt_minor: Mapped[int] = mapped_column(BigInteger)
    cash_reserves_minor: Mapped[int] = mapped_column(BigInteger, default=0)
    proposed_financing_amount_minor: Mapped[int] = mapped_column(BigInteger)
    annual_interest_rate_pct: Mapped[Decimal] = mapped_column(Numeric(8, 4))
    tenor_months: Mapped[int] = mapped_column(Integer)

    total_investment_cost_minor: Mapped[int] = mapped_column(BigInteger)
    total_monthly_savings_minor: Mapped[int] = mapped_column(BigInteger)
    total_annual_savings_minor: Mapped[int] = mapped_column(BigInteger)
    proposed_monthly_debt_service_minor: Mapped[int] = mapped_column(BigInteger)
    net_monthly_cashflow_delta_minor: Mapped[int] = mapped_column(BigInteger)
    dscr_baseline: Mapped[Decimal | None] = mapped_column(Numeric(12, 4), nullable=True)
    dscr_post_base: Mapped[Decimal | None] = mapped_column(Numeric(12, 4), nullable=True)
    simple_payback_months: Mapped[Decimal | None] = mapped_column(
        Numeric(12, 4), nullable=True
    )
    screening_score: Mapped[int] = mapped_column(Integer)
    scenarios_json: Mapped[str] = mapped_column(Text)
    scorecard_json: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(24), index=True, default="SUBMITTED")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, index=True
    )

    resource_items: Mapped[list["ResourceItem"]] = relationship(
        back_populates="assessment", cascade="all, delete-orphan"
    )
    decisions: Mapped[list["ReviewDecision"]] = relationship(
        back_populates="assessment", cascade="all, delete-orphan"
    )
    saved_scenarios: Mapped[list["SavedScenario"]] = relationship(
        back_populates="assessment", cascade="all, delete-orphan"
    )


class ResourceItem(Base):
    __tablename__ = "resource_items"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    assessment_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("assessments.id"), index=True
    )
    resource_type: Mapped[str] = mapped_column(String(24))
    unit_label: Mapped[str] = mapped_column(String(32))
    current_monthly_units: Mapped[Decimal] = mapped_column(Numeric(16, 4))
    current_monthly_spend_minor: Mapped[int] = mapped_column(BigInteger)
    proposed_efficiency_gain_pct: Mapped[Decimal] = mapped_column(Numeric(8, 4))
    investment_cost_minor: Mapped[int] = mapped_column(BigInteger)
    projected_units_saved: Mapped[Decimal] = mapped_column(Numeric(16, 4))
    projected_units_after: Mapped[Decimal] = mapped_column(Numeric(16, 4))
    monthly_savings_minor: Mapped[int] = mapped_column(BigInteger)
    annual_savings_minor: Mapped[int] = mapped_column(BigInteger)

    assessment: Mapped["Assessment"] = relationship(back_populates="resource_items")


class ReviewDecision(Base):
    __tablename__ = "review_decisions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    assessment_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("assessments.id"), index=True
    )
    reviewer_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id"), index=True
    )
    decision: Mapped[str] = mapped_column(String(24))
    rationale: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    assessment: Mapped["Assessment"] = relationship(back_populates="decisions")


class AuditEvent(Base):
    __tablename__ = "audit_events"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    assessment_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("assessments.id"), index=True
    )
    actor_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), index=True)
    event_type: Mapped[str] = mapped_column(String(48))
    payload_json: Mapped[str] = mapped_column(Text)
    prev_hash: Mapped[str] = mapped_column(String(64))
    event_hash: Mapped[str] = mapped_column(String(64), index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, index=True
    )


class SavedScenario(Base):
    __tablename__ = "saved_scenarios"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    assessment_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("assessments.id"), index=True
    )
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), index=True)
    fuel_spend_minor: Mapped[int] = mapped_column(BigInteger)
    electricity_spend_minor: Mapped[int] = mapped_column(BigInteger)
    materials_spend_minor: Mapped[int] = mapped_column(BigInteger)
    monthly_savings_minor: Mapped[int] = mapped_column(BigInteger)
    annual_savings_minor: Mapped[int] = mapped_column(BigInteger)
    dscr_post: Mapped[Decimal | None] = mapped_column(Numeric(12, 4), nullable=True)
    note: Mapped[str] = mapped_column(String(255), default="")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, index=True
    )

    assessment: Mapped["Assessment"] = relationship(back_populates="saved_scenarios")
