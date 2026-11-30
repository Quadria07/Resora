import ipaddress
import time
from typing import Any

import httpx

FX_API_URL = "https://open.er-api.com/v6/latest/USD"
GEO_API_BASE = "https://ipwho.is/"
FX_SOURCE_NAME = "ExchangeRate-API (open.er-api.com)"
CACHE_TTL_SECONDS = 3600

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

TIMEZONE_TO_COUNTRY = {
    "Africa/Lagos": "NG",
    "Africa/Accra": "GH",
    "Europe/London": "GB",
    "America/New_York": "US",
    "America/Chicago": "US",
    "America/Los_Angeles": "US",
    "Africa/Nairobi": "KE",
    "Africa/Johannesburg": "ZA",
    "Africa/Cairo": "EG",
    "Asia/Kolkata": "IN",
    "America/Sao_Paulo": "BR",
}

_fx_cache: dict[str, Any] = {"expires_at": 0.0, "payload": None}
_geo_cache: dict[str, tuple[float, str]] = {}


def reset_fx_cache() -> None:
    """Clear in-memory FX rate and geolocation caches (used in tests)."""
    _fx_cache["expires_at"] = 0.0
    _fx_cache["payload"] = None
    _geo_cache.clear()


def _is_public_ip(ip_str: str | None) -> bool:
    if not ip_str:
        return False
    try:
        addr = ipaddress.ip_address(ip_str)
        return not (addr.is_private or addr.is_loopback or addr.is_reserved)
    except ValueError:
        return False


def _detect_country_via_ip(client_ip: str | None) -> str | None:
    cache_key = client_ip if _is_public_ip(client_ip) else "self"
    now = time.monotonic()
    cached = _geo_cache.get(cache_key)
    if cached and now < cached[0]:
        return cached[1]

    url = f"{GEO_API_BASE}{cache_key}" if cache_key != "self" else GEO_API_BASE
    try:
        resp = httpx.get(url, timeout=2.5)
        resp.raise_for_status()
        data = resp.json()
        if data.get("success") is True and isinstance(data.get("country_code"), str):
            cc = data["country_code"].strip().upper()[:2]
            if cc:
                _geo_cache[cache_key] = (now + CACHE_TTL_SECONDS, cc)
                return cc
    except (httpx.HTTPError, ValueError, KeyError):
        return None
    return None


def detect_currency_from_signals(
    country_hint: str | None,
    timezone_hint: str | None,
    accept_language: str | None,
    client_ip: str | None,
) -> tuple[str, str, str]:
    """Resolve country and currency: explicit hint -> IP geolocation -> timezone -> locale -> USD fallback."""
    if country_hint:
        cc = country_hint.strip().upper()[:2]
        if cc in COUNTRY_TO_CURRENCY:
            return cc, COUNTRY_TO_CURRENCY[cc], "country_hint"

    ip_cc = _detect_country_via_ip(client_ip)
    if ip_cc and ip_cc in COUNTRY_TO_CURRENCY:
        return ip_cc, COUNTRY_TO_CURRENCY[ip_cc], "ip_geolocation"

    if timezone_hint and timezone_hint.strip() in TIMEZONE_TO_COUNTRY:
        tz_cc = TIMEZONE_TO_COUNTRY[timezone_hint.strip()]
        return tz_cc, COUNTRY_TO_CURRENCY[tz_cc], "timezone_fallback"

    if accept_language:
        for part in accept_language.split(","):
            tag = part.split(";")[0].strip()
            if "-" in tag:
                region = tag.split("-")[-1].upper()
                if region in COUNTRY_TO_CURRENCY:
                    return region, COUNTRY_TO_CURRENCY[region], "locale_fallback"

    return "US", "USD", "default_fallback"


def fetch_fx_rates(
    country_hint: str | None = None,
    timezone_hint: str | None = None,
    accept_language: str | None = None,
    client_ip: str | None = None,
) -> dict[str, Any]:
    """Return cached live FX rates (USD base) and detected visitor currency."""
    country, currency, method = detect_currency_from_signals(
        country_hint=country_hint,
        timezone_hint=timezone_hint,
        accept_language=accept_language,
        client_ip=client_ip,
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
        _fx_cache["expires_at"] = now + CACHE_TTL_SECONDS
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
