"""Iteration 3 backend tests: OTP, roles, community posts, scout profile, opportunities RBAC."""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL") or open("/app/frontend/.env").read().split("REACT_APP_BACKEND_URL=")[1].split("\n")[0].strip()
BASE_URL = BASE_URL.rstrip("/")
API = f"{BASE_URL}/api"


def _rand():
    return uuid.uuid4().hex[:8]


@pytest.fixture(scope="module")
def admin_token():
    r = requests.post(f"{API}/auth/login", json={"email": "admin@joblane.in", "password": "admin123"})
    assert r.status_code == 200, r.text
    return r.json()["access_token"]


@pytest.fixture(scope="module")
def aspirant():
    email = f"asp_{_rand()}@t.io"
    r = requests.post(f"{API}/auth/register", json={"email": email, "password": "pass1234", "name": "Asp T", "role": "aspirant"})
    assert r.status_code == 200, r.text
    d = r.json()
    return {"email": email, "token": d["access_token"], "user": d["user"]}


@pytest.fixture(scope="module")
def scout():
    email = f"scout_{_rand()}@t.io"
    r = requests.post(f"{API}/auth/register", json={"email": email, "password": "pass1234", "name": "Scout T", "role": "scout"})
    assert r.status_code == 200, r.text
    d = r.json()
    return {"email": email, "token": d["access_token"], "user": d["user"]}


def H(tok):
    return {"Authorization": f"Bearer {tok}"}


# ---------- OTP ----------
class TestOTP:
    def test_otp_send_returns_dev_otp(self):
        phone = f"98{uuid.uuid4().int % 10**8:08d}"
        r = requests.post(f"{API}/auth/otp/send", json={"phone": phone, "channel": "whatsapp"})
        assert r.status_code == 200, r.text
        j = r.json()
        assert j.get("success") is True
        assert "dev_otp" in j, "mock mode expected to expose dev_otp"
        assert j.get("mock_mode") is True
        assert j["phone"].startswith("+91")

    def test_otp_verify_wrong_returns_400(self):
        phone = f"98{uuid.uuid4().int % 10**8:08d}"
        requests.post(f"{API}/auth/otp/send", json={"phone": phone, "channel": "whatsapp"})
        r = requests.post(f"{API}/auth/otp/verify", json={"phone": phone, "otp": "000000", "name": "X", "role": "aspirant"})
        assert r.status_code == 400

    def test_otp_verify_no_otp_returns_400(self):
        phone = f"97{uuid.uuid4().int % 10**8:08d}"
        r = requests.post(f"{API}/auth/otp/verify", json={"phone": phone, "otp": "123456", "name": "X", "role": "aspirant"})
        assert r.status_code == 400

    def test_otp_verify_correct_creates_user(self):
        phone = f"96{uuid.uuid4().int % 10**8:08d}"
        s = requests.post(f"{API}/auth/otp/send", json={"phone": phone, "channel": "whatsapp"}).json()
        otp = s["dev_otp"]
        r = requests.post(f"{API}/auth/otp/verify", json={"phone": phone, "otp": otp, "name": "Otp User", "role": "scout"})
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["access_token"]
        assert d["user"]["role"] == "scout"
        assert d["user"]["phone_verified"] is True


# ---------- ROLES / REGISTER ----------
class TestRoles:
    def test_scout_register_has_trial(self, scout):
        assert scout["user"]["role"] == "scout"
        # trial info from /auth/me
        r = requests.get(f"{API}/auth/me", headers=H(scout["token"]))
        assert r.status_code == 200
        acc = r.json()["access"]
        assert acc["has_premium_access"] is True
        assert acc["trial_active"] is True


# ---------- PROFILE ----------
class TestProfile:
    def test_aspirant_updates_profile(self, aspirant):
        payload = {"skills": ["python", "react"], "expected_salary_lpa": 12.5,
                   "education": [{"degree": "BTech", "institute": "IIT-D", "year": "2024"}]}
        r = requests.patch(f"{API}/profile/aspirant", headers=H(aspirant["token"]), json=payload)
        assert r.status_code == 200, r.text
        u = r.json()["user"]
        assert u["profile"]["skills"] == ["python", "react"]
        assert u["profile"]["expected_salary_lpa"] == 12.5
        # verify persistence via GET
        r2 = requests.get(f"{API}/profile", headers=H(aspirant["token"]))
        assert r2.json()["user"]["profile"]["skills"] == ["python", "react"]
        # clear lists
        r3 = requests.patch(f"{API}/profile/aspirant", headers=H(aspirant["token"]), json={"skills": []})
        assert r3.status_code == 200, r3.text
        assert r3.json()["user"]["profile"]["skills"] == []

    def test_scout_cannot_call_aspirant_endpoint(self, scout):
        r = requests.patch(f"{API}/profile/aspirant", headers=H(scout["token"]), json={"skills": ["x"]})
        assert r.status_code == 403

    def test_scout_updates_profile(self, scout):
        payload = {"company_name": "Acme Co", "company_website": "https://acme.io", "industry": "SaaS", "hiring_for": ["SDE", "PM"]}
        r = requests.patch(f"{API}/profile/scout", headers=H(scout["token"]), json=payload)
        assert r.status_code == 200, r.text
        u = r.json()["user"]
        assert u["profile"]["company_name"] == "Acme Co"
        assert u["profile"]["hiring_for"] == ["SDE", "PM"]
        # clear lists
        r2 = requests.patch(f"{API}/profile/scout", headers=H(scout["token"]), json={"hiring_for": []})
        assert r2.status_code == 200, r2.text
        assert r2.json()["user"]["profile"]["hiring_for"] == []

    def test_aspirant_cannot_call_scout_endpoint(self, aspirant):
        r = requests.patch(f"{API}/profile/scout", headers=H(aspirant["token"]), json={"company_name": "x"})
        assert r.status_code == 403


