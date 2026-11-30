from fastapi import APIRouter, Depends, Query

from app.api.deps import get_current_user
from app.ml.inclusion_insights import get_inclusion_insights
from app.models.entities import User

router = APIRouter(prefix="/api/v1/ml", tags=["ml-insights"])


@router.get("/inclusion-insights")
def read_inclusion_insights(
    country_iso3: str | None = Query(default=None, min_length=3, max_length=3),
    _: User = Depends(get_current_user),
) -> dict[str, object]:
    """Return country-level financial inclusion ML model metrics, feature associations, and optional country snapshot."""
    return get_inclusion_insights(country_iso3=country_iso3)

