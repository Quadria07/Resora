from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.api.deps import get_current_user
from app.ml.screener import (
    WBES_ATTRIBUTION,
    get_all_country_benchmarks,
    get_latest_outage_benchmark,
    list_benchmark_countries,
)
from app.models.entities import User
from app.schemas.assessment import CountryBenchmarksResponse, OutageBenchmarkResponse

router = APIRouter(prefix="/api/v1/benchmarks", tags=["benchmarks"])


@router.get("/countries")
def get_available_countries(
    _: User = Depends(get_current_user),
) -> list[dict[str, str]]:
    return list_benchmark_countries()


@router.get("/countries/{country_iso3}", response_model=CountryBenchmarksResponse)
def get_country_benchmarks(
    country_iso3: str,
    _: User = Depends(get_current_user),
) -> CountryBenchmarksResponse:
    code = country_iso3.upper().strip()
    items = get_all_country_benchmarks(code)
    if not items:
        return CountryBenchmarksResponse(
            country_iso3=code,
            available=False,
            message="No World Bank Enterprise Surveys benchmark records available for this country code.",
            indicators=[],
            provenance="BENCHMARK_CONTEXT",
            source_attribution=WBES_ATTRIBUTION,
        )
    return CountryBenchmarksResponse(
        country_iso3=code,
        available=True,
        indicators=items,
        provenance="BENCHMARK_CONTEXT",
        source_attribution=WBES_ATTRIBUTION,
    )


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
