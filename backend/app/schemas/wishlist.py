"""Wishlist request validation schemas."""

from pydantic import BaseModel, Field


class AddToWishlistRequest(BaseModel):
    # Customer jis sneaker ko save karna chahta hai
    product_id: int = Field(gt=0)