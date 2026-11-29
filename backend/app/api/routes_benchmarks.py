from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.api.deps import get_current_user
from app.ml.screener import get_latest_outage_benchmark
from app.models.entities import User
from app.schemas.assessment import OutageBenchmarkResponse

router = APIRouter(prefix="/api/v1/benchmarks", tags=["benchmarks"])


@router.get("/outages/{country_iso3}", response_model=OutageBenchmarkResponse)
def get_country_outage_benchmark(
    country_iso3: str,
    indicator_id: str = Query(default="IC.ELC.OUTG.ZS"),
    _: User = Depends(get_current_user),
) -> OutageBenchmarkResponse:
    allowed = {"IC.ELC.OUTG.ZS", "IC.FRM.OUTG.ZS", "IC.FRM.BKWC.ZS"}
    if indicator_id not in allowed:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Unsupported indicator_id. Choose from: {sorted(allowed)}",
        )
    result = get_latest_outage_benchmark(country_iso3, indicator_id=indicator_id)
    if not result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No benchmark record available for this country code",
        )
    return result

