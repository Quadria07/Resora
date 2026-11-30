from fastapi import APIRouter, Header, Query, Request

from app.services.fx_service import fetch_fx_rates

router = APIRouter(prefix="/api/v1/fx", tags=["fx"])


@router.get("/rates")
def get_fx_rates(
    request: Request,
    country_hint: str | None = Query(default=None, min_length=2, max_length=2),
    tz: str | None = Query(default=None, max_length=64),
    accept_language: str | None = Header(default=None),
) -> dict[str, object]:
    """Return cached live exchange rates and detected visitor currency without GPS."""
    forwarded = request.headers.get("x-forwarded-for")
    client_ip = (
        forwarded.split(",")[0].strip()
        if forwarded
        else (request.client.host if request.client else None)
    )
    return fetch_fx_rates(
        country_hint=country_hint,
        timezone_hint=tz,
        accept_language=accept_language,
        client_ip=client_ip,
    )
