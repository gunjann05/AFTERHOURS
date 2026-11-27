
"""Order and checkout request schemas."""

from typing import Literal

from pydantic import BaseModel, Field


class CheckoutRequest(BaseModel):
    # Customer ka saved shipping address ID
    address_id: int = Field(gt=0)

    # Same checkout attempt ke liye same key use hogi
    idempotency_key: str = Field(
        min_length=8,
        max_length=64,
        pattern=r"^[A-Za-z0-9_-]+$",
    )


class OrderStatusUpdateRequest(BaseModel):
    # Admin sirf shipping status update kar sakta hai
    status: Literal["shipped", "delivered"]

