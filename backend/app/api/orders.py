
"""Order and checkout API endpoints for AFTERHOURS."""

import hashlib
from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select, text
from sqlalchemy.orm import selectinload

from app.api.deps import DbSession, require_customer
from app.models.user import User, Address
from app.models.cart import Cart
from app.models.catalog import ProductVariant
from app.models.order import Order, OrderItem, OrderStatus
from app.schemas.order import CheckoutRequest

from app.api.deps import AdminUser

from app.schemas.order import OrderStatusUpdateRequest

# Only authenticated customers can place orders
CustomerUser = Annotated[User, Depends(require_customer)]

router = APIRouter(prefix="/orders", tags=["Orders"])


# ---------------------------------------
# CHECKOUT - CREATE PENDING ORDER
# ---------------------------------------

def _order_response(order: Order, message: str) -> dict:
    """Return a consistent checkout response for new and retried orders."""
    return {
        "message": message,
        "order_id": order.id,
        "order_number": order.order_number,
        "status": order.status.value,
        "subtotal": str(order.subtotal),
        "shipping_cost": str(order.shipping_cost),
        "total": str(order.total),
        "total_items": sum(item.quantity for item in order.items),
    }


def _same_shipping_address(order: Order, address: Address) -> bool:
    """Compare the original order address snapshot with the saved address."""
    return all((
        order.ship_full_name == address.full_name,
        order.ship_phone == address.phone,
        order.ship_line1 == address.line1,
        order.ship_line2 == address.line2,
        order.ship_city == address.city,
        order.ship_state == address.state,
        order.ship_postal_code == address.postal_code,
        order.ship_country == address.country,
    ))


@router.post("/checkout", status_code=status.HTTP_201_CREATED)
def checkout(
    data: CheckoutRequest,
    db: DbSession,
    user: CustomerUser,
    response: Response,
):
    """Create a pending order once per customer/idempotency key."""
    try:
        # PostgreSQL transaction-scoped lock serializes requests with the
        # same customer + key, including concurrent requests on other workers.
        # The lock is released automatically on commit or rollback.
        lock_text = f"afterhours:checkout:{user.id}:{data.idempotency_key}"
        lock_id = int.from_bytes(
            hashlib.sha256(lock_text.encode("utf-8")).digest()[:8],
            byteorder="big",
            signed=True,
        )
        db.execute(
            text("SELECT pg_advisory_xact_lock(:lock_id)"),
            {"lock_id": lock_id},
        )

        # Verify that the customer owns this saved shipping address.
        address = db.scalar(
            select(Address).where(
                Address.id == data.address_id,
                Address.user_id == user.id,
            )
        )
        if address is None:
            raise HTTPException(status_code=404, detail="Shipping address not found")

        # Lock the cart row to protect its state while reading the checkout.
        cart = db.scalar(
            select(Cart)
            .options(selectinload(Cart.items))
            .where(Cart.user_id == user.id)
            .with_for_update(of=Cart)
        )

        existing_order = db.scalar(
            select(Order)
            .options(selectinload(Order.items))
            .where(
                Order.user_id == user.id,
                Order.idempotency_key == data.idempotency_key,
            )
        )

        if existing_order is not None:
            # A retry is valid only if the address and cart still match the
            # original checkout. Never silently return a different purchase.
            if not _same_shipping_address(existing_order, address):
                raise HTTPException(
                    status_code=409,
                    detail="Idempotency key was used with different shipping details",
                )

            current_items = (
                sorted((item.variant_id, item.quantity) for item in cart.items)
                if cart is not None else []
            )
            original_items = sorted(
                (item.variant_id, item.quantity) for item in existing_order.items
            )
            if current_items != original_items:
                raise HTTPException(
                    status_code=409,
                    detail="Idempotency key was used with different cart contents",
                )

            response.status_code = status.HTTP_200_OK
            return _order_response(existing_order, "Order already exists")

        if cart is None or not cart.items:
            raise HTTPException(status_code=400, detail="Cart is empty")

        # Lock product variants in a stable order while validating stock.
        variant_ids = sorted({item.variant_id for item in cart.items})
        variants = db.scalars(
            select(ProductVariant)
            .where(ProductVariant.id.in_(variant_ids))
            .order_by(ProductVariant.id)
            .with_for_update()
        ).all()
        variant_map = {variant.id: variant for variant in variants}

        subtotal = Decimal("0.00")
        order_lines = []
        for cart_item in cart.items:
            variant = variant_map.get(cart_item.variant_id)
            if variant is None or not variant.product.is_active:
                raise HTTPException(
                    status_code=400,
                    detail="A product in your cart is unavailable",
                )
            if cart_item.quantity > variant.stock:
                raise HTTPException(
                    status_code=400,
                    detail=f"Not enough stock for {variant.sku}",
                )

            unit_price = variant.price
            subtotal += unit_price * cart_item.quantity
            order_lines.append(
                OrderItem(
                    variant_id=variant.id,
                    product_name=variant.product.name,
                    colorway=variant.product.colorway,
                    size=variant.size,
                    sku=variant.sku,
                    unit_price=unit_price,
                    quantity=cart_item.quantity,
                )
            )

        shipping_cost = Decimal("0.00")
        order = Order(
            user_id=user.id,
            idempotency_key=data.idempotency_key,
            status=OrderStatus.PENDING,
            subtotal=subtotal,
            shipping_cost=shipping_cost,
            total=subtotal + shipping_cost,
            ship_full_name=address.full_name,
            ship_phone=address.phone,
            ship_line1=address.line1,
            ship_line2=address.line2,
            ship_city=address.city,
            ship_state=address.state,
            ship_postal_code=address.postal_code,
            ship_country=address.country,
            items=order_lines,
        )
        db.add(order)
        db.commit()
        db.refresh(order)
        return _order_response(order, "Pending order created successfully")

    except Exception:
        db.rollback()
        raise



