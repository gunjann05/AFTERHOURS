
"""Wishlist API endpoints for AFTERHOURS."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.api.deps import DbSession, require_customer
from app.models.user import User
from app.models.catalog import Product
from app.models.engagement import WishlistItem
from app.schemas.wishlist import AddToWishlistRequest


# Only logged-in customers can access wishlist
CustomerUser = Annotated[User, Depends(require_customer)]

router = APIRouter(prefix="/wishlist", tags=["Wishlist"])


# ---------------------------------------
# GET CUSTOMER WISHLIST
# ---------------------------------------

@router.get("")
def get_wishlist(db: DbSession, user: CustomerUser):

    # Find all wishlist items belonging to this customer
    stmt = (
        select(WishlistItem)
        .options(selectinload(WishlistItem.product))
        .where(WishlistItem.user_id == user.id)
        .order_by(WishlistItem.id.desc())
    )

    items = db.scalars(stmt).all()

    return {
        "items": [
            {
                "id": item.id,
                "product_id": item.product_id,
                "product_name": item.product.name,
            }
            for item in items
        ],
        "total_items": len(items)
    }


# ---------------------------------------
# ADD PRODUCT TO WISHLIST
# ---------------------------------------

@router.post("/items", status_code=status.HTTP_201_CREATED)
def add_to_wishlist(
    data: AddToWishlistRequest,
    db: DbSession,
    user: CustomerUser,
):

    # STEP 1: Check whether product exists
    product = db.get(Product, data.product_id)

    if product is None or not product.is_active:
        raise HTTPException(
            status_code=404,
            detail="Product not found"
        )

    # STEP 2: Check whether customer already saved it
    existing_item = db.scalar(
        select(WishlistItem).where(
            WishlistItem.user_id == user.id,
            WishlistItem.product_id == data.product_id
        )
    )

    if existing_item is not None:
        raise HTTPException(
            status_code=409,
            detail="Product already in wishlist"
        )

    # STEP 3: Create wishlist item
    item = WishlistItem(
        user_id=user.id,
        product_id=data.product_id
    )

    db.add(item)

    # STEP 4: Save in PostgreSQL
    db.commit()
    db.refresh(item)

    return {
        "message": "Product added to wishlist successfully",
        "id": item.id,
        "product_id": item.product_id
    }


# ---------------------------------------
# DELETE WISHLIST ITEM
# ---------------------------------------

@router.delete("/items/{product_id}")
def remove_from_wishlist(
    product_id: int,
    db: DbSession,
    user: CustomerUser,
):
    """Remove a product from the customer's wishlist."""

    # STEP 1: Customer ki wishlist mein product search karo
    item = db.scalar(
        select(WishlistItem).where(
            WishlistItem.user_id == user.id,
            WishlistItem.product_id == product_id
        )
    )

    # STEP 2: Product wishlist mein nahi mila
    if item is None:
        raise HTTPException(
            status_code=404,
            detail="Product not found in wishlist"
        )

    # STEP 3: Wishlist se product remove karo
    db.delete(item)

    # STEP 4: PostgreSQL mein changes save karo
    db.commit()

    # STEP 5: Success response
    return {
        "message": "Product removed from wishlist successfully",
        "product_id": product_id
    }
