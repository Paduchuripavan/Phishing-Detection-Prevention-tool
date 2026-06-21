"""Phishing detection engine: heuristics + AI-powered analysis."""
import re
import json
import os
from urllib.parse import urlparse, ParseResult
from typing import List, Dict, Tuple, Optional

# ---------------- Static knowledge ----------------
SUSPICIOUS_TLDS = {
    "zip", "review", "country", "kim", "cricket", "science", "work", "party",
    "gq", "link", "click", "top", "xyz", "tk", "ml", "cf", "ga", "buzz",
    "rest", "fit", "icu", "cyou", "monster", "live",
}

POPULAR_BRANDS = [
    "paypal", "amazon", "microsoft", "apple", "google", "facebook", "instagram",
    "netflix", "bank", "chase", "wellsfargo", "hsbc", "citibank", "linkedin",
    "twitter", "outlook", "office365", "dropbox", "github", "spotify",
    "whatsapp", "icloud", "adobe", "docusign", "fedex", "ups", "dhl",
    "binance", "coinbase", "metamask", "discord", "steam",
]

URL_SHORTENERS = {
    "bit.ly", "tinyurl.com", "goo.gl", "ow.ly", "t.co", "is.gd", "buff.ly",
    "rb.gy", "shorturl.at", "cutt.ly", "rebrand.ly", "tiny.cc", "lnkd.in",
    "adf.ly", "shorte.st",
}

PHISHING_KEYWORDS_URL = [
    "verify", "secure", "account", "update", "login", "signin", "confirm",
    "suspend", "unlock", "billing", "invoice", "wallet", "support", "recovery",
    "webscr", "session", "validation",
]

PHISHING_KEYWORDS_EMAIL = [
    "urgent", "verify your account", "click here", "act now", "limited time",
    "suspend", "suspended", "unusual activity", "confirm your identity",
    "update your information", "you have won", "congratulations you",
    "wire transfer", "gift card", "password expired", "reset your password",
    "tax refund", "irs", "social security", "bank account",
    "claim your prize", "lottery", "inheritance", "bitcoin", "cryptocurrency",
    "investment opportunity", "unauthorized login", "security alert",
]


def _lev(a: str, b: str) -> int:
    """Levenshtein distance for typosquatting detection."""
    if a == b:
        return 0
    if len(a) < len(b):
        a, b = b, a
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        curr = [i] + [0] * len(b)
        for j, cb in enumerate(b, 1):
            curr[j] = min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + (ca != cb))
        prev = curr
    return prev[-1]


# ---------------- URL Heuristics: small focused checks ----------------
def _parse_url(url: str) -> Tuple[Optional[ParseResult], str]:
    raw = url.strip()
    scheme_prefixed = raw if re.match(r"^https?://", raw, re.IGNORECASE) else "http://" + raw
    try:
        return urlparse(scheme_prefixed), raw
    except Exception:
        return None, raw


def _check_scheme_length(parsed: ParseResult, raw: str) -> List[Dict]:
    out: List[Dict] = []
    if parsed.scheme != "https":
        out.append({"label": "Connection is not HTTPS (insecure)", "severity": "medium", "score": 15})
    if len(raw) > 100:
        out.append({"label": f"Excessive URL length ({len(raw)} chars)", "severity": "medium", "score": 10})
    elif len(raw) > 75:
        out.append({"label": f"Long URL ({len(raw)} chars)", "severity": "low", "score": 5})
    if "@" in raw:
        out.append({"label": "URL contains '@' symbol (credentials trick)", "severity": "high", "score": 25})
    return out


def _check_host(host: str) -> List[Dict]:
    out: List[Dict] = []
    if re.match(r"^\d{1,3}(\.\d{1,3}){3}$", host):
        out.append({"label": "URL uses raw IP address instead of domain", "severity": "high", "score": 30})
    parts = host.split(".")
    sub_count = max(0, len(parts) - 2)
    if sub_count >= 4:
        out.append({"label": f"Excessive subdomains ({sub_count})", "severity": "medium", "score": 15})
    elif sub_count == 3:
        out.append({"label": "Multiple subdomains", "severity": "low", "score": 5})
    if host.count("-") >= 3:
        out.append({"label": f"Domain contains many hyphens ({host.count('-')})", "severity": "medium", "score": 10})
    if "xn--" in host:
        out.append({"label": "Punycode in domain (possible homograph attack)", "severity": "high", "score": 25})
    digit_count = sum(c.isdigit() for c in host)
    if digit_count >= 5:
        out.append({"label": f"Many digits in domain ({digit_count})", "severity": "low", "score": 5})
    return out


