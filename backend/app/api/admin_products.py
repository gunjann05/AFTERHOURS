"""Admin-only catalog writes; deletion is always soft."""
from fastapi import APIRouter, status
from app.api.deps import AdminUser, DbSession
from app.schemas.product import ProductCreate, ProductUpdate, ProductRead, VariantCreate, VariantUpdate
from app.services import product_service
router = APIRouter(prefix="/admin/products", tags=["Admin Products"])

@router.post("", response_model=ProductRead, status_code=status.HTTP_201_CREATED)
def create_product(payload: ProductCreate, db: DbSession, _admin: AdminUser):
    return product_service.create_product(db, payload)

@router.patch("/{product_id}", response_model=ProductRead)
def update_product(product_id: int, payload: ProductUpdate, db: DbSession, _admin: AdminUser):
    return product_service.update_product(db, product_id, payload)

@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(product_id: int, db: DbSession, _admin: AdminUser):
    product_service.update_product(db, product_id, ProductUpdate(is_active=False))

@router.post("/{product_id}/variants", response_model=ProductRead, status_code=status.HTTP_201_CREATED)
def create_variant(product_id: int, payload: VariantCreate, db: DbSession, _admin: AdminUser):
    return product_service.create_variant(db, product_id, payload)

@router.patch("/{product_id}/variants/{variant_id}", response_model=ProductRead)
def update_variant(product_id: int, variant_id: int, payload: VariantUpdate, db: DbSession, _admin: AdminUser):
    return product_service.update_variant(db, product_id, variant_id, payload)
