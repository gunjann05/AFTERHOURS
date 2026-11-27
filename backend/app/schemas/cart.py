"""Shopping cart request validation schemas."""

from pydantic import BaseModel, Field


class AddToCartRequest(BaseModel):
    # Customer kis sneaker size ko add kar raha hai
    variant_id: int = Field(gt=0)

    # Kitne pairs add karne hain
    quantity: int = Field(default=1, ge=1)

class UpdateCartItemRequest(BaseModel):
    # Customer kitne pairs cart mein rakhna chahta hai
    quantity: int = Field(ge=1)