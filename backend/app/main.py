# backend/app/main.py
from fastapi import FastAPI
from app.routes.base import router as base_router
from app.routes.kpi import router as kpi_router
from app.routes.ai import router as ai_router
from app.routes.ai_voice import router as ai_voice_router


app = FastAPI(title="AI KPI Dashboard - Backend")

from fastapi.middleware.cors import CORSMiddleware
# allow dev origins (temporary — for development only)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],            # <- allow all origins for dev
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# include routes
app.include_router(base_router)
app.include_router(kpi_router)
app.include_router(ai_router)
app.include_router(ai_voice_router)
