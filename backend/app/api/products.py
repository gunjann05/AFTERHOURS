
"""Public product listing and details."""

from decimal import Decimal
from typing import Literal

from fastapi import APIRouter, Query

from app.api.deps import DbSession
from app.core.exceptions import AppError
from app.schemas.product import ProductPage, ProductRead
from app.services import product_service


router = APIRouter(prefix="/products", tags=["Products"])


@router.get("", response_model=ProductPage)
def list_products(
    db: DbSession,
    page: int = Query(1, ge=1),
    limit: int = Query(12, ge=1, le=48),
    search: str | None = Query(None, max_length=120),
    brand: str | None = None,
    category: str | None = None,
    audience: Literal["men", "women", "kids", "unisex"] | None = None,
    min_price: Decimal | None = Query(None, ge=0),
    max_price: Decimal | None = Query(None, ge=0),
    size: Decimal | None = Query(None, gt=0),
    in_stock: bool | None = None,
    sort: Literal[
        "price_asc", "price_desc", "newest", "name_asc"
    ] = "newest",
):
    if (
        min_price is not None
        and max_price is not None
        and min_price > max_price
    ):
        raise AppError(
            "min_price cannot exceed max_price.",
            status_code=422,
            code="invalid_price_range",
        )

    items, total = product_service.list_products(
        db,
        page=page,
        limit=limit,
        search=search,
        brand=brand,
        category=category,
        audience=audience,
        min_price=min_price,
        max_price=max_price,
        size=size,
        in_stock=in_stock,
        sort=sort,
    )

    return ProductPage(
        items=[ProductRead.model_validate(p) for p in items],
        total=total,
        page=page,
        limit=limit,
        pages=(total + limit - 1) // limit,
    )


@router.get("/{product_id}", response_model=ProductRead)
def get_product(product_id: int, db: DbSession):
    return ProductRead.model_validate(
        product_service.get_product(db, product_id)
    )

