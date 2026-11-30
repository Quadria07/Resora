from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.rate_limit import reset_rate_limiter
from app.db.seed import seed_demo_data
from app.db.session import Base, get_db
from app.main import app


@pytest.fixture()
def client(tmp_path: Path):
    reset_rate_limiter()
    db_file = tmp_path / "test_resora.db"
    test_engine = create_engine(
        f"sqlite:///{db_file}", connect_args={"check_same_thread": False}
    )
    TestingSessionLocal = sessionmaker(
        autocommit=False, autoflush=False, bind=test_engine
    )
    Base.metadata.create_all(bind=test_engine)

    seed_db = TestingSessionLocal()
    try:
        seed_demo_data(seed_db)
    finally:
        seed_db.close()

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    test_engine.dispose()


def _login(client: TestClient, email: str, password: str) -> str:
    resp = client.post(
        "/api/v1/auth/login", json={"email": email, "password": password}
    )
    assert resp.status_code == 200
    return resp.json()["access_token"]


def test_end_to_end_applicant_reviewer_and_rbac(client: TestClient) -> None:
    applicant_token = _login(client, "applicant@resora.demo", "ResoraDemo123!")
    reviewer_token = _login(client, "reviewer@resora.demo", "ResoraReview123!")

    # Reject unknown extra fields (mass-assignment protection)
    bad_payload = {
        "business_name": "Extra Field Co",
        "sector": "Retail",
        "country_iso3": "NGA",
        "currency_code": "NGN",
        "monthly_revenue_minor": 1000000,
        "monthly_opex_minor": 700000,
        "existing_monthly_debt_service_minor": 50000,
        "existing_total_debt_minor": 200000,
        "proposed_financing_amount_minor": 300000,
        "annual_interest_rate_pct": "15.0",
        "tenor_months": 12,
        "unexpected_admin_flag": True,
        "resource_items": [
            {
                "resource_type": "electricity",
                "unit_label": "kWh/month",
                "current_monthly_units": "500",
                "current_monthly_spend_minor": 200000,
                "proposed_efficiency_gain_pct": "30",
                "investment_cost_minor": 400000,
            }
        ],
    }
    bad_resp = client.post(
        "/api/v1/assessments",
        json=bad_payload,
        headers={"Authorization": f"Bearer {applicant_token}"},
    )
    assert bad_resp.status_code == 422

    # Valid submission
    valid_payload = {k: v for k, v in bad_payload.items() if k != "unexpected_admin_flag"}
    create_resp = client.post(
        "/api/v1/assessments",
        json=valid_payload,
        headers={"Authorization": f"Bearer {applicant_token}"},
    )
    assert create_resp.status_code == 201
    created = create_resp.json()
    assessment_id = created["id"]
    assert created["total_monthly_savings_minor"] == 60000
    assert len(created["scenarios"]) == 3

    # Applicant cannot submit a review decision or view audit log
    forbidden_decision = client.post(
        f"/api/v1/assessments/{assessment_id}/decisions",
        json={"decision": "RECOMMENDED", "rationale": "Self-approval attempt."},
        headers={"Authorization": f"Bearer {applicant_token}"},
    )
    assert forbidden_decision.status_code == 403

    forbidden_audit = client.get(
        f"/api/v1/assessments/{assessment_id}/audit",
        headers={"Authorization": f"Bearer {applicant_token}"},
    )
    assert forbidden_audit.status_code == 403

    # Reviewer records decision and verifies hash-chained audit trail
    decision_resp = client.post(
        f"/api/v1/assessments/{assessment_id}/decisions",
        json={
            "decision": "RECOMMENDED",
            "rationale": "Post-upgrade DSCR remains resilient under Stress scenario.",
        },
        headers={"Authorization": f"Bearer {reviewer_token}"},
    )
    assert decision_resp.status_code == 201
    assert decision_resp.json()["decision"] == "RECOMMENDED"

    audit_resp = client.get(
        f"/api/v1/assessments/{assessment_id}/audit",
        headers={"Authorization": f"Bearer {reviewer_token}"},
    )
    assert audit_resp.status_code == 200
    events = audit_resp.json()
    assert len(events) == 2
    assert [e["event_type"] for e in events] == [
        "ASSESSMENT_SUBMITTED",
        "REVIEW_DECISION_RECORDED",
    ]
    assert all(e["chain_valid"] is True for e in events)

    # Benchmark endpoint returns World Bank NGA outage data
    bench_resp = client.get(
        "/api/v1/benchmarks/outages/NGA",
        headers={"Authorization": f"Bearer {reviewer_token}"},
    )
    assert bench_resp.status_code == 200
    bench = bench_resp.json()
    assert bench["country_iso3"] == "NGA"
    assert bench["indicator_id"] == "IC.ELC.OUTG.ZS"
    assert bench["provenance"] == "BENCHMARK_CONTEXT"

    # Country benchmarks endpoint (all 3 indicators + missing country + non-zero outage loss filter)
    all_nga = client.get(
        "/api/v1/benchmarks/countries/NGA",
        headers={"Authorization": f"Bearer {reviewer_token}"},
    )
    assert all_nga.status_code == 200
    nga_inds = {i["indicator_id"]: i for i in all_nga.json()["indicators"]}
    assert all_nga.json()["available"] is True
    assert len(nga_inds) == 3
    assert float(nga_inds["IC.FRM.OUTG.ZS"]["value"]) > 0
    assert nga_inds["IC.FRM.OUTG.ZS"]["year"] == 2014

    zaf = client.get(
        "/api/v1/benchmarks/countries/ZAF",
        headers={"Authorization": f"Bearer {reviewer_token}"},
    )
    assert zaf.status_code == 200
    assert "IC.FRM.OUTG.ZS" not in {i["indicator_id"] for i in zaf.json()["indicators"]}

    missing_country = client.get(
        "/api/v1/benchmarks/countries/ZZZ",
        headers={"Authorization": f"Bearer {reviewer_token}"},
    )
    assert missing_country.status_code == 200
    assert missing_country.json()["available"] is False

    # Country-level ML financial inclusion insights endpoint
    ml_resp = client.get(
        "/api/v1/ml/inclusion-insights?country_iso3=NGA",
        headers={"Authorization": f"Bearer {reviewer_token}"},
    )
    assert ml_resp.status_code == 200
    ml_data = ml_resp.json()
    assert ml_data["available"] is True
    assert ml_data["selected_model"] == "RandomForestRegressor"
    assert ml_data["usable_records"] == 705
    assert ml_data["country_context"]["country_iso3"] == "NGA"


