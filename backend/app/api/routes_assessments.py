from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_roles
from app.db.session import get_db
from app.models.entities import User
from app.schemas.assessment import (
    AssessmentCreateRequest,
    AssessmentDetail,
    AssessmentSummary,
    AuditEventResponse,
    ReviewDecisionRequest,
    ReviewDecisionResponse,
    SavedScenarioCreate,
    SavedScenarioResponse,
)
from app.schemas.common import AssessmentStatus
from app.services import assessment_service

router = APIRouter(prefix="/api/v1/assessments", tags=["assessments"])


@router.post(
    "",
    response_model=AssessmentDetail,
    status_code=status.HTTP_201_CREATED,
)
def create_assessment(
    payload: AssessmentCreateRequest,
    current_user: User = Depends(require_roles("applicant", "admin")),
    db: Session = Depends(get_db),
) -> AssessmentDetail:
    return assessment_service.create_assessment(db, current_user, payload)


@router.get("", response_model=list[AssessmentSummary])
def list_assessments(
    status_filter: AssessmentStatus | None = Query(default=None, alias="status"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[AssessmentSummary]:
    return assessment_service.list_assessments(
        db, current_user, status_filter=status_filter
    )


@router.get("/{assessment_id}", response_model=AssessmentDetail)
def get_assessment(
    assessment_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AssessmentDetail:
    return assessment_service.get_assessment_detail(db, current_user, assessment_id)


@router.put("/{assessment_id}", response_model=AssessmentDetail)
def update_assessment(
    assessment_id: str,
    payload: AssessmentCreateRequest,
    current_user: User = Depends(require_roles("applicant", "admin")),
    db: Session = Depends(get_db),
) -> AssessmentDetail:
    return assessment_service.update_assessment(
        db, current_user, assessment_id, payload
    )


@router.post(
    "/{assessment_id}/decisions",
    response_model=ReviewDecisionResponse,
    status_code=status.HTTP_201_CREATED,
)
def record_decision(
    assessment_id: str,
    payload: ReviewDecisionRequest,
    reviewer: User = Depends(require_roles("reviewer", "admin")),
    db: Session = Depends(get_db),
) -> ReviewDecisionResponse:
    return assessment_service.record_review_decision(
        db, reviewer, assessment_id, payload
    )


@router.get("/{assessment_id}/audit", response_model=list[AuditEventResponse])
def get_audit_log(
    assessment_id: str,
    _: User = Depends(require_roles("reviewer", "admin")),
    db: Session = Depends(get_db),
) -> list[AuditEventResponse]:
    return assessment_service.get_assessment_audit_log(db, assessment_id)


@router.post(
    "/{assessment_id}/scenarios",
    response_model=SavedScenarioResponse,
    status_code=status.HTTP_201_CREATED,
)
def save_scenario(
    assessment_id: str,
    payload: SavedScenarioCreate,
    current_user: User = Depends(require_roles("applicant", "admin")),
    db: Session = Depends(get_db),
) -> SavedScenarioResponse:
    return assessment_service.save_simulator_scenario(
        db, current_user, assessment_id, payload
    )


@router.get("/{assessment_id}/scenarios", response_model=list[SavedScenarioResponse])
def list_scenarios(
    assessment_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[SavedScenarioResponse]:
    return assessment_service.list_saved_scenarios(db, current_user, assessment_id)

