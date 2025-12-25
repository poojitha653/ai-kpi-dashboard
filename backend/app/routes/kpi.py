# backend/app/routes/kpi.py

from fastapi import APIRouter, HTTPException, status, Depends
from app.models.schemas import KpiSummary
from app.services.kpi_service import (
    get_summary,
    get_overview,
    get_trends,
    get_revenue_breakdown,
    get_user_stats,
    filter_trends,
    make_insights_for_summary,
)
from app.core.database import get_db
from sqlalchemy.orm import Session
from datetime import datetime
from typing import Optional
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/kpi", tags=["kpi"])


# ------------------------
#   SUMMARY
# ------------------------
@router.get("/summary", response_model=KpiSummary)
def summary_route(db: Session = Depends(get_db)):
    """
    Return KPI summary (DB-backed if available).
    """
    logger.debug("GET /kpi/summary called")
    return get_summary(db=db)


# ------------------------
#   OVERVIEW
# ------------------------
@router.get("/overview")
def overview_route(db: Session = Depends(get_db)):
    """
    Overview combining summary + business KPIs.
    """
    logger.debug("GET /kpi/overview called")
    return get_overview(db=db)


# ------------------------
#   TRENDS
# ------------------------
@router.get("/trends")
def trends_route(days: int = 30, db: Session = Depends(get_db)):
    """
    Get KPI trends for the past X days.
    """
    try:
        days = int(days)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="`days` must be an integer"
        )

    logger.debug("GET /kpi/trends called with days=%s", days)
    return get_trends(days=days, db=db)


# ------------------------
#   REVENUE
# ------------------------
@router.get("/revenue")
def revenue_route(db: Session = Depends(get_db)):
    """
    Revenue breakdown.
    """
    logger.debug("GET /kpi/revenue called")
    return get_revenue_breakdown(db=db)


# ------------------------
#   USERS
# ------------------------
@router.get("/users")
def users_route(db: Session = Depends(get_db)):
    """
    User-related KPIs.
    """
    logger.debug("GET /kpi/users called")
    return get_user_stats(db=db)


# ------------------------
#   HEALTH CHECK
# ------------------------
@router.get("/health")
def health_route():
    """
    Simple health check endpoint.
    """
    logger.debug("GET /kpi/health called")
    return {
        "status": "ok",
        "timestamp_utc": datetime.utcnow().isoformat(),
        "uptime_seconds": 0,
    }


# ------------------------
#   FILTERED TRENDS
# ------------------------
@router.get("/trends/filter")
def trends_filter_route(
    start: str,
    end: str,
    db: Session = Depends(get_db)
):
    """
    Filter KPI trends by date range (YYYY-MM-DD).
    """
    if not start or not end:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="`start` and `end` query params are required"
        )

    # Parse dates
    try:
        start_date = datetime.strptime(start, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="`start` must be in YYYY-MM-DD format"
        )

    try:
        end_date = datetime.strptime(end, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="`end` must be in YYYY-MM-DD format"
        )

    # Validate range
    if start_date > end_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="`start` must be before or equal to `end`"
        )

    logger.debug(
        "GET /kpi/trends/filter called start=%s end=%s",
        start,
        end
    )

    return filter_trends(start_date=start_date, end_date=end_date, db=db)


# ------------------------
#   INSIGHTS
# ------------------------
@router.get("/insights")
def insights_route(
    mode: Optional[str] = "summary",
    start: Optional[str] = None,
    end: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    Return human-readable insights:
    - summary
    - trends
    - trends_filter
    """
    logger.debug(
        "GET /kpi/insights called mode=%s start=%s end=%s",
        mode,
        start,
        end
    )

    # summary mode
    if mode == "summary":
        summary = get_summary(db=db)
        insights = make_insights_for_summary(summary)
        return {
            "mode": "summary",
            "insights": insights,
            "summary": summary,
        }

    # trends or trends_filter (simple)
    if mode in ("trends", "trends_filter"):
        data = get_trends(days=30, db=db)["timeseries"]

        values = [d.get("revenue", 0) for d in data]
        if not values:
            return {
                "mode": mode,
                "insights": ["No trend data available."]
            }

        first, last = values[0], values[-1]
        pct_change = ((last - first) / first * 100) if first else 0

        insights = [
            f"Trend period: {len(values)} samples.",
            f"Start value: {first:.1f}, end value: {last:.1f} — change {pct_change:.1f}%.",
        ]

        if pct_change > 5:
            insights.append("Positive trend — KPI improving.")
        elif pct_change < -5:
            insights.append("Negative trend — KPI declining, investigate causes.")
        else:
            insights.append("Stable trend — minor variations only.")

        return {
            "mode": mode,
            "insights": insights,
            "sample_points": len(values),
        }

    # invalid mode
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="unknown mode; use 'summary', 'trends' or 'trends_filter'"
    )