def test_registration_idor_protection_and_update(client: TestClient) -> None:
    # Register a new applicant account (role forced to applicant)
    reg_resp = client.post(
        "/api/v1/auth/register",
        json={
            "email": "second.owner@resora.demo",
            "password": "StrongPassword123!",
            "full_name": "Chidi Nwosu",
        },
    )
    assert reg_resp.status_code == 201
    assert reg_resp.json()["user"]["role"] == "applicant"
    token2 = reg_resp.json()["access_token"]

    # Applicant 1 creates an assessment
    token1 = _login(client, "applicant@resora.demo", "ResoraDemo123!")
    payload = {
        "business_name": "Kano ColdHub",
        "sector": "Cold Storage",
        "country_iso3": "NGA",
        "currency_code": "NGN",
        "monthly_revenue_minor": 3000000,
        "monthly_opex_minor": 2000000,
        "existing_monthly_debt_service_minor": 200000,
        "existing_total_debt_minor": 1000000,
        "proposed_financing_amount_minor": 500000,
        "annual_interest_rate_pct": "15.0",
        "tenor_months": 12,
        "resource_items": [
            {
                "resource_type": "diesel",
                "unit_label": "liters/month",
                "current_monthly_units": "400",
                "current_monthly_spend_minor": 500000,
                "proposed_efficiency_gain_pct": "40",
                "investment_cost_minor": 700000,
            }
        ],
    }
    created = client.post(
        "/api/v1/assessments",
        json=payload,
        headers={"Authorization": f"Bearer {token1}"},
    )
    assert created.status_code == 201
    aid = created.json()["id"]

    # Applicant 2 cannot list, view, or update Applicant 1's assessment (IDOR protection)
    list2 = client.get(
        "/api/v1/assessments",
        headers={"Authorization": f"Bearer {token2}"},
    )
    assert list2.status_code == 200
    assert list2.json() == []

    get2 = client.get(
        f"/api/v1/assessments/{aid}",
        headers={"Authorization": f"Bearer {token2}"},
    )
    assert get2.status_code == 404

    put2 = client.put(
        f"/api/v1/assessments/{aid}",
        json=payload,
        headers={"Authorization": f"Bearer {token2}"},
    )
    assert put2.status_code == 404

    # Applicant 1 updates their own assessment while still SUBMITTED
    payload["resource_items"][0]["proposed_efficiency_gain_pct"] = "50"
    put1 = client.put(
        f"/api/v1/assessments/{aid}",
        json=payload,
        headers={"Authorization": f"Bearer {token1}"},
    )
    assert put1.status_code == 200
    assert put1.json()["total_monthly_savings_minor"] == 250000

    # Reviewer approves, after which Applicant 1 cannot mutate the finalized assessment
    rev_token = _login(client, "reviewer@resora.demo", "ResoraReview123!")
    dec = client.post(
        f"/api/v1/assessments/{aid}/decisions",
        json={
            "decision": "RECOMMENDED",
            "rationale": "Strong DSCR improvement across Base and Stress cases.",
        },
        headers={"Authorization": f"Bearer {rev_token}"},
    )
    assert dec.status_code == 201

    locked_put = client.put(
        f"/api/v1/assessments/{aid}",
        json=payload,
        headers={"Authorization": f"Bearer {token1}"},
    )
    assert locked_put.status_code == 409


