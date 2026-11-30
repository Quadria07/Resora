from unittest.mock import MagicMock, patch

import httpx
from fastapi.testclient import TestClient

from app.main import app
from app.services.fx_service import reset_fx_cache


def test_fx_rates_ip_geolocation_and_country_hints() -> None:
    reset_fx_cache()
    fx_resp = MagicMock()
    fx_resp.raise_for_status.return_value = None
    fx_resp.json.return_value = {
        "time_last_update_utc": "Sun, 29 Nov 2026 00:02:31 +0000",
        "rates": {"USD": 1.0, "NGN": 1363.1, "GHS": 11.9, "GBP": 0.763, "KES": 130.0},
    }
    geo_resp = MagicMock()
    geo_resp.raise_for_status.return_value = None
    geo_resp.json.return_value = {"success": True, "country_code": "NG"}

    def fake_get(url: str, timeout: float = 4.0):
        if "ipwho.is" in url:
            return geo_resp
        return fx_resp

    with (
        patch("app.services.fx_service.httpx.get", side_effect=fake_get) as mock_get,
        TestClient(app) as client,
    ):
        # IP geolocation detects Nigeria even when browser Accept-Language is en-US
        r_geo = client.get(
            "/api/v1/fx/rates",
            headers={"Accept-Language": "en-US,en;q=0.9"},
        )
        assert r_geo.status_code == 200
        geo_body = r_geo.json()
        assert geo_body["available"] is True
        assert geo_body["detected_country"] == "NG"
        assert geo_body["detected_currency"] == "NGN"
        assert geo_body["detection_method"] == "ip_geolocation"

        # Simulated visitor country hints (NG, GH, GB, US)
        for hint, expected in [("NG", "NGN"), ("GH", "GHS"), ("GB", "GBP"), ("US", "USD")]:
            r = client.get(f"/api/v1/fx/rates?country_hint={hint}")
            assert r.status_code == 200
            body = r.json()
            assert body["detected_currency"] == expected
            assert body["detection_method"] == "country_hint"

        # FX API called only once due to TTL cache
        fx_calls = [c for c in mock_get.call_args_list if "open.er-api.com" in c.args[0]]
        assert len(fx_calls) == 1


def test_fx_rates_graceful_fallback_on_provider_failure() -> None:
    reset_fx_cache()
    with (
        patch(
            "app.services.fx_service.httpx.get",
            side_effect=httpx.TimeoutException("timeout"),
        ),
        TestClient(app) as client,
    ):
        r = client.get("/api/v1/fx/rates?tz=Africa/Lagos")
        assert r.status_code == 200
        body = r.json()
        assert body["available"] is False
        assert body["rates"] == {}
        assert body["detected_country"] == "NG"
        assert body["detected_currency"] == "NGN"
        assert body["detection_method"] == "timezone_fallback"
        assert "temporarily unavailable" in body["message"].lower()