def _check_tld(host: str) -> List[Dict]:
    parts = host.split(".")
    tld = parts[-1] if parts else ""
    if tld in SUSPICIOUS_TLDS:
        return [{"label": f"Suspicious top-level domain (.{tld})", "severity": "high", "score": 20}]
    return []


def _check_shortener(host: str) -> List[Dict]:
    if any(host == s or host.endswith("." + s) for s in URL_SHORTENERS):
        return [{"label": f"URL shortener detected ({host}) — destination hidden", "severity": "medium", "score": 15}]
    return []


def _check_keywords_in_url(full_lower: str) -> List[Dict]:
    found = [k for k in PHISHING_KEYWORDS_URL if k in full_lower]
    if not found:
        return []
    return [{
        "label": f"Suspicious keywords in URL: {', '.join(found[:3])}",
        "severity": "medium",
        "score": min(15, 4 * len(found)),
    }]


def _check_brand_impersonation(host: str, domain_core: str) -> List[Dict]:
    for brand in POPULAR_BRANDS:
        if brand in host and host != brand + ".com" and not host.endswith("." + brand + ".com"):
            return [{"label": f"Possible brand impersonation: '{brand}' in domain/subdomain", "severity": "high", "score": 25}]
    tokens = [domain_core] + [t for t in domain_core.split("-") if len(t) >= 4]
    for token in tokens:
        for brand in POPULAR_BRANDS:
            if token != brand and 1 <= _lev(token, brand) <= 2 and len(token) >= 4:
                return [{"label": f"Typosquatting suspected — '{token}' vs '{brand}'", "severity": "high", "score": 30}]
    return []


def _check_dangerous_path(path: str) -> List[Dict]:
    if re.search(r"\.(exe|scr|zip|rar|apk|bat|msi)(\?|$)", path, re.IGNORECASE):
        return [{"label": "URL points to executable / archive download", "severity": "high", "score": 25}]
    return []


def analyze_url(url: str) -> Dict:
    """Returns dict with: score (0-100, higher=risky), indicators[], features{}."""
    parsed, raw = _parse_url(url)
    if parsed is None:
        return {"score": 100, "indicators": [{"label": "Malformed URL", "severity": "high"}], "features": {}}

    host = (parsed.hostname or "").lower()
    path = parsed.path or ""
    parts = host.split(".") if host else []

    features = {
        "host": host,
        "scheme": parsed.scheme,
        "length": len(raw),
        "path_depth": len([p for p in path.split("/") if p]),
        "tld": parts[-1] if parts else "",
        "subdomain_count": max(0, len(parts) - 2),
    }

    if not host:
        return {
            "score": 40,
            "indicators": [{"label": "No hostname detected", "severity": "high"}],
            "features": features,
        }

    domain_core = parts[-2] if len(parts) >= 2 else host

    # Aggregate indicators from each focused check
    raw_indicators: List[Dict] = []
    raw_indicators.extend(_check_scheme_length(parsed, raw))
    raw_indicators.extend(_check_host(host))
    raw_indicators.extend(_check_tld(host))
    raw_indicators.extend(_check_shortener(host))
    raw_indicators.extend(_check_keywords_in_url(raw.lower()))
    raw_indicators.extend(_check_brand_impersonation(host, domain_core))
    raw_indicators.extend(_check_dangerous_path(path))

    score = min(sum(i["score"] for i in raw_indicators), 100)
    indicators = [{"label": i["label"], "severity": i["severity"]} for i in raw_indicators]
    return {"score": score, "indicators": indicators, "features": features}


# ---------------- Email Heuristics: small focused checks ----------------
def _parse_email_headers(text: str) -> Dict[str, str]:
    def grab(name: str) -> str:
        m = re.search(rf"^{name}\s*:\s*(.+)$", text, re.IGNORECASE | re.MULTILINE)
        return m.group(1).strip() if m else ""
    return {"from": grab("from"), "reply_to": grab("reply-to"), "subject": grab("subject")}


