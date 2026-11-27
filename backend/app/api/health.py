"""Health-check endpoints: one for the API itself, one that also checks the DB."""

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.exceptions import AppError
from app.db.session import get_db

router = APIRouter(prefix="/health", tags=["Health"])


class HealthResponse(BaseModel):
    status: str
    app: str
    environment: str


class DatabaseHealthResponse(BaseModel):
    status: str
    database: str


@router.get("", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(
        status="ok", app=settings.app_name, environment=settings.environment
    )


@router.get("/db", response_model=DatabaseHealthResponse)
def health_db(db: Session = Depends(get_db)) -> DatabaseHealthResponse:
    try:
        db.execute(text("SELECT 1"))
    except Exception as exc:
        raise AppError(
            "Database is not reachable.",
            status_code=503,
            code="database_unavailable",
        ) from exc
    return DatabaseHealthResponse(status="ok", database="connected")
