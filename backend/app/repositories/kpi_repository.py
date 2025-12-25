# backend/app/repositories/kpi_repository.py
from sqlalchemy.orm import Session
from typing import List, Dict, Optional
from datetime import date
from app.models.db_models import KpiSummaryModel, KpiTrendModel
from app.core.database import Base, engine
import logging

logger = logging.getLogger(__name__)

def init_db():
    """Create tables (safe to call repeatedly)."""
    Base.metadata.create_all(bind=engine)
    logger.info("Database tables created/verified.")

def get_summary_from_db(db: Session) -> Optional[Dict]:
    obj = db.query(KpiSummaryModel).order_by(KpiSummaryModel.id.desc()).first()
    if not obj:
        return None
    return {
        "total_users": obj.total_users,
        "active_users": obj.active_users,
        "conversion_rate": obj.conversion_rate,
        "monthly_revenue": obj.monthly_revenue,
    }

def upsert_summary(db: Session, summary: Dict):
    obj = db.query(KpiSummaryModel).order_by(KpiSummaryModel.id.desc()).first()
    if obj:
        obj.total_users = summary.get("total_users", obj.total_users)
        obj.active_users = summary.get("active_users", obj.active_users)
        obj.conversion_rate = summary.get("conversion_rate", obj.conversion_rate)
        obj.monthly_revenue = summary.get("monthly_revenue", obj.monthly_revenue)
    else:
        obj = KpiSummaryModel(**summary)
        db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj

def get_trends_from_db(db: Session, start: date, end: date) -> List[Dict]:
    rows = db.query(KpiTrendModel).filter(KpiTrendModel.date >= start, KpiTrendModel.date <= end).order_by(KpiTrendModel.date).all()
    return [{"date": r.date.isoformat(), "active_users": r.active_users, "revenue": r.revenue} for r in rows]

def insert_trend_rows(db: Session, rows: List[Dict]):
    for r in rows:
        # expect 'date' as date or ISO string
        if isinstance(r.get("date"), str):
            from datetime import datetime
            d = datetime.strptime(r["date"], "%Y-%m-%d").date()
        else:
            d = r["date"]
        obj = KpiTrendModel(date=d, active_users=r.get("active_users", 0), revenue=r.get("revenue", 0), meta=r.get("meta"))
        db.add(obj)
    db.commit()
