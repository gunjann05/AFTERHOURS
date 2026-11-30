
"""Mock payment service for local development and automated testing.

This module does not communicate with a real payment gateway.
"""

from decimal import Decimal

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.config import settings
from app.models.order import Order, OrderItem, OrderStatus
from app.models.payment import Payment, PaymentStatus
from app.models.cart import Cart, CartItem
from app.models.catalog import ProductVariant


def ensure_mock_enabled() -> None:
    """Allow mock payments in development, testing, or explicit demo mode."""

    if (
        settings.environment not in ("development", "testing")
        and not settings.allow_demo_payments
    ):
        raise HTTPException(
            status_code=403,
            detail="Demo payments are disabled",
        )


def create_mock_payment(
    db: Session,
    order_id: int,
    user_id: int,
) -> Payment:
    """Create a payment attempt for a customer's pending order."""

    ensure_mock_enabled()

    try:
        # Lock order to prevent concurrent payment changes
        order = db.scalar(
            select(Order)
            .where(
                Order.id == order_id,
                Order.user_id == user_id,
            )
            .with_for_update()
        )

        if order is None:
            raise HTTPException(
                status_code=404,
                detail="Order not found",
            )

        if order.status != OrderStatus.PENDING:
            raise HTTPException(
                status_code=400,
                detail="Only pending orders can be paid",
            )

        # Avoid duplicate active payment attempts
        existing = db.scalar(
            select(Payment)
            .where(
                Payment.order_id == order.id,
                Payment.gateway == "mock",
                Payment.status.in_(
                    [
                        PaymentStatus.CREATED,
                        PaymentStatus.AUTHORIZED,
                        PaymentStatus.CAPTURED,
                    ]
                ),
            )
            .order_by(Payment.id.desc())
        )

        if existing is not None:
            return existing

        if order.total <= Decimal("0.00"):
            raise HTTPException(
                status_code=400,
                detail="Order amount must be positive",
            )

        payment = Payment(
            order_id=order.id,
            gateway="mock",
            amount=order.total,
            currency="INR",
            status=PaymentStatus.CREATED,
        )

        db.add(payment)
        db.commit()
        db.refresh(payment)

        return payment

    except Exception:
        db.rollback()
        raise


def complete_mock_payment(
    db: Session,
    payment_id: int,
    user_id: int,
    success: bool,
) -> Payment:
    """Simulate payment success or failure in development/testing."""

    ensure_mock_enabled()

    try:
        # Find the payment's order
        payment_order_id = db.scalar(
            select(Payment.order_id).where(
                Payment.id == payment_id,
                Payment.gateway == "mock",
            )
        )

        if payment_order_id is None:
            raise HTTPException(
                status_code=404,
                detail="Payment not found",
            )

        # Lock order
        order = db.scalar(
            select(Order)
            .where(
                Order.id == payment_order_id,
                Order.user_id == user_id,
            )
            .with_for_update()
        )

        if order is None:
            raise HTTPException(
                status_code=404,
                detail="Payment not found",
            )

        # Lock payment
        payment = db.scalar(
            select(Payment)
            .where(
                Payment.id == payment_id,
                Payment.order_id == order.id,
                Payment.gateway == "mock",
            )
            .with_for_update()
        )

        if payment is None:
            raise HTTPException(
                status_code=404,
                detail="Payment not found",
            )

        # Duplicate successful confirmation is safe
        if payment.status == PaymentStatus.CAPTURED:
            return payment

        if payment.status != PaymentStatus.CREATED:
            raise HTTPException(
                status_code=409,
                detail="Payment attempt has already been completed",
            )

        if order.status != OrderStatus.PENDING:
            raise HTTPException(
                status_code=409,
                detail="Order is no longer pending",
            )

        # Failed payment
        if not success:
            payment.status = PaymentStatus.FAILED

            db.commit()
            db.refresh(payment)

            return payment

        # ----------------------------------
        # STEP 1: Load purchased order items
        # ----------------------------------

        order_items = db.scalars(
            select(OrderItem).where(
                OrderItem.order_id == order.id
            )
        ).all()

        if not order_items:
            raise HTTPException(
                status_code=409,
                detail="Order has no items",
            )

        # Collect purchased variant IDs
        variant_ids = sorted(
            {
                item.variant_id
                for item in order_items
                if item.variant_id is not None
            }
        )

        # Lock variants before stock deduction
        variants = db.scalars(
            select(ProductVariant)
            .options(selectinload(ProductVariant.product))
            .where(ProductVariant.id.in_(variant_ids))
            .order_by(ProductVariant.id)
            .with_for_update()
        ).all()

        variant_map = {
            variant.id: variant
            for variant in variants
        }

        required_stock = {}

        # ----------------------------------
        # STEP 2: Validate purchased products
        # ----------------------------------

        for item in order_items:

            if item.variant_id is None:
                raise HTTPException(
                    status_code=409,
                    detail="An ordered product is no longer available",
                )

            variant = variant_map.get(item.variant_id)

            if variant is None or not variant.product.is_active:
                raise HTTPException(
                    status_code=409,
                    detail="An ordered product is unavailable",
                )

            required_stock[item.variant_id] = (
                required_stock.get(item.variant_id, 0)
                + item.quantity
            )

        # Check available stock
        for variant_id, quantity in required_stock.items():

            if variant_map[variant_id].stock < quantity:
                raise HTTPException(
                    status_code=409,
                    detail="Insufficient stock to complete payment",
                )

        # ----------------------------------
        # STEP 3: Deduct purchased stock
        # ----------------------------------

        for variant_id, quantity in required_stock.items():
            variant_map[variant_id].stock -= quantity

        # ----------------------------------
        # STEP 4: Update purchased cart items
        # ----------------------------------

        cart = db.scalar(
            select(Cart)
            .where(Cart.user_id == user_id)
            .with_for_update()
        )

        if cart is not None:

            cart_items = db.scalars(
                select(CartItem)
                .where(CartItem.cart_id == cart.id)
                .order_by(CartItem.id)
                .with_for_update()
            ).all()

            for cart_item in cart_items:

                purchased_quantity = required_stock.get(
                    cart_item.variant_id,
                    0,
                )

                if purchased_quantity <= 0:
                    continue

                # Remove item when fully purchased
                if cart_item.quantity <= purchased_quantity:
                    db.delete(cart_item)

                # Otherwise subtract purchased quantity
                else:
                    cart_item.quantity -= purchased_quantity

        # ----------------------------------
        # STEP 5: Mark payment and order paid
        # ----------------------------------

        payment.status = PaymentStatus.CAPTURED
        order.status = OrderStatus.PAID

        # Stock, cart, payment and order updates
        # commit together in one transaction
        db.commit()

        db.refresh(payment)

        return payment

    except Exception:
        db.rollback()
        raise
