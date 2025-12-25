from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.services.kpi_service import (
    create_kpi, get_all_kpis, get_kpi_by_id,
    update_kpi, delete_kpi
)

router = APIRouter(
    prefix="/api/kpi",
    tags=["KPI CRUD"]
)

@router.post("/create")
def create_kpi_route(name: str, value: float, category: str = None, db: Session = Depends(get_db)):
    return create_kpi(db, name, value, category)


@router.get("/all")
def get_all_kpis_route(db: Session = Depends(get_db)):
    return get_all_kpis(db)


@router.get("/{kpi_id}")
def get_kpi_route(kpi_id: int, db: Session = Depends(get_db)):
    kpi = get_kpi_by_id(db, kpi_id)
    if not kpi:
        raise HTTPException(status_code=404, detail="KPI not found")
    return kpi


@router.put("/update/{kpi_id}")
def update_kpi_route(kpi_id: int, name: str = None, value: float = None, category: str = None, db: Session = Depends(get_db)):
    updated = update_kpi(db, kpi_id, name, value, category)
    if not updated:
        raise HTTPException(status_code=404, detail="KPI not found")
    return updated


@router.delete("/delete/{kpi_id}")
def delete_kpi_route(kpi_id: int, db: Session = Depends(get_db)):
    deleted = delete_kpi(db, kpi_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="KPI not found")
    return {"status": "deleted"}
