# backend/app/routes/ai_voice.py
from fastapi import APIRouter, UploadFile, File, HTTPException, Request
from fastapi.responses import JSONResponse
import aiohttp

router = APIRouter(prefix="/ai/voice", tags=["AI Voice"])

# ----------------------------
# 1.  Mock Speech-to-Text  (STT)
# ----------------------------
@router.post("/")
async def transcribe_voice(file: UploadFile = File(...)):
    """
    Mock transcription (since STT quota unavailable).
    This ALWAYS returns fixed text.
    """
    return {"transcript": "this is a mocked transcript for dev testing"}


# ----------------------------
# 2.  RULE BASED INTENT ENGINE
# ----------------------------
def detect_intent(transcript: str):
    t = transcript.lower()

    # Revenue KPI
    if any(k in t for k in ["revenue", "sales", "income"]):
        return "revenue"

    # User KPI
    if any(k in t for k in ["users", "active users", "customer count"]):
        return "users"

    # Summary KPI
    if any(k in t for k in ["summary", "overview", "kpi summary"]):
        return "summary"

    # Trends KPI
    if any(k in t for k in ["trend", "progress", "graph", "history"]):
        return "trends"

    # Filtered trends: detect YYYY-MM-DD (very simple)
    if "from" in t and "to" in t:
        return "trends_filter"

    return "unknown"


# ----------------------------
# 3.  INTERNAL CALLER TO KPI ROUTES
# ----------------------------
BASE_URL = "http://127.0.0.1:8000"   # inside Codespace container

async def call_backend(path: str):
    """Calls internal backend APIs like /kpi/summary"""
    async with aiohttp.ClientSession() as session:
        async with session.get(f"{BASE_URL}{path}") as resp:
            if resp.status != 200:
                raise HTTPException(status_code=500, detail="KPI API failed")
            return await resp.json()


# ----------------------------
# 4.  PROCESS TRANSCRIPT
# ----------------------------
@router.post("/process")
async def process_transcript(data: dict):
    transcript = data.get("transcript", "")
    if not transcript:
        raise HTTPException(status_code=400, detail="Transcript required")

    intent = detect_intent(transcript)

    # Route logic
    if intent == "revenue":
        result = await call_backend("/kpi/revenue")
        return {"intent": "revenue", "answer": result}

    if intent == "users":
        result = await call_backend("/kpi/users")
        return {"intent": "users", "answer": result}

    if intent == "summary":
        result = await call_backend("/kpi/summary")
        return {"intent": "summary", "answer": result}

    if intent == "trends":
        result = await call_backend("/kpi/trends")
        return {"intent": "trends", "answer": result}

    if intent == "trends_filter":
        # Simple demo: Hardcoding a range (you can extract dates later)
        result = await call_backend("/kpi/trends/filter?start=2025-01-01&end=2025-01-30")
        return {"intent": "trends_filter", "answer": result}

    return {"intent": "unknown", "answer": "Sorry, I couldn't understand your request."}

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse

router = APIRouter()

@router.post("/ai/voice/process")
async def voice_process(request: Request):
    """
    Receives JSON: { "transcript": "..." }
    Calls process_transcript() and returns JSON for frontend.
    """
    data = await request.json()   # read incoming JSON
    result = await process_transcript(data)  # use your existing NLP logic

    # IMPORTANT: Return JSON (so frontend doesn't error)
    return JSONResponse(content={
        "status": "success",
        "result": result
    })
