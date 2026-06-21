# Phishing Detection and Prevention Tool — PRD

## Original problem statement
> Build a browser extension that identifies phishing websites and suspicious emails and name it as Phishing Detection and Prevention Tool and it must be efficient in code and use all advanced technologies and make it colour full. I am developing this project for hackathon — this is the task they had given me.

## User personas
- **Hackathon judge / evaluator** — needs an instant "wow" demo: paste a URL or email, see a verdict and AI explanation in seconds.
- **End user (security-aware)** — wants a Chrome extension that flags phishing pages as they browse.
- **Developer / dashboard owner** — wants to inspect history, top threat indicators, and trends.

## Core requirements (static)
1. Browser extension code that scans the active tab's URL.
2. Web dashboard with URL scanner + Email scanner + history + analytics.
3. Detection engine combining heuristics (13+ signals) and AI (Claude Sonnet 4.5).
4. Colorful, distinctive UI suitable for hackathon judging.
5. No-auth, open access.

## Architecture
- **Frontend** (React 19 + Tailwind + Recharts + lucide-react): pages — Home (URL scan), EmailScan, Dashboard, Extension, About; reusable RiskBadge & ScanResult components.
- **Backend** (FastAPI + Motor): `/api/scan/url`, `/api/scan/email`, `/api/scans`, `/api/stats`, `/api/health`. Scans persisted in MongoDB (`scans` collection).
- **Heuristic engine** (`backend/phishing.py`): URL signals — HTTPS, IP-in-host, length, suspicious TLDs, subdomain count, '@', hyphens, shorteners, phishing keywords, brand impersonation, typosquatting (Levenshtein), punycode, digit density, executable extensions. Email signals — display-name spoofing, reply-to mismatch, phishing keywords, urgency, credential requests, embedded link scoring, HTML anchor vs href mismatch, generic greeting, attachment mention.
- **AI**: Claude Sonnet 4.5 (`claude-sonnet-4-5-20250929`) via `emergentintegrations` library with the Emergent Universal Key. Returns JSON {verdict, confidence, reasoning, extra_indicators}.
- **Verdict blending**: weighted average — AI weight 0.25-0.75 based on confidence.
- **Extension** (Manifest V3, `/app/extension`): popup.html/css/js + background.js (auto-scan on navigation, badge color) + content.js (red warning banner on phishing).

## What's been implemented (2026-06-19)
- ✅ Backend API + heuristic engine + AI integration (Claude Sonnet 4.5)
- ✅ React dashboard (5 pages) with cyber-themed dark UI, Recharts visualisations
- ✅ Chrome MV3 extension (popup + background + content + downloadable .zip)
- ✅ MongoDB persistence + stats aggregation (7-day activity, top indicators)
- ✅ Tested end-to-end (12/12 backend, 8/8 frontend Playwright flows)

## Prioritized backlog
- **P1** — VirusTotal / Google Safe Browsing API enrichment for known-bad domains
- **P1** — Real-time link extraction & scoring inside emails shown as a sub-table
- **P2** — Threat-intel feed: scheduled job pulling PhishTank list into MongoDB
- **P2** — User accounts + saved alerts (Emergent Google Auth)
- **P2** — Publish extension to Chrome Web Store / Edge Add-ons
- **P3** — Export scan history as CSV / PDF report
- **P3** — Slack/Email notification when a scan is flagged phishing

## Next tasks
- Add VirusTotal / Safe Browsing integration once user provides API key.
- Polish extension icon set (16/48/128 distinct sizes).
- Add a "Train AI" feedback button on results so users can confirm/dispute.
