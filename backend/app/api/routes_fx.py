from fastapi import APIRouter, Header, Query

from app.services.fx_service import fetch_fx_rates

router = APIRouter(prefix="/api/v1/fx", tags=["fx"])


@router.get("/rates")
def get_fx_rates(
    country_hint: str | None = Query(default=None, min_length=2, max_length=2),
    accept_language: str | None = Header(default=None),
) -> dict[str, object]:
    """Return cached live exchange rates and detected visitor currency without GPS."""
    return fetch_fx_rates(
        country_hint=country_hint,
        accept_language=accept_language,
    )

