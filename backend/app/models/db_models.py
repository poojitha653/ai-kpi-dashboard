# backend/app/models/db_models.py
from sqlalchemy import Column, Integer, Float, String, Date, JSON
from sqlalchemy.sql import func
from app.core.database import Base

class KpiSummaryModel(Base):
    __tablename__ = "kpi_summary"
    id = Column(Integer, primary_key=True, index=True)
    total_users = Column(Integer, nullable=False, default=0)
    active_users = Column(Integer, nullable=False, default=0)
    conversion_rate = Column(Float, nullable=False, default=0.0)
    monthly_revenue = Column(Float, nullable=False, default=0.0)
    # optional: last_updated = Column(Date, server_default=func.current_date())

class KpiTrendModel(Base):
    __tablename__ = "kpi_trends"
    id = Column(Integer, primary_key=True, index=True)
    date = Column(Date, nullable=False, index=True)
    active_users = Column(Integer, nullable=False, default=0)
    revenue = Column(Integer, nullable=False, default=0)
    meta = Column(JSON, nullable=True)  # optional
