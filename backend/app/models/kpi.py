from sqlalchemy import Column, Integer, String, Float
from app.core.database import Base

class KPI(Base):
    __tablename__ = "kpis"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    value = Column(Float, nullable=False)
    category = Column(String, nullable=True)
