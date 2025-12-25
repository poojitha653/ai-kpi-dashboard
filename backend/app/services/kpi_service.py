# backend/app/services/kpi_service.py
from datetime import datetime, timedelta
from typing import List, Dict, Optional
import random
import logging

logger = logging.getLogger(__name__)

# keep existing fake implementations
def _fake_summary() -> Dict:
    return {
        "total_users": 1542,
        "active_users": 873,
        "conversion_rate": 0.37,
        "monthly_revenue": 45800,
    }

def _fake_trends(days: int = 30) -> List[Dict]:
    today = datetime.utcnow().date()
    base_users = 1200
    trends = []
    for i in range(days):
        day = today - timedelta(days=(days - 1 - i))
        users = base_users + int(50 * random.uniform(-1, 1) + i * 2)
        revenue = max(1000, int(1500 + users * 0.5 + random.uniform(-200, 200)))
        trends.append({"date": day.isoformat(), "active_users": users, "revenue": revenue})
    return trends

# Public service methods (DB optional)
def get_summary(db=None) -> Dict:
    """Try DB first; fallback to fake."""
    if db is not None:
        try:
            from app.repositories.kpi_repository import get_summary_from_db
            s = get_summary_from_db(db)
            if s:
                return s
        except Exception as e:
            logger.exception("DB summary fetch failed, falling back to fake: %s", e)
    return _fake_summary()

def get_overview(db=None) -> Dict:
    s = get_summary(db)
    return {
        "summary": s,
        "growth_30d_pct": 5.2,
        "churn_30d_pct": 1.1,
        "top_channels": [
            {"name": "organic", "share": 0.52},
            {"name": "paid", "share": 0.28},
            {"name": "referral", "share": 0.12},
        ],
    }

def get_trends(days: int = 30, db=None) -> Dict:
    days = max(7, min(180, int(days)))
    if db is not None:
        try:
            from datetime import datetime
            from app.repositories.kpi_repository import get_trends_from_db
            end = datetime.utcnow().date()
            start = end - timedelta(days=days-1)
            rows = get_trends_from_db(db, start, end)
            if rows:
                return {"days": days, "timeseries": rows}
        except Exception as e:
            logger.exception("DB trends fetch failed, falling back to fake: %s", e)
    return {"days": days, "timeseries": _fake_trends(days)}

def get_revenue_breakdown(db=None) -> Dict:
    if db is not None:
        # optional implementation: can query trends, aggregate by month
        pass
    # fallback
    months = []
    now = datetime.utcnow()
    for i in range(6):
        m = (now - timedelta(days=30 * i)).strftime("%Y-%m")
        months.append({"month": m, "revenue": 40000 + i * 1200 + random.randint(-2000, 2000)})
    return {"last_6_months": list(reversed(months))}

def get_user_stats(db=None) -> Dict:
    return {
        "total_users": 1542,
        "new_users_30d": 203,
        "active_users_30d": 873,
        "avg_session_time_mins": 7.4,
        "top_countries": [{"country": "IN", "count": 540}, {"country": "US", "count": 312}],
    }

def filter_trends(start_date, end_date, db=None) -> Dict:
    if db is not None:
        try:
            from app.repositories.kpi_repository import get_trends_from_db
            rows = get_trends_from_db(db, start_date, end_date)
            return {"start": start_date.isoformat(), "end": end_date.isoformat(), "count": len(rows), "data": rows}
        except Exception as e:
            logger.exception("DB filter failed, falling back to fake: %s", e)
    # fallback using fake _fake_trends
    full = _fake_trends(180)
    filtered = [item for item in full if start_date <= datetime.strptime(item["date"], "%Y-%m-%d").date() <= end_date]
    return {"start": start_date.isoformat(), "end": end_date.isoformat(), "count": len(filtered), "data": filtered}

def make_insights_for_summary(summary: dict) -> List[str]:
    insights = []
    total = summary.get("total_users", 0)
    active = summary.get("active_users", 0)
    conv = summary.get("conversion_rate", 0.0)
    revenue = summary.get("monthly_revenue", 0)

    insights.append(f"Total users: {total:,}. Active users: {active:,} ({(active/total*100) if total else 0:.1f}% active).")
    insights.append(f"Conversion rate is {conv:.2%}.")
    insights.append(f"Estimated monthly revenue: ₹{revenue:,}.")

    if conv < 0.05:
        insights.append("Conversion is low — consider improving onboarding and CTAs.")
    elif conv < 0.20:
        insights.append("Conversion is moderate — try A/B tests on landing pages.")
    else:
        insights.append("Conversion is high — consider scaling acquisition while maintaining quality.")

    if total and (active / total) < 0.4:
        insights.append("Active user ratio is low — target retention with re-engagement campaigns.")

    return insights
