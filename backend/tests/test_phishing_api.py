"""Backend API tests for Phishing Detection and Prevention Tool."""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://email-safe-check.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


# -------- Helpers --------
@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="module", autouse=True)
def clear_history_before(session):
    """Clear history once before the suite runs so we can validate stats."""
    try:
        session.delete(f"{API}/scans", timeout=15)
    except Exception:
        pass
    yield


PHISHING_EMAIL_SAMPLE = """From: PayPal Security <security-alert@paypa1-notify.click>
Reply-To: paypal-help@suspicious-mail.tk
Subject: Urgent: Your account has been suspended - Verify your identity immediately

Dear customer,

We detected unusual activity on your PayPal account. Your account has been suspended.
You must confirm your identity within 24 hours or your account will be permanently closed.

Please click here to verify your account and update your password:
https://paypa1-verify-account.click/login?session=abc

We also need you to confirm your credit card and CVV for verification.

Act now! This is your final notice.

Thank you,
PayPal Security Team
"""


# -------- Basic health / root --------
class TestHealth:
    def test_root(self, session):
        r = session.get(f"{API}/", timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert data.get("status") == "online"
        assert "Phishing" in data.get("app", "")

    def test_health(self, session):
        r = session.get(f"{API}/health", timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert data.get("ok")
        assert data.get("ai_key")


# -------- URL scanner --------
class TestUrlScan:
    def test_scan_clean_url_no_ai(self, session):
        """Test clean URL with use_ai=false for speed."""
        r = session.post(f"{API}/scan/url", json={
            "url": "https://github.com/anthropics",
            "use_ai": False,
        }, timeout=30)
        assert r.status_code == 200
        d = r.json()
        assert d["kind"] == "url"
        assert d["verdict"] == "safe"
        assert d["score"] < 35
        assert isinstance(d["indicators"], list)
        assert not d["ai_available"]

    def test_scan_clean_url_with_ai(self, session):
        """Test clean URL with AI enabled - validates Claude integration."""
        r = session.post(f"{API}/scan/url", json={
            "url": "https://github.com/anthropics",
            "use_ai": True,
        }, timeout=60)
        assert r.status_code == 200
        d = r.json()
        assert d["kind"] == "url"
        # AI should be available since EMERGENT_LLM_KEY is set
        assert d["ai_available"], f"AI not available. Reasoning: {d.get('ai_reasoning')}"
        assert d["verdict"] in ("safe", "suspicious")

    def test_scan_phishing_url(self, session):
        r = session.post(f"{API}/scan/url", json={
            "url": "https://paypa1-verify-account.click/login",
            "use_ai": False,
        }, timeout=30)
        assert r.status_code == 200
        d = r.json()
        assert d["verdict"] in ("suspicious", "phishing")
        assert d["score"] >= 35
        labels = " ".join(i["label"].lower() for i in d["indicators"])
        # Typosquatting or brand impersonation should fire on 'paypa1' vs 'paypal'
        assert ("typosquat" in labels or "impersonation" in labels), f"Indicators: {labels}"

    def test_scan_ip_host_url(self, session):
        r = session.post(f"{API}/scan/url", json={
            "url": "http://192.168.0.5/secure-bank-update",
            "use_ai": False,
        }, timeout=30)
        assert r.status_code == 200
        d = r.json()
        labels = " ".join(i["label"].lower() for i in d["indicators"])
        assert "ip address" in labels, f"IP-in-host indicator missing. Got: {labels}"

    def test_scan_url_empty(self, session):
        r = session.post(f"{API}/scan/url", json={"url": "", "use_ai": False}, timeout=15)
        assert r.status_code == 400


# -------- Email scanner --------
class TestEmailScan:
    def test_scan_phishing_email(self, session):
        r = session.post(f"{API}/scan/email", json={
            "content": PHISHING_EMAIL_SAMPLE,
            "use_ai": False,
        }, timeout=30)
        assert r.status_code == 200
        d = r.json()
        assert d["kind"] == "email"
        assert d["verdict"] in ("suspicious", "phishing"), f"verdict={d['verdict']} score={d['score']}"
        assert d["score"] >= 35
        labels = " ".join(i["label"].lower() for i in d["indicators"])
        # Expect at least one of: display-name spoofing, reply-to mismatch
        assert ("display name" in labels or "reply-to" in labels), f"Missing spoof indicators. Got: {labels}"

    def test_scan_email_empty(self, session):
        r = session.post(f"{API}/scan/email", json={"content": "", "use_ai": False}, timeout=15)
        assert r.status_code == 400


# -------- Scans list / Stats / Clear --------
class TestScansAndStats:
    def test_list_scans_recent(self, session):
        r = session.get(f"{API}/scans?limit=50", timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert len(data) >= 3  # we created several above
        # check sort desc by created_at
        timestamps = [item["created_at"] for item in data]
        assert timestamps == sorted(timestamps, reverse=True)
        # serializable fields - ensure no _id leak
        for item in data:
            assert "_id" not in item
            for field in ("id", "kind", "verdict", "score", "created_at"):
                assert field in item

    def test_stats(self, session):
        r = session.get(f"{API}/stats", timeout=15)
        assert r.status_code == 200
        d = r.json()
        for key in ("total", "safe", "suspicious", "phishing", "urls", "emails",
                    "avg_score", "last_7_days", "top_indicators"):
            assert key in d, f"Missing key: {key}"
        assert isinstance(d["last_7_days"], list)
        assert len(d["last_7_days"]) == 7
        assert d["total"] >= 3
        assert d["urls"] >= 1
        assert d["emails"] >= 1

    def test_clear_then_stats_zero(self, session):
        r = session.delete(f"{API}/scans", timeout=15)
        assert r.status_code == 200
        assert "deleted" in r.json()
        r2 = session.get(f"{API}/stats", timeout=15)
        assert r2.status_code == 200
        d = r2.json()
        assert d["total"] == 0
        assert d["safe"] == 0
        assert d["suspicious"] == 0
        assert d["phishing"] == 0
