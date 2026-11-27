
"""Shopping cart API endpoints for AFTERHOURS."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.api.deps import DbSession, require_customer
from app.models.user import User
from app.models.cart import Cart, CartItem
from app.models.catalog import ProductVariant
from app.schemas.cart import AddToCartRequest, UpdateCartItemRequest


# Only logged-in customers can access shopping cart APIs
CustomerUser = Annotated[User, Depends(require_customer)]

router = APIRouter(
    prefix="/cart",
    tags=["Shopping Cart"]
)


# ---------------------------------------
# GET CART
# ---------------------------------------

@router.get("")
def get_cart(db: DbSession, user: CustomerUser):
    """Get the logged-in customer's shopping cart."""

    # Find the cart belonging to the logged-in customer
    stmt = (
        select(Cart)
        .options(selectinload(Cart.items))
        .where(Cart.user_id == user.id)
    )

    cart = db.scalar(stmt)

    # Return an empty cart if the customer has no cart yet
    if cart is None:
        return {
            "items": [],
            "total_items": 0
        }

    # Return all items in the customer's cart
    return {
      
"items": [
    {
        "item_id": item.id,  # Cart item ki unique ID
        "variant_id": item.variant_id,
        "quantity": item.quantity
    }
    for item in cart.items
],

        "total_items": sum(
            item.quantity for item in cart.items
        )
    }


# ---------------------------------------
# ADD TO CART
# ---------------------------------------

@router.post(
    "/items",
    status_code=status.HTTP_201_CREATED
)
def add_to_cart(
    data: AddToCartRequest,
    db: DbSession,
    user: CustomerUser,
):
    """Add a sneaker variant to the customer's cart."""

    # STEP 1: Find the selected sneaker variant
    variant = db.get(ProductVariant, data.variant_id)

    # Check if the variant exists and its product is active
    if variant is None or not variant.product.is_active:
        raise HTTPException(
            status_code=404,
            detail="Product variant not found"
        )

    # STEP 2: Find the customer's existing cart
    cart = db.scalar(
        select(Cart).where(Cart.user_id == user.id)
    )

    # Create a new cart if it doesn't exist
    if cart is None:
        cart = Cart(user_id=user.id)
        db.add(cart)
        db.flush()

    # STEP 3: Check if this variant is already in the cart
    item = db.scalar(
        select(CartItem).where(
            CartItem.cart_id == cart.id,
            CartItem.variant_id == variant.id
        )
    )

    # Calculate the updated quantity
    new_quantity = (
        item.quantity + data.quantity
        if item is not None
        else data.quantity
    )

    # STEP 4: Check available stock
    if new_quantity > variant.stock:
        raise HTTPException(
            status_code=400,
            detail="Not enough stock available"
        )

    # STEP 5: Add the new item or update its quantity
    if item is None:
        item = CartItem(
            cart_id=cart.id,
            variant_id=variant.id,
            quantity=new_quantity
        )
        db.add(item)
    else:
        item.quantity = new_quantity

    # STEP 6: Save changes to PostgreSQL
    db.commit()
    db.refresh(item)

    # Return a success response
    return {
        "message": "Item added to cart successfully",
        "variant_id": item.variant_id,
        "quantity": item.quantity
    }




# ---------------------------------------
# UPDATE CART ITEM QUANTITY
# ---------------------------------------

@router.patch("/items/{item_id}")
def update_cart_item(
    item_id: int,
    data: UpdateCartItemRequest,
    db: DbSession,
    user: CustomerUser,
):
    """Update the quantity of an item in the customer's cart."""

    # STEP 1: Sirf logged-in customer ki cart item find karo
    item = db.scalar(
        select(CartItem)
        .join(Cart)
        .where(
            CartItem.id == item_id,
            Cart.user_id == user.id
        )
    )

    # STEP 2: Item nahi mila toh 404 return karo
    if item is None:
        raise HTTPException(
            status_code=404,
            detail="Cart item not found"
        )

    # STEP 3: Sneaker abhi available hai ya nahi
    variant = item.variant

    if not variant.product.is_active:
        raise HTTPException(
            status_code=404,
            detail="Product is no longer available"
        )

    # STEP 4: Available stock check karo
    if data.quantity > variant.stock:
        raise HTTPException(
            status_code=400,
            detail="Not enough stock available"
        )

    # STEP 5: Quantity update karo
    item.quantity = data.quantity

    # STEP 6: PostgreSQL mein save karo
    db.commit()
    db.refresh(item)

    return {
        "message": "Cart quantity updated successfully",
        "item_id": item.id,
        "variant_id": item.variant_id,
        "quantity": item.quantity
    }



# ---------------------------------------
# DELETE CART ITEM
# ---------------------------------------

@router.delete("/items/{item_id}")
def delete_cart_item(
    item_id: int,
    db: DbSession,
    user: CustomerUser,
):
    """Remove an item from the logged-in customer's cart."""

    # STEP 1: Customer ki cart mein item search karo
    item = db.scalar(
        select(CartItem)
        .join(Cart)
        .where(
            CartItem.id == item_id,
            Cart.user_id == user.id
        )
    )

    # STEP 2: Item nahi mila toh 404 error
    if item is None:
        raise HTTPException(
            status_code=404,
            detail="Cart item not found"
        )

    # STEP 3: Cart se item delete karo
    db.delete(item)

    # STEP 4: Database mein changes save karo
    db.commit()

    # STEP 5: Success response
    return {
        "message": "Item removed from cart successfully",
        "item_id": item_id
    }