def test_cash_reserves_investment_costs_and_saved_scenarios(client: TestClient) -> None:
    token1 = _login(client, "applicant@resora.demo", "ResoraDemo123!")
    rev_token = _login(client, "reviewer@resora.demo", "ResoraReview123!")

    # Register second applicant for IDOR test on scenarios
    reg_resp = client.post(
        "/api/v1/auth/register",
        json={
            "email": "scenario.other@resora.demo",
            "password": "StrongPassword123!",
            "full_name": "Other User",
        },
    )
    assert reg_resp.status_code == 201
    token2 = reg_resp.json()["access_token"]

    payload = {
        "business_name": "Lagos Solar Mill",
        "sector": "Manufacturing",
        "country_iso3": "NGA",
        "currency_code": "NGN",
        "monthly_revenue_minor": 4000000,
        "monthly_opex_minor": 2600000,
        "existing_monthly_debt_service_minor": 200000,
        "existing_total_debt_minor": 1200000,
        "cash_reserves_minor": 3500000,
        "proposed_financing_amount_minor": 800000,
        "annual_interest_rate_pct": "18.0",
        "tenor_months": 12,
        "resource_items": [
            {
                "resource_type": "diesel",
                "unit_label": "liters/month",
                "current_monthly_units": "500",
                "current_monthly_spend_minor": 600000,
                "proposed_efficiency_gain_pct": "50",
                "investment_cost_minor": 1100000,
            },
            {
                "resource_type": "electricity",
                "unit_label": "kWh/month",
                "current_monthly_units": "800",
                "current_monthly_spend_minor": 400000,
                "proposed_efficiency_gain_pct": "25",
                "investment_cost_minor": 450000,
            },
        ],
    }
    created = client.post(
        "/api/v1/assessments",
        json=payload,
        headers={"Authorization": f"Bearer {token1}"},
    )
    assert created.status_code == 201
    data = created.json()
    aid = data["id"]
    assert data["cash_reserves_minor"] == 3500000
    assert data["total_investment_cost_minor"] == 1550000
    assert {ri["resource_type"]: ri["investment_cost_minor"] for ri in data["resource_items"]} == {
        "diesel": 1100000,
        "electricity": 450000,
    }

    # Save a simulator scenario
    sc_resp = client.post(
        f"/api/v1/assessments/{aid}/scenarios",
        json={
            "fuel_spend_minor": 250000,
            "electricity_spend_minor": 300000,
            "materials_spend_minor": 0,
            "note": "Solar + inverter target",
        },
        headers={"Authorization": f"Bearer {token1}"},
    )
    assert sc_resp.status_code == 201
    sc = sc_resp.json()
    assert sc["monthly_savings_minor"] == 450000
    assert sc["annual_savings_minor"] == 5400000
    assert sc["dscr_post"] is not None

    # Owner and reviewer can list saved scenarios; another applicant gets 404; reviewer cannot create
    list1 = client.get(
        f"/api/v1/assessments/{aid}/scenarios",
        headers={"Authorization": f"Bearer {token1}"},
    )
    assert list1.status_code == 200
    assert len(list1.json()) == 1
    assert list1.json()[0]["id"] == sc["id"]

    list_rev = client.get(
        f"/api/v1/assessments/{aid}/scenarios",
        headers={"Authorization": f"Bearer {rev_token}"},
    )
    assert list_rev.status_code == 200
    assert len(list_rev.json()) == 1

    list2 = client.get(
        f"/api/v1/assessments/{aid}/scenarios",
        headers={"Authorization": f"Bearer {token2}"},
    )
    assert list2.status_code == 404

    rev_post = client.post(
        f"/api/v1/assessments/{aid}/scenarios",
        json={
            "fuel_spend_minor": 250000,
            "electricity_spend_minor": 300000,
            "materials_spend_minor": 0,
            "note": "Blocked for reviewer",
        },
        headers={"Authorization": f"Bearer {rev_token}"},
    )
    assert rev_post.status_code == 403