def _check_display_name_spoof(sender: str) -> Tuple[List[Dict], str]:
    se_match = re.search(r"<([^>]+@[^>]+)>", sender)
    if not se_match:
        return [], ""
    sender_email = se_match.group(1).lower()
    display = sender.split("<")[0].strip().lower()
    for brand in POPULAR_BRANDS:
        if brand in display and brand not in sender_email:
            return [{
                "label": f"Display name impersonates '{brand}' but email is {sender_email}",
                "severity": "high",
                "score": 30,
            }], sender_email
    return [], sender_email


def _check_reply_to_mismatch(sender_email: str, reply_to: str) -> List[Dict]:
    if not sender_email or not reply_to:
        return []
    rt_match = re.search(r"<?([^\s<>]+@[^\s<>]+)>?", reply_to)
    if not rt_match:
        return []
    rt_email = rt_match.group(1).lower()
    sender_domain = sender_email.split("@")[-1]
    rt_domain = rt_email.split("@")[-1]
    if sender_domain != rt_domain:
        return [{"label": f"Reply-To domain mismatch ({sender_domain} vs {rt_domain})", "severity": "high", "score": 25}]
    return []


def _check_email_keywords(low: str) -> List[Dict]:
    out: List[Dict] = []
    kw_hits = [k for k in PHISHING_KEYWORDS_EMAIL if k in low]
    if kw_hits:
        out.append({
            "label": f"Phishing language detected: {', '.join(kw_hits[:4])}",
            "severity": "medium",
            "score": min(25, 5 * len(kw_hits)),
        })
    if any(u in low for u in ["immediately", "within 24 hours", "right now", "act fast", "expires today", "final notice"]):
        out.append({"label": "Urgency language pressuring action", "severity": "medium", "score": 12})
    cred_hits = [c for c in ["password", "ssn", "credit card", "cvv", "bank details", "routing number", "wire"] if c in low]
    if cred_hits:
        out.append({
            "label": f"Requests sensitive info: {', '.join(cred_hits[:3])}",
            "severity": "high",
            "score": 20,
        })
    return out


def _check_email_links(text: str) -> Tuple[List[Dict], List[Dict]]:
    """Returns (indicators, suspicious_link_records)."""
    links = re.findall(r"https?://[^\s<>\"')]+", text)
    suspicious = []
    for link in links[:15]:
        a = analyze_url(link)
        if a["score"] >= 50:
            suspicious.append({"url": link, "score": a["score"]})
    out: List[Dict] = []
    if suspicious:
        out.append({
            "label": f"{len(suspicious)} suspicious link(s) in body",
            "severity": "high",
            "score": min(25, 10 + 5 * len(suspicious)),
        })
    return out, suspicious


def _check_html_anchor_mismatch(text: str) -> List[Dict]:
    html_links = re.findall(r"<a[^>]+href=[\"']([^\"']+)[\"'][^>]*>([^<]+)</a>", text, re.IGNORECASE)
    for href, anchor in html_links[:10]:
        anchor_l = anchor.strip().lower()
        if not anchor_l.startswith(("http://", "https://")):
            continue
        try:
            anchor_host = urlparse(anchor_l).hostname or ""
            href_host = urlparse(href).hostname or ""
            if anchor_host and href_host and anchor_host != href_host:
                return [{
                    "label": f"Visible link '{anchor_host}' actually points to '{href_host}'",
                    "severity": "high",
                    "score": 25,
                }]
        except Exception:
            pass
    return []


def _check_misc_email_signals(low: str) -> List[Dict]:
    out: List[Dict] = []
    if re.search(r"^\s*(dear\s+(customer|user|valued|sir|madam|account holder)|hello\s+(user|customer))", low, re.MULTILINE):
        out.append({"label": "Generic greeting (no personalization)", "severity": "low", "score": 5})
    if re.search(r"attached\s+(file|document|invoice)", low):
        out.append({"label": "Mentions attachment — common phishing payload", "severity": "low", "score": 5})
    return out


