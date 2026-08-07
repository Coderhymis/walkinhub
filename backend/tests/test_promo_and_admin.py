"""Backend tests for promo code + admin promo endpoints + removed AI routes."""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
if not BASE_URL:
    # fallback: read frontend/.env
    with open("/app/frontend/.env") as f:
        for line in f:
            if line.startswith("REACT_APP_BACKEND_URL="):
                BASE_URL = line.split("=", 1)[1].strip().rstrip("/")

API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@joblane.in"
ADMIN_PASSWORD = "admin123"


# ---------- fixtures ----------
@pytest.fixture(scope="session")
def admin_session():
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, f"admin login failed: {r.status_code} {r.text}"
    return s


@pytest.fixture
def user_session():
    """Register a fresh user."""
    s = requests.Session()
    email = f"testuser_{uuid.uuid4().hex[:10]}@example.com"
    r = s.post(f"{API}/auth/register", json={"email": email, "password": "testpass123", "name": "Test User"})
    assert r.status_code == 200, f"register failed: {r.status_code} {r.text}"
    s.email = email
    return s


# ---------- Public promo lookup ----------
class TestPromoPublic:
    def test_get_valid_promo_SALES01(self):
        r = requests.get(f"{API}/promo/SALES01")
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["code"] == "SALES01"
        assert "Rahul" in data["owner_name"]
        assert data["extend_days"] == 3

    def test_get_invalid_promo_returns_404(self):
        r = requests.get(f"{API}/promo/INVALID_XYZ_{uuid.uuid4().hex[:6]}")
        assert r.status_code == 404

    def test_promo_lookup_case_insensitive(self):
        r = requests.get(f"{API}/promo/sales01")
        assert r.status_code == 200
        assert r.json()["code"] == "SALES01"


# ---------- Apply promo (auth user) ----------
class TestApplyPromo:
    def test_apply_valid_promo_extends_trial(self, user_session):
        # Get initial state
        me0 = user_session.get(f"{API}/auth/me").json()
        initial_bonus = me0.get("access", {}).get("trial_bonus_days", 0) or 0

        r = user_session.post(f"{API}/subscription/apply-promo", json={"code": "SALES02"})
        assert r.status_code == 200, r.text
        data = r.json()
        assert data.get("success") is True or "extended" in str(data).lower() or "extend_days" in data

        # GET /auth/me should reflect change
        me = user_session.get(f"{API}/auth/me").json()
        user_doc = me.get("user", {})
        access_doc = me.get("access", {})
        assert user_doc.get("promo_code_used") == "SALES02"
        assert (access_doc.get("trial_bonus_days", 0) or 0) == initial_bonus + 5

    def test_apply_promo_twice_returns_400(self, user_session):
        r1 = user_session.post(f"{API}/subscription/apply-promo", json={"code": "SALES01"})
        assert r1.status_code == 200, r1.text
        r2 = user_session.post(f"{API}/subscription/apply-promo", json={"code": "SALES02"})
        assert r2.status_code == 400, f"expected 400 got {r2.status_code}: {r2.text}"

    def test_apply_invalid_promo_returns_404(self, user_session):
        r = user_session.post(f"{API}/subscription/apply-promo", json={"code": f"NOPE_{uuid.uuid4().hex[:6]}"})
        assert r.status_code == 404

    def test_apply_promo_unauthenticated_returns_401(self):
        r = requests.post(f"{API}/subscription/apply-promo", json={"code": "SALES01"})
        assert r.status_code in (401, 403)


# ---------- Admin promo CRUD ----------
class TestAdminPromo:
    def test_admin_list_promos(self, admin_session):
        r = admin_session.get(f"{API}/admin/promo-codes")
        assert r.status_code == 200, r.text
        data = r.json()
        assert isinstance(data, list)
        codes = {p["code"] for p in data}
        assert "SALES01" in codes and "SALES02" in codes
        for p in data:
            assert "redemptions" in p
            assert "active_subs" in p

    def test_admin_create_promo_and_duplicate(self, admin_session):
        new_code = f"TEST{uuid.uuid4().hex[:6].upper()}"
        r = admin_session.post(f"{API}/admin/promo-codes", json={
            "code": new_code, "owner_name": "Tester", "extend_days": 4
        })
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["code"] == new_code
        assert d["owner_name"] == "Tester"
        assert d["extend_days"] == 4

        # duplicate
        r2 = admin_session.post(f"{API}/admin/promo-codes", json={
            "code": new_code, "owner_name": "X", "extend_days": 1
        })
        assert r2.status_code == 400

        # verify GET
        listing = admin_session.get(f"{API}/admin/promo-codes").json()
        assert any(p["code"] == new_code for p in listing)

        # PATCH toggle
        r3 = admin_session.patch(f"{API}/admin/promo-codes/{new_code}")
        assert r3.status_code == 200
        assert r3.json()["active"] is False

        # DELETE
        r4 = admin_session.delete(f"{API}/admin/promo-codes/{new_code}")
        assert r4.status_code == 200
        listing2 = admin_session.get(f"{API}/admin/promo-codes").json()
        assert not any(p["code"] == new_code for p in listing2)

    def test_admin_promo_report(self, admin_session, user_session):
        # apply first to ensure at least one redemption
        user_session.post(f"{API}/subscription/apply-promo", json={"code": "SALES02"})

        r = admin_session.get(f"{API}/admin/promo-report")
        assert r.status_code == 200
        rows = r.json()
        assert isinstance(rows, list)
        assert len(rows) >= 1
        row = rows[0]
        # Expected fields
        for f in ["code", "owner_name", "extended_by_days", "user_id", "subscription_status"]:
            assert f in row, f"missing {f} in {row}"

        # filter
        r2 = admin_session.get(f"{API}/admin/promo-report", params={"code": "SALES02"})
        assert r2.status_code == 200
        for row in r2.json():
            assert row["code"] == "SALES02"

    def test_admin_endpoints_forbidden_for_regular_user(self, user_session):
        r = user_session.get(f"{API}/admin/promo-codes")
        assert r.status_code == 403
        r = user_session.get(f"{API}/admin/promo-report")
        assert r.status_code == 403
        r = user_session.post(f"{API}/admin/promo-codes", json={"code": "X", "owner_name": "X", "extend_days": 1})
        assert r.status_code == 403


# ---------- Removed AI routes ----------
class TestRemovedAIRoutes:
    def test_interview_chat_removed(self):
        r = requests.post(f"{API}/ai/interview-chat", json={"message": "hi"})
        assert r.status_code == 404

    def test_resume_analyze_removed(self):
        r = requests.post(f"{API}/ai/resume-analyze", json={"resume": "x"})
        assert r.status_code == 404

    def test_recommendations_still_exists(self, user_session):
        r = user_session.get(f"{API}/ai/recommendations")
        # Should be reachable (not 404). May be 200 or 500 if LLM fails; primary check: not 404.
        assert r.status_code != 404, f"unexpected: {r.status_code} {r.text[:200]}"
