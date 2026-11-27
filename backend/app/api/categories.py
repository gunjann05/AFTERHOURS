from fastapi import APIRouter
from sqlalchemy import select
from app.api.deps import DbSession
from app.models.catalog import Category
from app.schemas.product import CategoryRead
router = APIRouter(prefix="/categories", tags=["Categories"])
@router.get("", response_model=list[CategoryRead])
def list_categories(db: DbSession):
    return db.scalars(select(Category).order_by(Category.name)).all()
