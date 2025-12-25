# backend/app/models/schemas.py
from pydantic import BaseModel
from typing import Optional

# KPI response model
class KpiSummary(BaseModel):
    total_users: int
    active_users: int
    conversion_rate: float
    monthly_revenue: float

# (optional) more KPI models can go here
class KpiOverview(BaseModel):
    total_users: int
    monthly_revenue: float

# AI request/response models
class QueryRequest(BaseModel):
    question: str

class QueryResponse(BaseModel):
    answer: str
    source: Optional[str] = "mock"