# ---------- OPPORTUNITIES RBAC ----------
class TestOpportunitiesRBAC:
    def test_seeded_empty(self, admin_token):
        r = requests.get(f"{API}/opportunities", headers=H(admin_token))
        assert r.status_code == 200
        # user-created opps may exist from other tests; but seed_opps should be empty on fresh setup.
        # We only assert response is list.
        assert isinstance(r.json(), list)

    def test_aspirant_cannot_post(self, aspirant):
        r = requests.post(f"{API}/opportunities", headers=H(aspirant["token"]), json={
            "title": "X", "company": "Y", "type": "walk-in", "location": "L", "city": "C",
            "role": "R", "description": "D"
        })
        assert r.status_code == 403

    def test_scout_can_post(self, scout):
        r = requests.post(f"{API}/opportunities", headers=H(scout["token"]), json={
            "title": "Scout Job", "company": "Acme", "type": "walk-in", "location": "HQ", "city": "Bengaluru",
            "role": "SDE", "description": "Build stuff"
        })
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["opportunity_id"].startswith("opp_")
        assert d["posted_by"] == scout["user"]["user_id"]


# ---------- POSTS / COMMUNITY ----------
class TestCommunity:
    def test_create_and_list_post(self, aspirant):
        r = requests.post(f"{API}/posts", headers=H(aspirant["token"]),
                          json={"type": "discussion", "title": "Hello World Community", "body": "Test body here", "tags": ["intro"]})
        assert r.status_code == 200, r.text
        pid = r.json()["post_id"]
        assert r.json()["likes_count"] == 0

        lst = requests.get(f"{API}/posts", headers=H(aspirant["token"]))
        assert lst.status_code == 200
        assert any(p["post_id"] == pid for p in lst.json())

        # filter
        f = requests.get(f"{API}/posts?type=discussion", headers=H(aspirant["token"]))
        assert f.status_code == 200
        assert all(p["type"] == "discussion" for p in f.json())

    def test_posts_requires_auth(self):
        r = requests.get(f"{API}/posts")
        assert r.status_code == 401

    def test_like_toggle(self, aspirant, scout):
        p = requests.post(f"{API}/posts", headers=H(aspirant["token"]),
                          json={"type": "news", "title": "News item", "body": "body"}).json()
        pid = p["post_id"]
        r1 = requests.post(f"{API}/posts/{pid}/like", headers=H(scout["token"]))
        assert r1.status_code == 200
        assert r1.json() == {"liked": True, "likes_count": 1}
        r2 = requests.post(f"{API}/posts/{pid}/like", headers=H(scout["token"]))
        assert r2.json() == {"liked": False, "likes_count": 0}
        # verify liked_by_me flag via GET
        g = requests.get(f"{API}/posts/{pid}", headers=H(scout["token"]))
        assert g.json()["liked_by_me"] is False

    def test_comments(self, aspirant, scout):
        p = requests.post(f"{API}/posts", headers=H(aspirant["token"]),
                          json={"type": "job", "title": "Job pos", "body": "body"}).json()
        pid = p["post_id"]
        c = requests.post(f"{API}/posts/{pid}/comments", headers=H(scout["token"]), json={"body": "Nice"})
        assert c.status_code == 200
        lst = requests.get(f"{API}/posts/{pid}/comments", headers=H(aspirant["token"]))
        assert lst.status_code == 200
        assert len(lst.json()) == 1
        # comments_count
        g = requests.get(f"{API}/posts/{pid}", headers=H(aspirant["token"]))
        assert g.json()["comments_count"] == 1

    def test_delete_only_author_or_admin(self, aspirant, scout):
        p = requests.post(f"{API}/posts", headers=H(aspirant["token"]),
                          json={"type": "discussion", "title": "Delme post", "body": "body"}).json()
        pid = p["post_id"]
        # scout (non-author) cannot delete
        r = requests.delete(f"{API}/posts/{pid}", headers=H(scout["token"]))
        assert r.status_code == 403
        # author can
        r2 = requests.delete(f"{API}/posts/{pid}", headers=H(aspirant["token"]))
        assert r2.status_code == 200


# ---------- SCOUT PUBLIC ----------
class TestScoutPublic:
    def test_scout_public_endpoint(self, scout):
        r = requests.get(f"{API}/scouts/{scout['user']['user_id']}")
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["scout"]["user_id"] == scout["user"]["user_id"]
        assert isinstance(d["opportunities"], list)
        assert isinstance(d["posts"], list)

    def test_scout_public_404_for_aspirant(self, aspirant):
        r = requests.get(f"{API}/scouts/{aspirant['user']['user_id']}")
        assert r.status_code == 404