def analyze_email(content: str) -> Dict:
    """Returns {score, indicators, features}."""
    text = content
    low = text.lower()
    headers = _parse_email_headers(text)
    sender = headers["from"]
    reply_to = headers["reply_to"]
    subject = headers["subject"]

    raw_indicators: List[Dict] = []
    spoof_ind, sender_email = _check_display_name_spoof(sender)
    raw_indicators.extend(spoof_ind)
    raw_indicators.extend(_check_reply_to_mismatch(sender_email, reply_to))
    raw_indicators.extend(_check_email_keywords(low))
    link_ind, suspicious_links = _check_email_links(text)
    raw_indicators.extend(link_ind)
    raw_indicators.extend(_check_html_anchor_mismatch(text))
    raw_indicators.extend(_check_misc_email_signals(low))

    links_in_body = re.findall(r"https?://[^\s<>\"')]+", text)
    features = {
        "length": len(text),
        "sender": sender[:200],
        "reply_to": reply_to[:200],
        "subject": subject[:200],
        "link_count": len(links_in_body),
        "links": links_in_body[:10],
        "suspicious_links": suspicious_links,
    }

    score = min(sum(i["score"] for i in raw_indicators), 100)
    indicators = [{"label": i["label"], "severity": i["severity"]} for i in raw_indicators]
    return {"score": score, "indicators": indicators, "features": features}


def verdict_from_score(score: int) -> str:
    if score >= 65:
        return "phishing"
    if score >= 35:
        return "suspicious"
    return "safe"


# ---------------- AI Analysis ----------------
async def ai_analyze(kind: str, content: str, heuristic_result: Dict) -> Dict:
    """Calls Claude via Emergent universal key. Returns dict with verdict, reasoning, etc."""
    api_key = os.environ.get("EMERGENT_LLM_KEY")
    if not api_key:
        return {"available": False, "reasoning": "AI key not configured.", "verdict": None}

    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
    except Exception as e:
        return {"available": False, "reasoning": f"emergentintegrations unavailable: {e}", "verdict": None}

    system = (
        "You are a cybersecurity analyst specialised in phishing detection. "
        "Given a URL or email content plus pre-computed heuristics, judge the likelihood of phishing. "
        "Reply ONLY with a single JSON object, no markdown, no prose. "
        'Schema: {"verdict":"safe"|"suspicious"|"phishing","confidence":0-100,'
        '"reasoning":"2-4 short sentences explaining why","extra_indicators":["short signal", ...]}'
    )

    user_text = (
        f"Type: {kind}\n"
        f"Heuristic score (0-100, higher=riskier): {heuristic_result.get('score')}\n"
        f"Heuristic indicators: {json.dumps([i['label'] for i in heuristic_result.get('indicators', [])])}\n"
        f"--- CONTENT ---\n{content[:4000]}\n--- END ---"
    )

    try:
        import uuid
        chat = LlmChat(
            api_key=api_key,
            session_id=f"phish-{uuid.uuid4().hex[:8]}",
            system_message=system,
        ).with_model("anthropic", "claude-sonnet-4-5-20250929")
        msg = UserMessage(text=user_text)
        response = await chat.send_message(msg)
        raw = response if isinstance(response, str) else str(response)
        m = re.search(r"\{.*\}", raw, re.DOTALL)
        if m:
            data = json.loads(m.group(0))
            data["available"] = True
            return data
        return {"available": True, "verdict": None, "reasoning": raw[:500], "extra_indicators": []}
    except Exception as e:
        return {"available": False, "reasoning": f"AI call failed: {str(e)[:200]}", "verdict": None}


def combine_verdict(heuristic_score: int, ai: Dict) -> Tuple[str, int]:
    """Combine heuristic & AI verdict → final (verdict, final_score)."""
    if not (ai.get("available") and ai.get("verdict")):
        final = max(0, min(100, heuristic_score))
        return verdict_from_score(final), final

    ai_score_map = {"safe": 10, "suspicious": 55, "phishing": 85}
    ai_score = ai_score_map.get(ai["verdict"], 50)
    ai_conf = int(ai.get("confidence", 60))
    # AI weight scales with confidence between 0.25 (low conf) and 0.75 (high conf).
    weight_ai = ai_conf / 100 * 0.5 + 0.25
    final = int(heuristic_score * (1 - weight_ai) + ai_score * weight_ai)
    final = max(0, min(100, final))
    return verdict_from_score(final), final
