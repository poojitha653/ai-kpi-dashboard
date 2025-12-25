from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.nlp.classifier import classify_query
from app.services.kpi_service import get_kpi_by_id, get_all_kpis

router = APIRouter(
    prefix="/api/query",
    tags=["NLP Query Engine"]
)

@router.post("/")
def handle_query(query: str, db: Session = Depends(get_db)):
    result = classify_query(query)

    # GET overview
    if result["action"] == "GET_OVERVIEW":
        all_kpis = get_all_kpis(db)
        return {"type": "overview", "data": all_kpis}

    # GET single KPI
    if result["action"] == "GET_KPI":
        all_kpis = get_all_kpis(db)
        # Simple search by name
        for kpi in all_kpis:
            if result["kpi"] in kpi.name.lower().replace(" ", "_"):
                return {"type": "kpi", "data": kpi}

        return {"error": "KPI not found"}

    # Unknown query
    return {"error": "Sorry, I did not understand your query."}
