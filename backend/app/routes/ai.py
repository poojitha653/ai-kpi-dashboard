# backend/app/routes/ai.py
from fastapi import APIRouter, HTTPException, status
from app.models.schemas import QueryRequest, QueryResponse
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ai", tags=["AI"])

@router.post("/query", response_model=QueryResponse)
def process_query(payload: QueryRequest):
    # basic validation: pydantic ensures `question` exists; check emptiness
    question = payload.question.strip()
    logger.debug("AI query received: %s", question[:80])

    if not question:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="`question` must be a non-empty string"
        )

    q = question.lower()
    # --- Very simple mock AI logic ---
    if "revenue" in q:
        return QueryResponse(answer="The estimated monthly revenue is $45,800.", source="mock")
    if "users" in q:
        return QueryResponse(answer="You have 1542 total users, with 873 active.", source="mock")

    return QueryResponse(answer="I understood your question but I need more data to answer.", source="mock")
