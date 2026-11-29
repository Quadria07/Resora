from unittest.mock import MagicMock, patch

import httpx
from fastapi.testclient import TestClient

from app.main import app
from app.services.fx_service import reset_fx_cache


def test_fx_rates_country_detection_and_caching() -> None:
    reset_fx_cache()
    mock_resp = MagicMock()
    mock_resp.raise_for_status.return_value = None
    mock_resp.json.return_value = {
        "time_last_update_utc": "Sun, 29 Nov 2026 00:02:31 +0000",
        "rates": {"USD": 1.0, "NGN": 1363.1, "GHS": 11.9, "GBP": 0.763, "KES": 130.0},
    }

    with (
        patch("app.services.fx_service.httpx.get", return_value=mock_resp) as mock_get,
        TestClient(app) as client,
    ):
        for hint, expected in [("NG", "NGN"), ("GH", "GHS"), ("GB", "GBP"), ("US", "USD")]:
            r = client.get(f"/api/v1/fx/rates?country_hint={hint}")
            assert r.status_code == 200
            body = r.json()
            assert body["available"] is True
            assert body["detected_currency"] == expected
            assert body["rates"]["GBP"] == 0.763

        # Accept-Language fallback when country_hint is omitted
        r_lang = client.get("/api/v1/fx/rates", headers={"Accept-Language": "en-GB,en;q=0.9"})
        assert r_lang.status_code == 200
        assert r_lang.json()["detected_currency"] == "GBP"
        assert mock_get.call_count == 1


def test_fx_rates_graceful_fallback_on_provider_failure() -> None:
    reset_fx_cache()
    with (
        patch(
            "app.services.fx_service.httpx.get",
            side_effect=httpx.TimeoutException("timeout"),
        ),
        TestClient(app) as client,
    ):
        r = client.get("/api/v1/fx/rates?country_hint=GH")
        assert r.status_code == 200
        body = r.json()
        assert body["available"] is False
        assert body["rates"] == {}
        assert body["detected_currency"] == "GHS"
        assert "temporarily unavailable" in body["message"].lower()
