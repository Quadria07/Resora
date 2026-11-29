import time
from typing import Any

import httpx

FX_API_URL = "https://open.er-api.com/v6/latest/USD"
FX_SOURCE_NAME = "ExchangeRate-API (open.er-api.com)"
FX_CACHE_TTL_SECONDS = 3600

SUPPORTED_CURRENCIES = {
    "NGN",
    "GHS",
    "GBP",
    "USD",
    "KES",
    "EUR",
    "ZAR",
    "EGP",
    "INR",
    "BRL",
}

COUNTRY_TO_CURRENCY = {
    "NG": "NGN",
    "GH": "GHS",
    "GB": "GBP",
    "UK": "GBP",
    "US": "USD",
    "KE": "KES",
    "ZA": "ZAR",
    "EG": "EGP",
    "IN": "INR",
    "BR": "BRL",
    "DE": "EUR",
    "FR": "EUR",
    "ES": "EUR",
    "IT": "EUR",
    "NL": "EUR",
    "IE": "EUR",
}

_fx_cache: dict[str, Any] = {"expires_at": 0.0, "payload": None}


def reset_fx_cache() -> None:
    """Clear in-memory FX rate cache (used in tests)."""
    _fx_cache["expires_at"] = 0.0
    _fx_cache["payload"] = None


def detect_currency_from_hints(
    country_hint: str | None,
    accept_language: str | None,
) -> tuple[str, str, str]:
    """Resolve country and currency from explicit hint or Accept-Language header."""
    if country_hint:
        cc = country_hint.strip().upper()[:2]
        if cc in COUNTRY_TO_CURRENCY:
            return cc, COUNTRY_TO_CURRENCY[cc], "country_hint"

    if accept_language:
        # Parse tags like 'en-NG,en-US;q=0.9,en;q=0.8'
        for part in accept_language.split(","):
            tag = part.split(";")[0].strip()
            if "-" in tag:
                region = tag.split("-")[-1].upper()
                if region in COUNTRY_TO_CURRENCY:
                    return region, COUNTRY_TO_CURRENCY[region], "accept_language"

    return "US", "USD", "default_fallback"


def fetch_fx_rates(
    country_hint: str | None = None,
    accept_language: str | None = None,
) -> dict[str, Any]:
    """Return cached live FX rates (USD base) or graceful unavailable status."""
    country, currency, method = detect_currency_from_hints(
        country_hint=country_hint,
        accept_language=accept_language,
    )

    now = time.monotonic()
    cached = _fx_cache.get("payload")
    if cached is not None and now < float(_fx_cache["expires_at"]):
        return {
            **cached,
            "detected_country": country,
            "detected_currency": currency,
            "detection_method": method,
        }

    try:
        resp = httpx.get(FX_API_URL, timeout=4.0)
        resp.raise_for_status()
        data = resp.json()
        raw_rates = data.get("rates", {})
        if not isinstance(raw_rates, dict) or "USD" not in raw_rates:
            raise ValueError("Invalid FX provider payload")

        filtered_rates = {
            code: float(raw_rates[code])
            for code in sorted(SUPPORTED_CURRENCIES)
            if code in raw_rates
        }
        payload = {
            "available": True,
            "base_code": "USD",
            "rates": filtered_rates,
            "source": FX_SOURCE_NAME,
            "updated_at": data.get("time_last_update_utc") or "Recent",
            "message": None,
        }
        _fx_cache["payload"] = payload
        _fx_cache["expires_at"] = now + FX_CACHE_TTL_SECONDS
        return {
            **payload,
            "detected_country": country,
            "detected_currency": currency,
            "detection_method": method,
        }
    except (httpx.HTTPError, ValueError, KeyError):
        return {
            "available": False,
            "base_code": "USD",
            "detected_country": country,
            "detected_currency": currency,
            "detection_method": method,
            "rates": {},
            "source": FX_SOURCE_NAME,
            "updated_at": None,
            "message": "Live exchange rates are temporarily unavailable. Showing original assessment currency.",
        }
