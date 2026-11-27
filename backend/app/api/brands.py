from fastapi import APIRouter
from sqlalchemy import select
from app.api.deps import DbSession
from app.models.catalog import Brand
from app.schemas.product import BrandRead
router = APIRouter(prefix="/brands", tags=["Brands"])
@router.get("", response_model=list[BrandRead])
def list_brands(db: DbSession):
    return db.scalars(select(Brand).order_by(Brand.name)).all()
