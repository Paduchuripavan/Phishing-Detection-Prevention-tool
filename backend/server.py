"""Phishing Detection and Prevention Tool - Backend API."""
from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone, timedelta

from phishing import (
    analyze_url,
    analyze_email,
    ai_analyze,
    combine_verdict,
    verdict_from_score,
)

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

app = FastAPI(title="Phishing Detection API")
api_router = APIRouter(prefix="/api")


# ------------- Models -------------
class ScanResult(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    kind: str  # "url" | "email"
    target: str  # url or email subject summary
    verdict: str  # safe | suspicious | phishing
    score: int
    indicators: List[Dict[str, Any]] = Field(default_factory=list)
    features: Dict[str, Any] = Field(default_factory=dict)
    ai_reasoning: Optional[str] = None
    ai_extra_indicators: List[str] = Field(default_factory=list)
    ai_available: bool = False
    created_at: datetime


class UrlScanRequest(BaseModel):
    url: str
    use_ai: bool = True


class EmailScanRequest(BaseModel):
    content: str
    use_ai: bool = True


# ------------- Helpers -------------
async def _persist_scan(doc: Dict[str, Any]) -> None:
    """Insert scan into MongoDB (datetime → ISO string)."""
    to_store = dict(doc)
    if isinstance(to_store.get("created_at"), datetime):
        to_store["created_at"] = to_store["created_at"].isoformat()
    await db.scans.insert_one(to_store)


def _doc_to_model(doc: Dict[str, Any]) -> ScanResult:
    doc = dict(doc)
    doc.pop("_id", None)
    ca = doc.get("created_at")
    if isinstance(ca, str):
        doc["created_at"] = datetime.fromisoformat(ca)
    return ScanResult(**doc)


# ------------- Routes -------------
@api_router.get("/")
async def root():
    return {"app": "Phishing Detection and Prevention Tool", "status": "online"}


@api_router.post("/scan/url", response_model=ScanResult)
async def scan_url(req: UrlScanRequest):
    url = (req.url or "").strip()
    if not url:
        raise HTTPException(status_code=400, detail="URL is required")
    if len(url) > 2048:
        raise HTTPException(status_code=400, detail="URL too long")

    heuristic = analyze_url(url)
    ai: Dict[str, Any] = {"available": False, "reasoning": None, "extra_indicators": []}
    if req.use_ai:
        ai = await ai_analyze("url", url, heuristic)

    final_verdict, final_score = combine_verdict(heuristic["score"], ai)

    scan = {
        "id": str(uuid.uuid4()),
        "kind": "url",
        "target": url[:500],
        "verdict": final_verdict,
        "score": final_score,
        "indicators": heuristic["indicators"],
        "features": heuristic["features"],
        "ai_reasoning": ai.get("reasoning"),
        "ai_extra_indicators": ai.get("extra_indicators", []) or [],
        "ai_available": bool(ai.get("available")),
        "created_at": datetime.now(timezone.utc),
    }
    await _persist_scan(scan)
    return ScanResult(**scan)


@api_router.post("/scan/email", response_model=ScanResult)
async def scan_email(req: EmailScanRequest):
    content = (req.content or "").strip()
    if not content:
        raise HTTPException(status_code=400, detail="Email content is required")
    if len(content) > 50000:
        raise HTTPException(status_code=400, detail="Email content too long")

    heuristic = analyze_email(content)
    ai: Dict[str, Any] = {"available": False, "reasoning": None, "extra_indicators": []}
    if req.use_ai:
        ai = await ai_analyze("email", content, heuristic)

    final_verdict, final_score = combine_verdict(heuristic["score"], ai)

    subject = heuristic["features"].get("subject", "")
    sender = heuristic["features"].get("sender", "")
    target = (subject or sender or content[:80])[:200]

    scan = {
        "id": str(uuid.uuid4()),
        "kind": "email",
        "target": target,
        "verdict": final_verdict,
        "score": final_score,
        "indicators": heuristic["indicators"],
        "features": heuristic["features"],
        "ai_reasoning": ai.get("reasoning"),
        "ai_extra_indicators": ai.get("extra_indicators", []) or [],
        "ai_available": bool(ai.get("available")),
        "created_at": datetime.now(timezone.utc),
    }
    await _persist_scan(scan)
    return ScanResult(**scan)


@api_router.get("/scans", response_model=List[ScanResult])
async def list_scans(limit: int = 50, kind: Optional[str] = None):
    q: Dict[str, Any] = {}
    if kind in ("url", "email"):
        q["kind"] = kind
    cursor = db.scans.find(q, {"_id": 0}).sort("created_at", -1).limit(min(limit, 200))
    out: List[ScanResult] = []
    async for d in cursor:
        try:
            out.append(_doc_to_model(d))
        except Exception:
            continue
    return out


@api_router.delete("/scans")
async def clear_scans():
    res = await db.scans.delete_many({})
    return {"deleted": res.deleted_count}


async def _stats_overview(db) -> Dict[str, Any]:
    total = await db.scans.count_documents({})
    safe = await db.scans.count_documents({"verdict": "safe"})
    suspicious = await db.scans.count_documents({"verdict": "suspicious"})
    phishing = await db.scans.count_documents({"verdict": "phishing"})
    urls = await db.scans.count_documents({"kind": "url"})
    emails = await db.scans.count_documents({"kind": "email"})
    return {
        "total": total, "safe": safe, "suspicious": suspicious, "phishing": phishing,
        "urls": urls, "emails": emails,
    }


async def _stats_avg_score(db) -> float:
    pipeline = [{"$group": {"_id": None, "avg": {"$avg": "$score"}}}]
    async for d in db.scans.aggregate(pipeline):
        return round(d.get("avg") or 0, 1)
    return 0


async def _stats_last_7_days(db) -> List[Dict[str, Any]]:
    now = datetime.now(timezone.utc)
    days: List[Dict[str, Any]] = []
    for i in range(6, -1, -1):
        day = (now - timedelta(days=i)).date()
        start = datetime.combine(day, datetime.min.time(), tzinfo=timezone.utc).isoformat()
        end = datetime.combine(day, datetime.max.time(), tzinfo=timezone.utc).isoformat()
        count = await db.scans.count_documents({"created_at": {"$gte": start, "$lte": end}})
        days.append({"date": day.isoformat(), "count": count})
    return days


async def _stats_top_indicators(db) -> List[Dict[str, Any]]:
    pipeline = [
        {"$unwind": "$indicators"},
        {"$group": {"_id": "$indicators.label", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 5},
    ]
    out: List[Dict[str, Any]] = []
    async for d in db.scans.aggregate(pipeline):
        out.append({"label": d["_id"], "count": d["count"]})
    return out


@api_router.get("/stats")
async def stats():
    overview = await _stats_overview(db)
    overview["avg_score"] = await _stats_avg_score(db)
    overview["last_7_days"] = await _stats_last_7_days(db)
    overview["top_indicators"] = await _stats_top_indicators(db)
    return overview


@api_router.get("/health")
async def health():
    return {"ok": True, "ai_key": bool(os.environ.get("EMERGENT_LLM_KEY"))}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