# ---------------------------------------
# GET MY ORDERS - CUSTOMER ORDER HISTORY
# ---------------------------------------

@router.get("/my")
def get_my_orders(
    db: DbSession,
    user: CustomerUser,
):
    # Sirf logged-in customer ke orders fetch karo
    orders = db.scalars(
        select(Order)
        .where(Order.user_id == user.id)
        .order_by(Order.created_at.desc())
    ).all()

    # Orders ko JSON response mein convert karo
    return [
        {
            "order_id": order.id,
            "order_number": order.order_number,
            "status": order.status.value,
            "total": str(order.total),
            "created_at": order.created_at,
        }
        for order in orders
    ]



# ---------------------------------------
# GET SINGLE ORDER DETAILS
# ---------------------------------------

@router.get("/{order_id}")
def get_order_details(
    order_id: int,
    db: DbSession,
    user: CustomerUser,
):
    # Sirf logged-in customer ka order fetch karo
    order = db.scalar(
        select(Order)
        .options(selectinload(Order.items))
        .where(
            Order.id == order_id,
            Order.user_id == user.id
        )
    )

    if order is None:
        raise HTTPException(
            status_code=404,
            detail="Order not found"
        )

    return {
        "order_id": order.id,
        "order_number": order.order_number,
        "status": order.status.value,
        "subtotal": str(order.subtotal),
        "shipping_cost": str(order.shipping_cost),
        "total": str(order.total),
        "shipping_address": {
            "full_name": order.ship_full_name,
            "line1": order.ship_line1,
            "line2": order.ship_line2,
            "city": order.ship_city,
            "state": order.ship_state,
            "postal_code": order.ship_postal_code,
            "country": order.ship_country,
        },
        "items": [
            {
                "product_name": item.product_name,
                "colorway": item.colorway,
                "size": str(item.size),
                "sku": item.sku,
                "quantity": item.quantity,
                "unit_price": str(item.unit_price),
                "line_total": str(item.line_total),
            }
            for item in order.items
        ],
    }



# ---------------------------------------
# CANCEL PENDING ORDER
# ---------------------------------------

@router.patch("/{order_id}/cancel")
def cancel_order(
    order_id: int,
    db: DbSession,
    user: CustomerUser,
):
    # Customer ke order ko lock karke fetch karo
    order = db.scalar(
        select(Order)
        .where(
            Order.id == order_id,
            Order.user_id == user.id
        )
        .with_for_update()
    )

    # Order exist nahi karta ya kisi aur ka hai
    if order is None:
        raise HTTPException(
            status_code=404,
            detail="Order not found"
        )

    # Sirf pending orders cancel ho sakte hain
    if order.status != OrderStatus.PENDING:
        raise HTTPException(
            status_code=400,
            detail="Only pending orders can be cancelled"
        )

    # Order cancel karo
    order.status = OrderStatus.CANCELLED

    db.commit()
    db.refresh(order)

    return {
        "message": "Order cancelled successfully",
        "order_id": order.id,
        "order_number": order.order_number,
        "status": order.status.value,
    }



# ---------------------------------------
# ADMIN - VIEW ALL CUSTOMER ORDERS
# ---------------------------------------

@router.get("/admin/all")
def admin_get_all_orders(
    db: DbSession,
    admin: AdminUser,
):
    # Database se saare customers ke orders fetch karo
    orders = db.scalars(
        select(Order)
        .order_by(Order.created_at.desc())
    ).all()

    return [
        {
            "order_id": order.id,
            "order_number": order.order_number,
            "customer_id": order.user_id,
            "status": order.status.value,
            "total": str(order.total),
            "created_at": order.created_at,
        }
        for order in orders
    ]



# ---------------------------------------
# ADMIN - UPDATE ORDER SHIPPING STATUS
# ---------------------------------------

@router.patch("/admin/{order_id}/status")
def admin_update_order_status(
    order_id: int,
    data: OrderStatusUpdateRequest,
    db: DbSession,
    admin: AdminUser,
):
    try:
        # STEP 1: Order ko lock karke fetch karo
        order = db.scalar(
            select(Order)
            .where(Order.id == order_id)
            .with_for_update()
        )

        if order is None:
            raise HTTPException(
                status_code=404,
                detail="Order not found"
            )

        # STEP 2: Allowed status transitions
        allowed_transitions = {
            OrderStatus.PAID: OrderStatus.SHIPPED,
            OrderStatus.SHIPPED: OrderStatus.DELIVERED,
        }

        next_status = allowed_transitions.get(order.status)

        # STEP 3: Invalid transition reject karo
        if next_status is None or next_status.value != data.status:
            raise HTTPException(
                status_code=400,
                detail="Invalid order status transition"
            )

        # STEP 4: Update status
        order.status = next_status

        # STEP 5: Save in database
        db.commit()
        db.refresh(order)

        return {
            "message": "Order status updated successfully",
            "order_id": order.id,
            "order_number": order.order_number,
            "status": order.status.value,
        }

    except Exception:
        db.rollback()
        raise
